"""Scoring (paper section 3.1): S_i = 100*x_i/3; C_j = mean of S_i in dimension j; R = sum_j W_j * C_j."""
from __future__ import annotations

import numpy as np

from .instrument import DIMENSIONS, ITEM_DIM, N_DIMS, N_ITEMS, PAPER_WEIGHTS, QUESTIONS

BANDS = (50.0, 75.0)  # app-defined: <50 Low, 50-<75 Moderate, >=75 High
LABELS = ("Low", "Moderate", "High")


def classify(score: float) -> str:
    return LABELS[0] if score < BANDS[0] else LABELS[1] if score < BANDS[1] else LABELS[2]


def maturity(score: float) -> str:
    return "Critical" if score < 25 else "Weak" if score < 50 else "Developing" if score < 75 else "Strong"


def validate(answers) -> np.ndarray:
    a = np.asarray(answers, dtype=float)
    if a.shape != (N_ITEMS,) or np.any(a < 0) or np.any(a > 3) or np.any(a != np.round(a)):
        raise ValueError(f"answers must be {N_ITEMS} integers in 0..3")
    return a


def dimension_scores(a: np.ndarray) -> np.ndarray:
    s = 100.0 * a / 3.0
    return np.array([s[ITEM_DIM == j].mean() for j in range(N_DIMS)])


def weighted_score(a: np.ndarray) -> float:
    return float(PAPER_WEIGHTS @ dimension_scores(a))


def raw_total(a: np.ndarray) -> float:
    return float((100.0 * a / 3.0).mean())


def score_assessment(answers) -> dict:
    a = validate(answers)
    c = dimension_scores(a)
    w = PAPER_WEIGHTS
    gap = w * (100.0 - c)
    rank = np.empty(N_DIMS, dtype=int)
    rank[np.argsort(-gap)] = np.arange(1, N_DIMS + 1)
    wscore, raw = weighted_score(a), raw_total(a)
    weakest = int(np.argmin(c))
    dims = [{
        "id": d["id"], "name": d["name"], "mapping": d["mapping"], "weight": float(w[j]),
        "score": float(c[j]), "maturity": maturity(float(c[j])), "contribution": float(w[j] * c[j]),
        "gap_points": float(gap[j]), "rank": int(rank[j]),
    } for j, d in enumerate(DIMENSIONS)]
    return {
        "weighted": wscore, "raw": raw, "cls": classify(wscore), "raw_cls": classify(raw),
        "weakest": {"id": DIMENSIONS[weakest]["id"], "name": DIMENSIONS[weakest]["name"], "score": float(c[weakest])},
        "stress": float(0.5 * wscore + 0.5 * c.min()),  # blend of weighted score and weakest dimension
        "dimensions": dims,
        "items": [{"id": QUESTIONS[i][0], "text": QUESTIONS[i][1], "dim": DIMENSIONS[ITEM_DIM[i]]["id"],
                   "answer": int(a[i])} for i in range(N_ITEMS)],
        "distribution": [int((a == v).sum()) for v in range(4)],
    }
