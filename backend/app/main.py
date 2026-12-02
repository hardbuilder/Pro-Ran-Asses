"""FastAPI backend: instrument, live scoring and the full report."""
from __future__ import annotations

import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .instrument import N_ITEMS, PAPER_WEIGHTS, instrument_payload
from .recommendations import LEVELS
from .report import build_report

app = FastAPI(title="Ransomware Readiness Assessment", version="2.0.0")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
                   allow_methods=["*"], allow_headers=["*"])


@app.get("/api/instrument")
def instrument():
    return {**instrument_payload(), "weights": PAPER_WEIGHTS.tolist(), "levels": LEVELS}


class ReportRequest(BaseModel):
    answers: list[int] = Field(min_length=N_ITEMS, max_length=N_ITEMS)
    target: float | None = Field(default=None, gt=0, le=100)
    selected: list[str] | None = None


@app.post("/api/report")
def report(req: ReportRequest):
    if any(a < 0 or a > 3 for a in req.answers):
        raise HTTPException(422, "each answer must be 0..3")
    return build_report(req.answers, req.target, req.selected)


@app.get("/api/health")
def health():
    return {"status": "ok"}


DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if DIST.exists():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        f = DIST / path
        return FileResponse(f if path and f.is_file() else DIST / "index.html")
