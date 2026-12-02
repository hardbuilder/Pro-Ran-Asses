import { ReactNode } from "react";
import type { Action, Report } from "./api";
import type { Meta } from "./App";
import { Distribution, EffortImpact, HBars, Heatmap, LEVEL_COLORS, Projection, Radar, Ring, WeightStrip, short } from "./charts";

const f1 = (v: number) => v.toFixed(1);
const dots = (e: number) => "●".repeat(e) + "○".repeat(3 - e);
const longDate = (d: string) => { const t = new Date(d); return isNaN(+t) ? d : t.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }); };

function Sheet({ title, kicker, meta, children, cover, flow }: { title?: string; kicker?: string; meta: Meta; children: ReactNode; cover?: boolean; flow?: boolean }) {
  return (
    <section className={`sheet ${cover ? "cover" : ""} ${flow ? "flow" : ""}`}>
      {!cover && <div className="run"><span>Ransomware Readiness Report</span><span>{meta.org || "Organisation"}</span></div>}
      {kicker && <div className="sk">{kicker}</div>}
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}

const Stat = ({ v, l }: { v: string; l: string }) => <div className="stat"><b>{v}</b><span>{l}</span></div>;

function StepList({ acts, limit }: { acts: Action[]; limit?: number }) {
  const shown = limit ? acts.slice(0, limit) : acts;
  return (
    <>
      <table className="t steps">
        <tbody>
          {shown.map((a) => (
            <tr key={a.id}>
              <td className="id">{a.item}</td>
              <td>{a.text}<small>{a.dim_name} · {a.from_label} → {a.to_label} · {a.ref}</small></td>
              <td className="n">{dots(a.effort)}</td><td className="n">+{f1(a.gain)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {limit && acts.length > limit && <p className="more">+ {acts.length - limit} more steps listed in Appendix C</p>}
    </>
  );
}

export default function ReportView({ report: r, meta, setMeta }: { report: Report; meta: Meta; setMeta: (m: Meta) => void }) {
  const sc = r.score, dims = sc.dimensions;
  const byDim = (id: string) => r.items.filter((i) => i.dim === id);
  const sortedGap = [...dims].sort((a, b) => b.gap_points - a.gap_points);
  const field = (k: keyof Meta, ph: string, type = "text") => (
    <input className="fld" type={type} placeholder={ph} value={meta[k]} onChange={(e) => setMeta({ ...meta, [k]: e.target.value })} aria-label={ph} />
  );
  const groups: typeof dims[] = [];
  for (let k = 0; k < dims.length; k += 3) groups.push(dims.slice(k, k + 3));
  const lowItems = r.items.filter((i) => i.answer === 0);
  const verified = r.items.filter((i) => i.answer === 3).length;
  const planTotal = r.plan.length;

  return (
    <div className="report">
      <div className="bar noprint">
        <span>Report preview — set the organisation details on the cover, then print or save as PDF (A4).</span>
        <button className="solid" onClick={() => window.print()}>Print / Save PDF</button>
      </div>

      {/* 1 — cover */}
      <Sheet meta={meta} cover>
        <div className="cv-top">Ransomware<br />Readiness<br />Report</div>
        <div className="cv-mid">
          <Ring value={sc.weighted} size={230} label={sc.cls.toUpperCase() + " READINESS"} />
          <div className="cv-stats">
            <Stat v={f1(sc.weighted)} l="Weighted score" />
            <Stat v={f1(sc.raw)} l="Unweighted average" />
            <Stat v={f1(sc.stress)} l="Weakest-link stress score" />
            <Stat v={`${verified}/19`} l="Controls verified" />
          </div>
        </div>
        <div className="cv-meta">
          <label>Organisation{field("org", "Organisation name")}</label>
          <label>Assessed by{field("assessor", "Assessor name")}</label>
          <label>Date{field("date", "Date", "date")}<span className="print-only">{longDate(meta.date)}</span></label>
        </div>
      </Sheet>

      {/* 2 — executive summary */}
      <Sheet meta={meta} kicker="01" title="Executive summary">
        <p className="lead">{r.summary.headline}</p>
        <div className="two">
          <div>{r.summary.paragraphs.map((p, i) => <p key={i}>{p}</p>)}<p><b>{r.summary.plan_line}</b></p></div>
          <div><Radar dims={dims} /></div>
        </div>
        <div className="kpis">
          <Stat v={String(dims.filter((d) => d.score < 50).length)} l="dimensions below 50" />
          <Stat v={String(lowItems.length)} l="controls entirely absent" />
          <Stat v={`+${f1(100 - sc.weighted)}`} l="points still available" />
          <Stat v={String(r.actions.length)} l="improvement steps to full marks" />
        </div>
      </Sheet>

      {/* 3 — dimension performance */}
      <Sheet meta={meta} kicker="02" title="Performance by dimension">
        <p className="cap">Where the 100 points sit. Each block’s width is its weight; the filled height is how much of it you have earned.</p>
        <WeightStrip dims={dims} />
        <table className="t dim">
          <thead><tr><th>Dimension</th><th>Framework</th><th className="n">Weight</th><th className="n">Score</th><th>Maturity</th><th className="n">Earned</th><th className="n">Lost</th><th className="n">Rank</th></tr></thead>
          <tbody>
            {dims.map((d) => (
              <tr key={d.id}><td>{d.name}</td><td>{d.mapping}</td><td className="n">{(d.weight * 100).toFixed(1)}%</td>
                <td className="n"><b>{f1(d.score)}</b></td><td><span className={`mat ${d.maturity.toLowerCase()}`}>{d.maturity}</span></td>
                <td className="n">{f1(d.contribution)}</td><td className="n">{f1(d.gap_points)}</td><td className="n">{d.rank}</td></tr>
            ))}
            <tr className="sum"><td colSpan={3}>Total</td><td className="n">{f1(sc.weighted)}</td><td /><td className="n">{f1(sc.weighted)}</td><td className="n">{f1(100 - sc.weighted)}</td><td /></tr>
          </tbody>
        </table>
        <h3>Points lost, largest first</h3>
        <HBars rows={sortedGap.map((d) => ({ label: short(d.name), value: d.gap_points }))} max={Math.max(...dims.map((d) => d.gap_points))} fmt={f1} />
      </Sheet>

      {/* 4 — control heat map */}
      <Sheet meta={meta} kicker="03" title="Control-level view">
        <p className="cap">All 19 controls by dimension. Colour shows the level reached; the figure beside each dimension is its score and weight.</p>
        <Heatmap report={r} />
        <h3>How answers are distributed</h3>
        <Distribution counts={sc.distribution} />
        <div className="two">
          <div><h3>Absent controls</h3>
            {lowItems.length ? <ul className="ul">{lowItems.map((i) => <li key={i.id}><b>{i.id}</b> {i.text}</li>)}</ul> : <p>None. Every control has at least been started.</p>}</div>
          <div><h3>Verified controls</h3>
            {verified ? <ul className="ul">{r.items.filter((i) => i.answer === 3).map((i) => <li key={i.id}><b>{i.id}</b> {i.text}</li>)}</ul> : <p>None yet. Testing is what turns a control into evidence.</p>}</div>
        </div>
      </Sheet>

      {/* 5 — attack chain */}
      <Sheet meta={meta} kicker="04" title="Resilience across the attack chain">
        <p className="cap">Dimensions regrouped by the point in an attack where they act.</p>
        <div className="stages">
          {r.stages.map((s) => (
            <div key={s.name} className="stage">
              <div className="st-h">{s.name}<span>{s.sub}</span></div>
              <div className="st-n">{s.score.toFixed(0)}</div>
              <div className="st-bar"><i style={{ width: `${s.score}%`, background: s.score < 50 ? "#c2410c" : s.score < 75 ? "#e3b169" : "#2f5d50" }} /></div>
              <ul>{s.dims.map((id) => { const d = dims.find((x) => x.id === id)!; return <li key={id}><span>{short(d.name)}</span><b>{d.score.toFixed(0)}</b></li>; })}</ul>
            </div>
          ))}
        </div>
        <h3>Weakest-link check</h3>
        <p>Ransomware crews take the easiest path, so an average can flatter. The weakest dimension is <b>{sc.weakest.name}</b> at <b>{sc.weakest.score.toFixed(0)}</b>.
          Blending the weighted score with that dimension gives a stress score of <b>{f1(sc.stress)}</b>
          ({sc.stress < sc.weighted ? `${f1(sc.weighted - sc.stress)} below` : "in line with"} the headline score).</p>
        <h3>Weighted versus unweighted</h3>
        <HBars labelW={170} max={100} fmt={f1} rows={[
          { label: "Weighted (expert priorities)", value: sc.weighted }, { label: "Unweighted (all items equal)", value: sc.raw }, { label: "Weakest-link stress", value: sc.stress }]} />
        <p className="cap">Weighting reflects the judgement that backup and access controls matter most. It moves the score only modestly, so it is a way of ordering priorities, not a different verdict.</p>
      </Sheet>

      {/* 6.. — findings per dimension */}
      {groups.map((g, gi) => (
        <Sheet key={gi} meta={meta} kicker={gi === 0 ? "05" : undefined} title={gi === 0 ? "Findings and next steps" : undefined}>
          {g.map((d) => (
            <div key={d.id} className="dblock">
              <div className="dh"><h3>{d.name}</h3><span className={`mat ${d.maturity.toLowerCase()}`}>{d.maturity}</span><b>{f1(d.score)}</b></div>
              <p className="why">{r.why[d.id]}</p>
              <table className="t steps">
                <tbody>
                  {byDim(d.id).map((it) => (
                    <tr key={it.id}>
                      <td className="id">{it.id}</td>
                      <td>{it.text}<small>{it.next ? <>Next: {it.next.text} · {it.ref}</> : "Verified — keep evidence current."}</small></td>
                      <td className="lvl"><i style={{ background: LEVEL_COLORS[it.answer] }} />{it.level}</td>
                      <td className="n">{it.next ? `+${f1(it.next.gain)}` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </Sheet>
      ))}

      {/* improvement outlook */}
      <Sheet meta={meta} kicker="06" title="Improvement outlook">
        <Projection report={r} />
        <table className="t">
          <thead><tr><th>Scenario</th><th>Timeframe</th><th className="n">Steps</th><th className="n">Resulting score</th><th className="n">Change</th></tr></thead>
          <tbody>
            {r.scenarios.map((s) => <tr key={s.name}><td>{s.name}</td><td>{s.span}</td><td className="n">{s.actions}</td><td className="n"><b>{f1(s.score)}</b></td><td className="n">+{f1(s.score - sc.weighted)}</td></tr>)}
            <tr className="sum"><td>Your selected plan</td><td>to target {r.target.toFixed(0)}</td><td className="n">{planTotal}</td><td className="n">{f1(r.plan_info.projected)}</td><td className="n">+{f1(r.plan_info.gain)}</td></tr>
          </tbody>
        </table>
        <h3>Effort versus impact</h3>
        <p className="cap">Every available step. Filled points are in your plan.</p>
        <EffortImpact report={r} />
      </Sheet>

      {/* roadmap */}
      <Sheet meta={meta} kicker="07" title="Roadmap">
        {r.phases.map((p) => (
          <div key={p.name} className="phase">
            <div className="ph"><h3>{p.name}</h3><span>{p.span}</span><b>{p.actions.length ? `${f1(p.score_after)} after` : "no steps"}</b></div>
            {p.actions.length ? <StepList acts={p.actions} limit={5} /> : <p className="cap">Nothing selected for this phase.</p>}
          </div>
        ))}
      </Sheet>

      {/* appendices */}
      <Sheet meta={meta} kicker="A" title="Appendix A — Responses" flow>
        <table className="t dense">
          <thead><tr><th>ID</th><th>Control</th><th>Level</th><th className="n">Score</th><th>Ref</th></tr></thead>
          <tbody>
            {r.items.map((i) => <tr key={i.id}><td className="id">{i.id}</td><td>{i.text}</td>
              <td className="lvl"><i style={{ background: LEVEL_COLORS[i.answer] }} />{i.level}</td><td className="n">{(i.answer * 100 / 3).toFixed(0)}</td><td>{i.ref}</td></tr>)}
          </tbody>
        </table>
      </Sheet>

      <Sheet meta={meta} kicker="B" title="Appendix B — Method">
        <p><b>Instrument.</b> Nineteen controls across eight dimensions mapped to CIS Controls v8 and NIST CSF 2.0. Each is scored 0 absent, 1 partial,
          2 implemented, 3 implemented and tested or verified, and normalised to 0–100 (<i>S = 100·x / 3</i>).</p>
        <p><b>Scoring.</b> Dimension score <i>C<sub>j</sub></i> is the mean of its item scores. The overall score is <i>R = Σ W<sub>j</sub> · C<sub>j</sub></i>, using the
          dimension weights below, which come from an Analytic Hierarchy Process pairwise comparison completed by one rater (consistency ratio 0.0106).
          The unweighted figure is the plain mean of all 19 item scores.</p>
        <table className="t">
          <thead><tr><th>Dimension</th><th className="n">Items</th><th className="n">Weight</th><th className="n">Points per level step</th></tr></thead>
          <tbody>{dims.map((d) => { const n = byDim(d.id).length; return <tr key={d.id}><td>{d.name}</td><td className="n">{n}</td><td className="n">{(d.weight * 100).toFixed(1)}%</td><td className="n">{f1((100 / 3) * d.weight / n)}</td></tr>; })}</tbody>
        </table>
        <p><b>Bands.</b> Below 50 is Low, 50 to under 75 is Moderate, 75 and above is High. Dimension maturity: under 25 Critical, under 50 Weak, under 75 Developing, otherwise Strong.</p>
        <p><b>Stress score.</b> Half the weighted score plus half the weakest dimension score, to expose a single failing area that an average would hide.</p>
        <p><b>Improvement steps.</b> Each step raises one control by one level, in order. Points gained equal <i>(100/3) · W<sub>j</sub> / n<sub>j</sub></i>; effort is estimated as days, weeks or months.
          Plan ordering by “best value” ranks steps by points per unit of effort.</p>
        <p><b>Limitations.</b> Weights reflect a single rater’s judgement, and the bands are conventions rather than validated cut-offs. Simulation testing of this
          scoring approach found that weighting changes discrimination only slightly compared with a plain average, so treat the score as a structured self-assessment.
          It is an assessment aid, not a certification, an audit, or a guarantee of protection.</p>
      </Sheet>

      <section className="sheet flow">
        <div className="run"><span>Ransomware Readiness Report</span><span>{meta.org || "Organisation"}</span></div>
        <div className="sk">C</div><h2>Appendix C — All improvement steps</h2>
        <table className="t steps full">
          <thead><tr><th>ID</th><th>Step</th><th className="n">Effort</th><th className="n">Points</th></tr></thead>
          <tbody>
            {r.orders.balanced.map((id) => { const a = r.actions.find((x) => x.id === id)!; const inPlan = r.plan.some((p) => p.id === id);
              return <tr key={id}><td className="id">{a.item}</td><td>{inPlan && <em className="inplan">plan </em>}{a.text}<small>{a.dim_name} · {a.from_label} → {a.to_label} · {a.ref}</small></td>
                <td className="n">{dots(a.effort)}</td><td className="n">+{f1(a.gain)}</td></tr>; })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
