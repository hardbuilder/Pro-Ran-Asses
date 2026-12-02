import numpy as np
from fastapi.testclient import TestClient

from app.instrument import ITEMS_PER_DIM, N_ITEMS, PAPER_WEIGHTS
from app.main import app
from app.report import build_report
from app.scoring import score_assessment

c = TestClient(app)


def test_weights_and_structure():
    assert abs(PAPER_WEIGHTS.sum() - 1) < 1e-9
    assert ITEMS_PER_DIM.tolist() == [3, 3, 2, 2, 2, 2, 3, 2] and N_ITEMS == 19


def test_scoring():
    assert score_assessment([3] * 19)["weighted"] > 99.999999
    assert score_assessment([0] * 19)["cls"] == "Low"
    r = score_assessment([3, 3, 3] + [0] * 16)
    assert abs(r["weighted"] - 21.7) < 1e-6 and abs(r["raw"] - 300 / 19) < 1e-6


def test_actions_sum_to_full_score():
    a = [1, 0, 2, 3, 1, 0, 2, 2, 0, 1, 3, 1, 0, 2, 1, 0, 2, 3, 1]
    r = build_report(a)
    total = r["score"]["weighted"] + sum(x["gain"] for x in r["actions"])
    assert abs(total - 100) < 1e-6
    assert r["projection"][-1]["score"] > 99.999


def test_orders_respect_prerequisites_and_plan_hits_target():
    r = build_report([0] * 19, target=75)
    for order in r["orders"].values():
        pos = {i: k for k, i in enumerate(order)}
        for x in r["actions"]:
            if x["prereq"]:
                assert pos[x["prereq"]] < pos[x["id"]]
    assert r["score"]["weighted"] + r["plan_info"]["gain"] >= 75
    assert abs(r["phases"][-1]["score_after"] - (r["score"]["weighted"] + r["plan_info"]["gain"])) < 1e-6


def test_perfect_score_has_no_actions():
    r = build_report([3] * 19)
    assert r["actions"] == [] and r["plan"] == []


def test_api():
    assert c.get("/api/instrument").json()["n_items"] == 19
    assert c.post("/api/report", json={"answers": [2] * 19}).status_code == 200
    assert c.post("/api/report", json={"answers": [4] * 19}).status_code == 422
    assert c.post("/api/report", json={"answers": [1] * 5}).status_code == 422


def test_selected_plan():
    r = build_report([0] * 19, target=75, selected=["Q1.1:1", "Q1.1:2", "bogus"])
    assert [x["id"] for x in r["plan"]] == ["Q1.1:1", "Q1.1:2"]
    assert abs(r["plan_info"]["gain"] - 2 * (100 / 3) * 0.217 / 3) < 1e-9
