import { useEffect, useMemo, useState } from "react";
import { api, Instrument, Report } from "./api";
import Assess from "./Assess";
import Improve from "./Improve";
import ReportView from "./Report";

const KEY = "rrl.v2";
export type View = "assess" | "improve" | "report";
export interface Meta { org: string; assessor: string; date: string }

function load(n: number) {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (s && Array.isArray(s.answers) && s.answers.length === n) return s;
  } catch { /* storage unavailable */ }
  return null;
}

export default function App() {
  const [inst, setInst] = useState<Instrument | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [meta, setMeta] = useState<Meta>({ org: "", assessor: "", date: new Date().toISOString().slice(0, 10) });
  const [view, setView] = useState<View>("assess");
  const [target, setTarget] = useState(75);
  const [selection, setSelection] = useState<string[] | null>(null);
  const [report, setReport] = useState<Report | null>(null);

  useEffect(() => {
    api.instrument().then((i) => {
      setInst(i);
      const s = load(i.n_items);
      setAnswers(s?.answers ?? Array(i.n_items).fill(null));
      if (s?.meta) setMeta((m) => ({ ...m, ...s.meta }));
      if (s?.target) setTarget(s.target);
    }).catch((e) => setErr(e.message));
  }, []);

  useEffect(() => {
    if (!inst) return;
    try { localStorage.setItem(KEY, JSON.stringify({ answers, meta, target })); } catch { /* ignore */ }
  }, [answers, meta, target, inst]);

  const complete = answers.length > 0 && answers.every((a) => a !== null);
  useEffect(() => {
    if (!complete) { setReport(null); return; }
    let live = true;
    const t = setTimeout(() => {
      api.report(answers as number[], target, selection).then((r) => live && setReport(r)).catch((e) => live && setErr(e.message));
    }, 150);
    return () => { live = false; clearTimeout(t); };
  }, [answers, target, selection, complete]);

  const live = useMemo(() => {
    if (!inst) return 0;
    let k = 0, r = 0;
    inst.dimensions.forEach((d, j) => {
      let sum = 0;
      d.items.forEach(() => { sum += answers[k++] ?? 0; });
      r += inst.weights[j] * (sum / d.items.length) * (100 / 3);
    });
    return r;
  }, [inst, answers]);

  const changeAnswers = (a: (number | null)[]) => { setAnswers(a); setSelection(null); };

  if (err) return <div className="boot">Cannot reach the API ({err}). Start the backend on port 8000.</div>;
  if (!inst) return <div className="boot">Loading…</div>;

  return (
    <div className={`app v-${view}`}>
      <header className="top">
        <div className="brand">Ransomware readiness</div>
        <nav>
          {(["assess", "improve", "report"] as const).map((v) => (
            <button key={v} className={view === v ? "on" : ""} disabled={v !== "assess" && !complete} onClick={() => setView(v)}
              title={v !== "assess" && !complete ? "Answer all questions first" : undefined}>{v}</button>
          ))}
        </nav>
        <div className="live" aria-live="polite"><span>{complete ? "score" : "so far"}</span>{(report?.score.weighted ?? live).toFixed(1)}</div>
      </header>

      {view === "assess" && <Assess inst={inst} answers={answers} setAnswers={changeAnswers} done={() => setView("improve")} report={() => setView("report")} />}
      {view === "improve" && report && (
        <Improve report={report} target={target} setTarget={(t) => { setTarget(t); setSelection(null); }}
          selection={selection} setSelection={setSelection} openReport={() => setView("report")} />
      )}
      {view === "report" && report && <ReportView report={report} meta={meta} setMeta={setMeta} />}
      {view !== "assess" && !report && <div className="boot">Building…</div>}
    </div>
  );
}
