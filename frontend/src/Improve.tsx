import { useMemo } from "react";
import type { Report, Strategy } from "./api";
import { useState } from "react";

const STRATS: { id: Strategy; name: string; hint: string }[] = [
  { id: "balanced", name: "Best value", hint: "most points per unit of effort" },
  { id: "quick", name: "Quickest", hint: "days-long steps first" },
  { id: "gain", name: "Biggest jumps", hint: "largest point gains first" },
  { id: "weakest", name: "Weakest area", hint: "lowest dimension first" },
];

export default function Improve({ report, target, setTarget, selection, setSelection, openReport }: {
  report: Report; target: number; setTarget: (t: number) => void;
  selection: string[] | null; setSelection: (s: string[] | null) => void; openReport: () => void;
}) {
  const [strategy, setStrategy] = useState<Strategy>("balanced");
  const by = useMemo(() => Object.fromEntries(report.actions.map((a) => [a.id, a])), [report]);
  const base = report.score.weighted;
  const order = report.orders[strategy];
  const chosen = new Set(selection ?? report.plan.map((a) => a.id));
  const gain = [...chosen].reduce((s, id) => s + (by[id]?.gain ?? 0), 0);
  const projected = Math.min(100, base + gain);
  const cls = projected < 50 ? "Low" : projected < 75 ? "Moderate" : "High";
  const days = { 1: 0, 2: 0, 3: 0 } as Record<number, number>;
  chosen.forEach((id) => { if (by[id]) days[by[id].effort]++; });

  const pick = (strat: Strategy, tgt: number) => {
    const sel: string[] = []; let cur = base;
    for (const id of report.orders[strat]) { if (cur >= tgt) break; sel.push(id); cur += by[id].gain; }
    setSelection(sel);
  };
  const toggle = (id: string) => {
    const next = new Set(chosen);
    if (next.has(id)) {
      const drop = (x: string) => { next.delete(x); report.actions.filter((a) => a.prereq === x).forEach((a) => next.has(a.id) && drop(a.id)); };
      drop(id);
    } else {
      const add = (x: string) => { next.add(x); const p = by[x].prereq; if (p) add(p); };
      add(id);
    }
    setSelection([...next]);
  };

  return (
    <main className="improve">
      <section className="hero">
        <div className="proj">
          <span className="from">{base.toFixed(1)}</span><span className="arrow">→</span>
          <span className="to">{projected.toFixed(1)}</span><span className="cls">{cls}</span>
        </div>
        <div className="track" aria-hidden>
          <i className="b1" /><i className="b2" /><i className="b3" />
          <u className="m now" style={{ left: `${base}%` }} /><u className="m proj-m" style={{ left: `${projected}%` }} />
          <u className="m tgt" style={{ left: `${target}%` }} />
        </div>
        <div className="legend">{[0, 50, 75, 100].map((v) => <span key={v} style={{ left: `${v}%` }}>{v}</span>)}</div>
        <div className="controls">
          <div className="grp">
            <label>Aim for</label>
            <input type="range" min={55} max={100} step={5} value={target} onChange={(e) => { const t = +e.target.value; setTarget(t); pick(strategy, t); }} />
            <b>{target}</b>
          </div>
          <div className="grp strat" role="radiogroup" aria-label="Ordering">
            {STRATS.map((s) => (
              <button key={s.id} role="radio" aria-checked={strategy === s.id} className={strategy === s.id ? "on" : ""} title={s.hint}
                onClick={() => { setStrategy(s.id); pick(s.id, target); }}>{s.name}</button>
            ))}
          </div>
        </div>
        <p className="tally">
          {chosen.size} steps · {days[1]} in days, {days[2]} in weeks, {days[3]} in months
          <button className="ghost" onClick={() => setSelection([])}>clear</button>
          <button className="ghost" onClick={() => pick(strategy, target)}>reset to target</button>
          <button className="solid" onClick={openReport}>Open report →</button>
        </p>
      </section>

      <ul className="actions">
        {order.map((id) => {
          const a = by[id], on = chosen.has(id);
          return (
            <li key={id} className={on ? "on" : ""}>
              <label>
                <input type="checkbox" checked={on} onChange={() => toggle(id)} />
                <span className="box" aria-hidden />
                <span className="body">
                  <b>{a.text}</b>
                  <small>{a.item} · {a.dim_name} · {a.from_label} → {a.to_label} · {a.ref}{a.prereq && !chosen.has(a.prereq) ? " · needs earlier step" : ""}</small>
                </span>
                <span className="eff" title={a.effort_label}>{"●".repeat(a.effort)}{"○".repeat(3 - a.effort)}<em>{a.effort_label}</em></span>
                <span className="pts">+{a.gain.toFixed(1)}</span>
              </label>
            </li>
          );
        })}
        {order.length === 0 && <li className="empty">Every control is already verified. Nothing to improve.</li>}
      </ul>
    </main>
  );
}
