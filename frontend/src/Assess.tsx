import { useEffect, useMemo, useState } from "react";
import type { Instrument } from "./api";
import { short } from "./charts";

const HINT = ["Not in place", "Started, or covers only some systems", "In place across critical systems", "In place, and checked or tested recently"];
const LABEL = ["Absent", "Partial", "Implemented", "Verified"];

export default function Assess({ inst, answers, setAnswers, done, report }: {
  inst: Instrument; answers: (number | null)[]; setAnswers: (a: (number | null)[]) => void;
  done: () => void; report: () => void;
}) {
  const flat = useMemo(() => inst.dimensions.flatMap((d) => d.items.map((q) => ({ ...q, dim: d }))), [inst]);
  const first = answers.findIndex((a) => a === null);
  const [i, setI] = useState(first === -1 ? 0 : first);
  const q = flat[i];
  const complete = answers.every((a) => a !== null);
  const go = (n: number) => setI(Math.max(0, Math.min(flat.length - 1, n)));

  const answer = (v: number) => {
    setAnswers(answers.map((a, k) => (k === i ? v : a)));
    if (i < flat.length - 1) setTimeout(() => go(i + 1), 160);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (e.key >= "0" && e.key <= "3") answer(+e.key);
      else if (e.key === "ArrowRight" || e.key === "ArrowDown") go(i + 1);
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") go(i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const example = () => setAnswers(flat.map((_, k) => [3, 2, 1, 2, 1, 0][k % 6]));

  return (
    <main className="assess">
      <div className="kicker">
        <span>{q.dim.name}</span>
        <span>{String(i + 1).padStart(2, "0")} / {flat.length}</span>
      </div>
      <h1 className="q">{q.text}</h1>

      <div className="opts" role="radiogroup" aria-label={q.text}>
        {LABEL.map((l, v) => (
          <button key={v} role="radio" aria-checked={answers[i] === v} className={answers[i] === v ? "sel" : ""} onClick={() => answer(v)}>
            <kbd>{v}</kbd><b>{l}</b><span>{HINT[v]}</span>
          </button>
        ))}
      </div>

      <div className="steps">
        <button className="ghost" onClick={() => go(i - 1)} disabled={i === 0}>← back</button>
        <button className="ghost" onClick={() => go(i + 1)} disabled={i === flat.length - 1}>skip →</button>
        <span className="sp" />
        {complete
          ? <><button className="solid" onClick={done}>Improve my score</button><button className="ghost" onClick={report}>Open report</button></>
          : <button className="ghost" onClick={example}>fill with example</button>}
      </div>

      <div className="profile" aria-label="Answer profile">
        {inst.dimensions.map((d) => (
          <div className="grp" key={d.id}>
            <div className="ticks">
              {d.items.map((it) => {
                const k = flat.findIndex((f) => f.id === it.id), a = answers[k];
                return (
                  <button key={it.id} className={`tick ${k === i ? "cur" : ""} ${a === null ? "empty" : ""}`} title={`${it.id} ${it.text}`}
                    onClick={() => setI(k)} aria-label={`Question ${it.id}${a === null ? ", unanswered" : `, ${LABEL[a]}`}`}>
                    <i style={{ height: a === null ? 3 : 6 + a * 9 }} />
                  </button>
                );
              })}
            </div>
            <span className={d.id === q.dim.id ? "on" : ""} onClick={() => setI(flat.findIndex((f) => f.dim.id === d.id))}>
              {short(d.name)}
            </span>
          </div>
        ))}
      </div>
    </main>
  );
}
