// Types and helpers for the JSON that engine/09_export_dashboard.py writes. Nothing here invents data:
// every number on screen is counted from posts.json or read from meta.json.
import { createContext, useContext } from 'react';

export type TagValue = string | string[];

export interface Post {
  id: string; platform: string; source: string; url: string; date: string; rating: number | null;
  context: string; text: string; truncated: boolean; lang: string; recall_check: boolean;
  quote_ok: boolean | null; model: string; tags: Record<string, TagValue>;
}

export interface FieldValue { value: string; label: string; definition: string }
export interface FieldDef { name: string; kind: 'single' | 'multi'; label: string; question: string; values: FieldValue[] }

export interface Source {
  platform: string; name: string; where: string; access: string; collected: number; after_cleaning: number;
  keyword_match: number; sent_to_ai: number; tagged: number; about_settling: number; app_other_topic: number;
  not_relevant: number; date_from: string; date_to: string; url: string;
}

export interface ScoreRow {
  blocker: string; label: string; why: string; posts: number; bias_adjusted_share: number; avg_pain: number;
  influence: number; allowed: number; bucket: string; small_sample: boolean; score_0_100: number; ids: string[];
}

export interface BlockerRow {
  blocker: string; label: string; posts: number; share: number; bias_adjusted_share: number; avg_pain: number;
  share_in_complaints: number | ''; share_in_non_complaints: number | ''; top_group: string; bucket: string;
}

export interface HypothesisTest {
  field: string; values: string[]; labels: string[]; posts: number; base: number; base_name: string; ids: string[];
}
export interface Hypothesis {
  id: string; bucket: string; title: string; statement: string; expect_quiet: boolean; tests: HypothesisTest[];
  evidence_posts: number; status: 'untested' | 'supported' | 'challenged' | 'mixed'; status_note: string;
}

export type View =
  | { type: 'dist'; field: string }
  | { type: 'cross'; row: string; col: string }
  | { type: 'compare'; field: string }
  | { type: 'focus'; field: string; values: string[] }
  | { type: 'text'; field: string };

export interface Question { id: string; theme: string; question: string; views: View[]; limit: string }

export interface ValidationResult {
  left: string; right: string; field: string; n: number; agreement: number; kappa: number | null; pass: boolean; measure?: string;
}

export interface Meta {
  generated_at: string; fake: boolean; status: 'tagged' | 'collected_only';
  tagging: { file: string; models: string[]; prompt_versions: string[]; current_prompt_version: string; codebook_version: string;
    tagged: number; relevant: number; app_other_topic: number; not_relevant: number; to_tag: number };
  collection: { sources: Source[]; collected: number; after_cleaning: number; sent_to_ai: number; dates: [string, string] };
  checks: { recall: { checked: number; relevant: number; dropped_total: number }; quotes: { found: number; not_found: number }; low_confidence: number };
  opportunities: { scores: ScoreRow[]; blockers: BlockerRow[]; platforms_counted: string[]; min_posts_per_platform: number; formula: string };
  codebook: { version: string; fields: FieldDef[] };
  questions: Question[];
  hypotheses: Hypothesis[];
  validation: null | { rater: 'human' | 'second_ai'; rater_name: string; posts: number; targets: { agreement: number; kappa: number }; results: ValidationResult[]; disagreements: number };
  evidence_log: Record<string, string>[];
  decisions: { date: string; decision: string; why: string; evidence: string }[];
  limitations: string[];
}

export interface Evidence { id: string; quote: string }
export interface Belief { id: string; belief: string; question: string; support: Evidence[]; against: Evidence[]; but: string; ask: string; late_ids: string[] }
/** engine/10_detective.py: only answers that two AIs both gave. */
export interface Detective {
  settling: number; happy: number; agree: { step: number; money: number };
  steps: Record<string, string[]>; money: Record<string, string[]>; likes: Record<string, string[]>; beliefs: Belief[];
}
export interface Data { meta: Meta; posts: Post[]; detective: Detective | null }

export async function loadData(): Promise<Data> {
  const get = (f: string) => fetch(`${import.meta.env.BASE_URL}data/${f}`, { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    return r.json();
  });
  const [meta, posts, detective] = await Promise.all([get('meta.json'), get('posts.json'), get('detective.json').catch(() => null)]);
  return { meta, posts, detective };
}

export const asList = (v: TagValue | undefined): string[] => (v == null ? [] : Array.isArray(v) ? v : [v]);

// Values that mean "the post did not say". They are counted but shown apart, never as a finding.
export const SILENT = new Set(['unknown', 'unclear', 'na', 'not_applicable', 'none', 'none_mentioned', 'not_specific', 'not_mentioned']);

export class Index {
  fields: Map<string, FieldDef>;
  byId: Map<string, Post>;
  relevant: Post[];
  constructor(public meta: Meta, public posts: Post[], public detective: Detective | null = null) {
    this.fields = new Map(meta.codebook.fields.map((f) => [f.name, f]));
    this.byId = new Map(posts.map((p) => [p.id, p]));
    this.relevant = posts.filter((p) => p.tags.relevance === 'settling_or_sharing');
  }
  field(name: string) { return this.fields.get(name); }
  fieldLabel(name: string) {
    if (name === 'unmet_need') return 'Unmet need';
    if (name === 'time_mentioned') return 'Time mentioned';
    return this.fields.get(name)?.label ?? name.replace(/_/g, ' ');
  }
  label(field: string, value: string) {
    return this.fields.get(field)?.values.find((v) => v.value === value)?.label ?? value.replace(/_/g, ' ');
  }
  definition(field: string, value: string) {
    return this.fields.get(field)?.values.find((v) => v.value === value)?.definition ?? '';
  }
  /** Each value of a field with the ids of the posts carrying it, most common first. */
  count(posts: Post[], field: string, opts: { keepSilent?: boolean } = {}) {
    const def = this.fields.get(field);
    const ids = new Map<string, string[]>();
    for (const p of posts) for (const v of asList(p.tags[field])) {
      if (!opts.keepSilent && SILENT.has(v)) continue;
      if (!ids.has(v)) ids.set(v, []);
      ids.get(v)!.push(p.id);
    }
    const order = def ? def.values.map((v) => v.value) : [...ids.keys()];
    return [...ids.entries()]
      .map(([value, list]) => ({ value, label: this.label(field, value), definition: this.definition(field, value), ids: list, count: list.length }))
      .sort((a, b) => b.count - a.count || order.indexOf(a.value) - order.indexOf(b.value));
  }
  /** Posts that state anything for this field (not a silent value). */
  stating(posts: Post[], field: string) {
    return posts.filter((p) => asList(p.tags[field]).some((v) => !SILENT.has(v)));
  }
  postsFor(ids: string[]) { return ids.map((i) => this.byId.get(i)).filter(Boolean) as Post[]; }
}

export const DataContext = createContext<Index | null>(null);
export function useIndex() {
  const ix = useContext(DataContext);
  if (!ix) throw new Error('data not loaded');
  return ix;
}

export interface Selection { title: string; note?: string; ids: string[]; field?: string; value?: string }
export const SelectionContext = createContext<(s: Selection) => void>(() => {});
export const useSelect = () => useContext(SelectionContext);

export const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : '–');
export const fmt = (n: number) => n.toLocaleString('en-IN');
export function fmtDate(d: string) {
  if (!d) return '';
  const dt = new Date(d + 'T00:00:00');
  return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
