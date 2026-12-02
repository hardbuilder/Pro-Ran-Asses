import type { DimScore, Report } from "./api";

export const INK = "#1b1a17", MUTE = "#7a7569", LINE = "#d8d3c6", ACCENT = "#c2410c";
export const LEVEL_COLORS = ["#c2410c", "#e3b169", "#9fb89b", "#2f5d50"];
const short = (n: string) => n.replace("Identity and Access Mgmt.", "Identity & Access").replace("Patch/Vulnerability Mgmt.", "Patching")
  .replace("Incident Response and BC", "Incident Response").replace("Backup and Recovery", "Backup").replace("Security Monitoring", "Monitoring")
  .replace("Network Segmentation", "Segmentation").replace("Endpoint Security", "Endpoint").replace("Security Awareness", "Awareness");
export { short };

/** Large ring gauge for a 0-100 score */
export function Ring({ value, size = 200, label }: { value: number; size?: number; label?: string }) {
  const r = size / 2 - 12, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, value));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Score ${v.toFixed(1)} of 100`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={LINE} strokeWidth={10} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={ACCENT} strokeWidth={10} strokeLinecap="butt"
        strokeDasharray={`${(v / 100) * c} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" fontSize={size * 0.3} fontFamily="Georgia, serif" fill={INK}>{v.toFixed(0)}</text>
      {label && <text x="50%" y={size * 0.68} textAnchor="middle" fontSize={11} fill={MUTE} letterSpacing="1.5">{label}</text>}
    </svg>
  );
}

export function Radar({ dims, size = 330 }: { dims: DimScore[]; size?: number }) {
  const cx = size / 2, cy = size / 2, R = size / 2 - 50, n = dims.length;
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2, r = (v / 100) * R;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  };
  const poly = (v: (i: number) => number) => dims.map((_, i) => pt(i, v(i)).join(",")).join(" ");
  return (
    <svg viewBox={`-90 0 ${size + 180} ${size}`} width="100%" role="img" aria-label="Dimension radar">
      {[25, 50, 75, 100].map((g) => (
        <polygon key={g} points={poly(() => g)} fill="none" stroke={g === 75 ? MUTE : LINE} strokeDasharray={g === 75 ? "3 3" : undefined} />
      ))}
      {dims.map((_, i) => <line key={i} x1={cx} y1={cy} x2={pt(i, 100)[0]} y2={pt(i, 100)[1]} stroke={LINE} />)}
      <polygon points={poly((i) => dims[i].score)} fill={ACCENT} fillOpacity={0.16} stroke={ACCENT} strokeWidth={2} />
      {dims.map((d, i) => {
        const [x, y] = pt(i, d.score), [lx, ly] = pt(i, 122);
        return (
          <g key={d.id}>
            <circle cx={x} cy={y} r={3.5} fill={ACCENT} />
            <text x={lx} y={ly} textAnchor={lx < cx - 8 ? "end" : lx > cx + 8 ? "start" : "middle"} dominantBaseline="central" fontSize={10.5} fill={INK}>
              {short(d.name)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** One strip: each dimension's width is its weight (max points); fill is points earned */
export function WeightStrip({ dims }: { dims: DimScore[] }) {
  const W = 700, H = 54;
  let x = 0;
  return (
    <svg viewBox={`0 0 ${W} ${H + 52}`} width="100%" role="img" aria-label="Points earned per dimension">
      {dims.map((d) => {
        const w = d.weight * W, fill = (d.score / 100) * H, x0 = x, k = dims.indexOf(d); x += w;
        const dy = d.weight < 0.1 && k % 2 === 1 ? 22 : 0;
        return (
          <g key={d.id}>
            <rect x={x0 + 1} y={0} width={w - 2} height={H} fill="#efeadf" />
            <rect x={x0 + 1} y={H - fill} width={w - 2} height={fill} fill={d.score < 50 ? ACCENT : d.score < 75 ? "#e3b169" : "#2f5d50"} />
            <text x={k === dims.length - 1 ? x0 + w : x0 + w / 2} y={H + 13 + dy} textAnchor={k === dims.length - 1 ? "end" : "middle"} fontSize={9.5} fill={INK}>{short(d.name).split(" ")[0]}</text>
            <text x={k === dims.length - 1 ? x0 + w : x0 + w / 2} y={H + 26 + dy} textAnchor={k === dims.length - 1 ? "end" : "middle"} fontSize={9} fill={MUTE}>{(d.weight * 100).toFixed(1)}%</text>
          </g>
        );
      })}
    </svg>
  );
}

export function HBars({ rows, max = 100, color = ACCENT, fmt = (v: number) => v.toFixed(0), labelW = 150 }: {
  rows: { label: string; value: number; color?: string }[]; max?: number; color?: string; fmt?: (v: number) => string; labelW?: number;
}) {
  const RH = 26, W = 640, bw = W - labelW - 50;
  return (
    <svg viewBox={`0 0 ${W} ${rows.length * RH + 4}`} width="100%">
      {rows.map((r, i) => (
        <g key={r.label} transform={`translate(0 ${i * RH})`}>
          <text x={labelW - 8} y={RH / 2} textAnchor="end" dominantBaseline="central" fontSize={11.5} fill={INK}>{r.label}</text>
          <rect x={labelW} y={5} width={bw} height={RH - 10} fill="#efeadf" />
          <rect x={labelW} y={5} width={Math.max(0, (r.value / max) * bw)} height={RH - 10} fill={r.color ?? color} />
          <text x={labelW + bw + 8} y={RH / 2} dominantBaseline="central" fontSize={11.5} fill={INK}>{fmt(r.value)}</text>
        </g>
      ))}
    </svg>
  );
}

export function Distribution({ counts }: { counts: number[] }) {
  const total = counts.reduce((a, b) => a + b, 0) || 1;
  let x = 0;
  const names = ["Absent", "Partial", "Implemented", "Verified"];
  return (
    <svg viewBox="0 0 700 64" width="100%">
      {counts.map((c, v) => {
        const w = (c / total) * 700, x0 = x; x += w;
        return c ? (
          <g key={v}>
            <rect x={x0} y={0} width={w} height={28} fill={LEVEL_COLORS[v]} />
            <text x={x0 + w / 2} y={14} textAnchor="middle" dominantBaseline="central" fontSize={12} fill={v === 1 || v === 2 ? INK : "#fff"}>{c}</text>
          </g>
        ) : null;
      })}
      {names.map((nm, v) => (
        <g key={nm} transform={`translate(${v * 175} 46)`}>
          <rect width={10} height={10} fill={LEVEL_COLORS[v]} /><text x={16} y={9} fontSize={11} fill={INK}>{nm}</text>
        </g>
      ))}
    </svg>
  );
}

export function Heatmap({ report }: { report: Report }) {
  const dims = report.score.dimensions;
  const RH = 46, CW = 150, LW = 150;
  return (
    <svg viewBox={`0 0 ${LW + CW * 3 + 10} ${dims.length * RH}`} width="100%" role="img" aria-label="Control heat map">
      {dims.map((d, r) => {
        const its = report.items.filter((i) => i.dim === d.id);
        return (
          <g key={d.id} transform={`translate(0 ${r * RH})`}>
            <text x={LW - 12} y={RH / 2 - 6} textAnchor="end" fontSize={11.5} fill={INK} dominantBaseline="central">{short(d.name)}</text>
            <text x={LW - 12} y={RH / 2 + 9} textAnchor="end" fontSize={9.5} fill={MUTE} dominantBaseline="central">{d.score.toFixed(0)} · {(d.weight * 100).toFixed(0)}%</text>
            {its.map((it, c) => (
              <g key={it.id} transform={`translate(${LW + c * CW} 0)`}>
                <rect x={2} y={3} width={CW - 6} height={RH - 6} fill={LEVEL_COLORS[it.answer]} />
                <text x={10} y={RH / 2 - 5} fontSize={10.5} fill={it.answer === 1 || it.answer === 2 ? INK : "#fff"}>{it.id}</text>
                <text x={10} y={RH / 2 + 9} fontSize={10} fill={it.answer === 1 || it.answer === 2 ? INK : "#fff"}>{it.level}</text>
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

export function Projection({ report }: { report: Report }) {
  const W = 700, H = 280, P = { l: 44, r: 16, t: 14, b: 40 };
  const pr = report.projection, maxN = pr[pr.length - 1].n || 1;
  const x = (n: number) => P.l + (n / maxN) * (W - P.l - P.r);
  const y = (v: number) => P.t + (1 - v / 100) * (H - P.t - P.b);
  let cum = 0;
  const planPts = [{ n: 0, s: report.score.weighted }, ...report.phases.map((p) => { cum += p.actions.length; return { n: cum, s: p.score_after }; })];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Score projection">
      {[0, 25, 50, 75, 100].map((g) => (
        <g key={g}><line x1={P.l} x2={W - P.r} y1={y(g)} y2={y(g)} stroke={LINE} /><text x={P.l - 8} y={y(g)} textAnchor="end" dominantBaseline="central" fontSize={10} fill={MUTE}>{g}</text></g>
      ))}
      <line x1={P.l} x2={W - P.r} y1={y(report.target)} y2={y(report.target)} stroke={INK} strokeDasharray="4 4" />
      <text x={W - P.r} y={y(report.target) - 5} textAnchor="end" fontSize={10.5} fill={INK}>target {report.target.toFixed(0)}</text>
      <polyline fill="none" stroke={LINE} strokeWidth={2.5} points={pr.map((p) => `${x(p.n)},${y(p.score)}`).join(" ")} />
      <polyline fill="none" stroke={ACCENT} strokeWidth={2.5} points={planPts.map((p) => `${x(p.n)},${y(p.s)}`).join(" ")} />
      {planPts.map((p, i) => <circle key={i} cx={x(p.n)} cy={y(p.s)} r={4} fill={ACCENT} />)}
      <text x={(W + P.l) / 2} y={H - 6} textAnchor="middle" fontSize={11} fill={MUTE}>improvement steps completed</text>
      <g transform={`translate(${P.l + 10} ${P.t + 6})`} fontSize={10.5} fill={INK}>
        <line x1={0} x2={18} y1={0} y2={0} stroke={ACCENT} strokeWidth={2.5} /><text x={24} y={3}>selected plan</text>
        <line x1={120} x2={138} y1={0} y2={0} stroke={LINE} strokeWidth={2.5} /><text x={144} y={3}>all steps, best value first</text>
      </g>
    </svg>
  );
}

export function EffortImpact({ report }: { report: Report }) {
  const W = 700, H = 230, P = { l: 56, r: 20, t: 14, b: 34 };
  const maxG = Math.max(...report.actions.map((a) => a.gain), 1);
  const planIds = new Set(report.plan.map((a) => a.id));
  const x = (e: number) => P.l + ((e - 0.5) / 3) * (W - P.l - P.r);
  const y = (g: number) => P.t + (1 - g / (maxG * 1.1)) * (H - P.t - P.b);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Effort versus impact">
      {[1, 2, 3].map((e) => (
        <g key={e}><line x1={x(e)} x2={x(e)} y1={P.t} y2={H - P.b} stroke={LINE} />
          <text x={x(e)} y={H - 14} textAnchor="middle" fontSize={11} fill={INK}>{["Days", "Weeks", "Months"][e - 1]}</text></g>
      ))}
      <text transform={`translate(14 ${H / 2}) rotate(-90)`} textAnchor="middle" fontSize={11} fill={MUTE}>points gained</text>
      {report.actions.map((a, i) => {
        const jitter = ((i * 37) % 21 - 10) * 3.2;
        const inPlan = planIds.has(a.id);
        return <circle key={a.id} cx={x(a.effort) + jitter} cy={y(a.gain)} r={5} fill={inPlan ? ACCENT : "none"} stroke={inPlan ? ACCENT : MUTE} strokeWidth={1.3} opacity={0.85} />;
      })}
    </svg>
  );
}
