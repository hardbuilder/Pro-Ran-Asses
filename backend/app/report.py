"""Builds the full report payload: score, improvement actions, plan, roadmap, projections."""
from __future__ import annotations

import numpy as np

from .instrument import DIMENSIONS, ITEM_DIM, ITEMS_PER_DIM, N_ITEMS, PAPER_WEIGHTS, QUESTIONS
from .recommendations import DIM_WHY, EFFORT, ITEM_KB, LEVELS, STAGES
from .scoring import BANDS, classify, maturity, raw_total, score_assessment, validate, weighted_score

STRATEGIES = ("balanced", "quick", "gain", "weakest")


def build_actions(a: np.ndarray) -> list[dict]:
    out = []
    for i, (qid, text) in enumerate(QUESTIONS):
        j = int(ITEM_DIM[i])
        ref, steps = ITEM_KB[qid]
        for lvl in range(int(a[i]) + 1, 4):
            action, effort = steps[lvl - 1]
            out.append({
                "id": f"{qid}:{lvl}", "item": qid, "question": text, "dim": DIMENSIONS[j]["id"],
                "dim_name": DIMENSIONS[j]["name"], "from": lvl - 1, "to": lvl,
                "from_label": LEVELS[lvl - 1], "to_label": LEVELS[lvl],
                "text": action, "effort": effort, "effort_label": EFFORT[effort], "ref": ref,
                "gain": float((100 / 3) * PAPER_WEIGHTS[j] / ITEMS_PER_DIM[j]),
                "gain_raw": float((100 / 3) / N_ITEMS),
                "prereq": f"{qid}:{lvl - 1}" if lvl - 1 > a[i] else None,
            })
    return out


def _with_prereqs(sorted_actions: list[dict]) -> list[str]:
    by_id = {x["id"]: x for x in sorted_actions}
    seen: list[str] = []

    def add(x):
        if x["id"] in seen:
            return
        if x["prereq"]:
            add(by_id[x["prereq"]])
        seen.append(x["id"])

    for x in sorted_actions:
        add(x)
    return seen


def orders(actions: list[dict], dim_scores: dict[str, float]) -> dict[str, list[str]]:
    keys = {
        "balanced": lambda x: (-x["gain"] / x["effort"], x["effort"], -x["gain"]),
        "quick": lambda x: (x["effort"], -x["gain"]),
        "gain": lambda x: (-x["gain"], x["effort"]),
        "weakest": lambda x: (dim_scores[x["dim"]], -x["gain"] / x["effort"]),
    }
    return {k: _with_prereqs(sorted(actions, key=f)) for k, f in keys.items()}


def _prefix_to_target(order: list[str], by_id: dict, base: float, target: float) -> list[str]:
    sel, cur = [], base
    for aid in order:
        if cur >= target:
            break
        sel.append(aid)
        cur += by_id[aid]["gain"]
    return sel


def _projection(order, by_id, base):
    pts, s, e = [{"n": 0, "score": base, "effort": 0}], base, 0
    for k, aid in enumerate(order, 1):
        s += by_id[aid]["gain"]
        e += by_id[aid]["effort"]
        pts.append({"n": k, "score": min(100.0, s), "effort": e})
    return pts


def _scenario(a, actions, max_effort):
    """Score if every step up to `max_effort` is completed (stopping an item at its first costlier step)."""
    gain, count, blocked = 0.0, 0, set()
    for x in actions:  # actions are generated in ascending level order per item
        if x["item"] in blocked:
            continue
        if x["effort"] > max_effort:
            blocked.add(x["item"])
            continue
        gain += x["gain"]
        count += 1
    return {"score": min(100.0, weighted_score(a) + gain), "actions": count}


def _stages(sc):
    by = {d["id"]: d for d in sc["dimensions"]}
    out = []
    for name, sub, ids in STAGES:
        w = sum(by[i]["weight"] for i in ids)
        out.append({"name": name, "sub": sub, "dims": ids, "weight": w,
                    "score": sum(by[i]["weight"] * by[i]["score"] for i in ids) / w})
    return out


def _summary(sc, stages, plan_info, target):
    dims = sc["dimensions"]
    strong = [d for d in dims if d["score"] >= BANDS[1]]
    crit = [d for d in dims if d["score"] < BANDS[0]]
    top = sorted(dims, key=lambda d: -d["gap_points"])[:3]
    p = []
    p.append(f"Weighted by control importance, overall readiness is {sc['weighted']:.1f} out of 100, which falls in the "
             f"{sc['cls']} band. The unweighted average of all 19 controls is {sc['raw']:.1f}, so weighting "
             f"{'raises' if sc['weighted'] > sc['raw'] else 'lowers' if sc['weighted'] < sc['raw'] else 'does not change'} "
             f"the picture by {abs(sc['weighted'] - sc['raw']):.1f} points.")
    p.append("Strongest areas: " + ", ".join(f"{d['name']} ({d['score']:.0f})" for d in sorted(strong, key=lambda d: -d['score'])) + "."
             if strong else "No dimension has yet reached the High band (75 or above), so there is no area that can be treated as settled.")
    p.append("The three dimensions costing the most weighted points are " +
             "; ".join(f"{d['name']} (−{d['gap_points']:.1f})" for d in top) +
             f". Together they account for {sum(d['gap_points'] for d in top):.1f} of the {100 - sc['weighted']:.1f} points not yet earned.")
    rec = next(s for s in stages if s["name"] == "Recover")
    p.append(f"Recovery capability (backups plus incident response and continuity) scores {rec['score']:.0f}. " +
             ("At this level, restoring operations without negotiating cannot be assured." if rec["score"] < 50
              else "This gives a workable base, but only verified, tested restores prove it."))
    p.append(f"The weakest single dimension is {sc['weakest']['name']} at {sc['weakest']['score']:.0f}. Attackers pick the weakest "
             f"path, so a stress score that blends the weighted result with this dimension gives {sc['stress']:.1f}.")
    return {
        "headline": f"{sc['weighted']:.0f}/100 — {sc['cls']} readiness; {len(crit)} of 8 dimensions below the Moderate band.",
        "paragraphs": p, "strengths": [d["id"] for d in strong], "critical": [d["id"] for d in crit],
        "plan_line": (f"The selected plan has {plan_info['actions']} steps worth about {plan_info['gain']:.1f} points, "
                      f"taking the score to {plan_info['projected']:.1f} against a target of {target:.0f}."
                      if plan_info["actions"] else f"No improvement steps are selected; the target is {target:.0f}."),
    }


def default_target(score: float) -> float:
    return 75.0 if score < 75 else 90.0 if score < 90 else 100.0


def build_report(answers, target: float | None = None, selected: list[str] | None = None) -> dict:
    a = validate(answers)
    sc = score_assessment(a)
    target = float(target) if target is not None else default_target(sc["weighted"])
    actions = build_actions(a)
    by_id = {x["id"]: x for x in actions}
    dim_scores = {d["id"]: d["score"] for d in sc["dimensions"]}
    ords = orders(actions, dim_scores)
    if selected is None:
        plan_ids = _prefix_to_target(ords["balanced"], by_id, sc["weighted"], target)
    else:
        chosen = {i for i in selected if i in by_id}
        plan_ids = [i for i in ords["balanced"] if i in chosen]
    plan = [by_id[i] for i in plan_ids]

    # roadmap phases follow effort: days / weeks / months, scoring cumulatively
    phases, cur = [], sc["weighted"]
    for name, span, efforts in (("Quick wins", "0–30 days", (1,)), ("Foundation", "30–90 days", (2,)), ("Programme", "90–180 days", (3,))):
        acts = [x for x in plan if x["effort"] in efforts]
        cur += sum(x["gain"] for x in acts)
        phases.append({"name": name, "span": span, "actions": acts, "gain": sum(x["gain"] for x in acts),
                       "score_after": min(100.0, cur)})
    stages = _stages(sc)
    plan_info = {"actions": len(plan), "gain": sum(x["gain"] for x in plan),
                 "projected": min(100.0, sc["weighted"] + sum(x["gain"] for x in plan))}
    items = []
    for it in sc["items"]:
        nxt = next((x for x in actions if x["item"] == it["id"]), None)
        items.append({**it, "level": LEVELS[it["answer"]], "ref": ITEM_KB[it["id"]][0], "next": nxt})
    return {
        "score": sc, "items": items, "stages": stages, "target": target, "bands": list(BANDS),
        "summary": _summary(sc, stages, plan_info, target),
        "actions": actions, "orders": ords,
        "plan": plan, "phases": phases, "plan_info": plan_info,
        "projection": _projection(ords["balanced"], by_id, sc["weighted"]),
        "scenarios": [
            {"name": "Quick wins only", "span": "days", **_scenario(a, actions, 1)},
            {"name": "Within 90 days", "span": "weeks", **_scenario(a, actions, 2)},
            {"name": "Full programme", "span": "months", **_scenario(a, actions, 3)},
        ],
        "why": DIM_WHY,
        "weights": {d["id"]: d["weight"] for d in DIMENSIONS},
    }
