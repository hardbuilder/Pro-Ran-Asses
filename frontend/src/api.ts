export interface Item { id: string; text: string }
export interface Dimension { id: string; name: string; mapping: string; weight: number; items: Item[] }
export interface Instrument { dimensions: Dimension[]; n_items: number; weights: number[]; levels: string[] }

export interface DimScore {
  id: string; name: string; mapping: string; weight: number; score: number; maturity: string;
  contribution: number; gap_points: number; rank: number;
}
export interface Score {
  weighted: number; raw: number; cls: string; raw_cls: string; stress: number;
  weakest: { id: string; name: string; score: number };
  dimensions: DimScore[]; distribution: number[];
  items: { id: string; text: string; dim: string; answer: number }[];
}
export interface Action {
  id: string; item: string; question: string; dim: string; dim_name: string; from: number; to: number;
  from_label: string; to_label: string; text: string; effort: 1 | 2 | 3; effort_label: string; ref: string;
  gain: number; gain_raw: number; prereq: string | null;
}
export type Strategy = "balanced" | "quick" | "gain" | "weakest";
export interface Report {
  score: Score; target: number; bands: [number, number];
  items: (Score["items"][number] & { level: string; ref: string; next: Action | null })[];
  stages: { name: string; sub: string; dims: string[]; weight: number; score: number }[];
  summary: { headline: string; paragraphs: string[]; strengths: string[]; critical: string[]; plan_line: string };
  actions: Action[]; orders: Record<Strategy, string[]>;
  plan: Action[]; plan_info: { actions: number; gain: number; projected: number };
  phases: { name: string; span: string; actions: Action[]; gain: number; score_after: number }[];
  projection: { n: number; score: number; effort: number }[];
  scenarios: { name: string; span: string; score: number; actions: number }[];
  why: Record<string, string>; weights: Record<string, number>;
}

async function call<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, body === undefined ? undefined : {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export const api = {
  instrument: () => call<Instrument>("/api/instrument"),
  report: (answers: number[], target?: number, selected?: string[] | null) =>
    call<Report>("/api/report", { answers, target, selected: selected ?? undefined }),
};
