// Types and helpers for the JSON that engine/09_export_dashboard.py writes. Nothing here invents data:
// every number on screen is counted from posts.json or read from meta.json.
import { createContext, useContext } from 'react';

export type TagValue = string | string[];

export interface Post {
  id: string; platform: string; source: string; url: string; date: string; rating: number | null;
  context: string; text: string; truncated: boolean; lang: string; recall_check: boolean; feed: string;
  english?: string; english_title?: string; written_in?: string;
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
  bucket: string; small_sample: boolean; ids: string[];
  sources: number; late_posts: number; late_sources: string[]; late_ids: string[]; overdue_ids: string[]; evidence: 'linked' | 'hint' | 'unproven';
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
  evidence_posts: number; status: 'untested' | 'supported' | 'challenged' | 'mixed'; status_note: string; status_by?: string;
}

export type Strength = 'good' | 'some' | 'weak';
/** One question from the brief: a written answer, and the posts counted behind it. */
export interface BriefAnswer {
  id: string; question: string; answer: string; unknown: string; facts: { label: string; ids: string[] }[];
  basis_posts: number; basis_sources: number; two_ais: boolean; strength: Strength;
}
export type Stands = 'linked' | 'lead' | 'common' | 'narrow' | 'small' | 'few';
export interface Area {
  id: string; title: string; need: string; path: string; proof: string; caution?: string;
  ids: string[]; overdue_ids: string[]; against_ids: string[]; app_need_ids: string[]; app_like_ids: string[];
  share: number; equal_share: number; sources: string[]; threads: number; top_place: number; pain: number; link: 'linked' | 'hint' | 'none'; stands: Stands; decision: string;
  /** How solid it is: share if the posts were redrawn, second AI agreeing with the first, and the link without each source. */
  range: [number, number]; ai_agree: [number, number] | null; link_without: Record<string, 'linked' | 'hint' | 'none'>; say_delay: string[]; groups: Record<string, number>; by_ower: number;
  /** [posts naming it, all posts of that kind]. The brief warns that complaints are over-represented. */
  in_complaints: [number, number]; in_others: [number, number];
}
/** engine/14_opportunities.py: each area measured four ways, never blended into one score. */
export interface Compare {
  posts: number; overdue: number; bars: Record<string, number>; areas: Area[]; lenses: { name: string; top: string[] }[]; first_share: Record<string, number>;
  problem: { statement: string; asked_ids: string[]; unknown: string; guess: string; change_mind: string; areas: string[]; runner_up: string; decided_by: string; overdue_ids: string[]; ids: string[] };
  trace: { id: string; rejected: string; rejected_why: string; blockers: string[]; quote: string; model: string; need: string; level: Level; overdue: boolean; area_title: string; stands: Stands };
  funnel: { first_ai: number; both: number; dropped_ids: string[] };
}
export interface Theme { name: string; found_by: string; decision: string; why: string; decided_by: string; ids: string[] }

export interface ValidationResult {
  left: string; right: string; field: string; n: number; agreement: number; kappa: number | null; pass: boolean; measure?: string;
}

export interface SurveyCount { label: string; n: number; in_time: number; late: number }
/** engine/16_survey.py: totals from our own survey. The answers themselves are never published. */
export interface Survey extends Record<'track' | 'group' | 'part' | 'share' | 'time' | 'slow' | 'checked' | 'asked' | 'marked', SurveyCount[]> { answered: number; shared: number; in_time: number; late: number; unclear: number; still_open: number; clash: number;
  questions: { key: string; question: string; of: number; many: boolean; options: SurveyCount[]; none: string[] }[] }
export interface Meta {
  generated_at: string; fake: boolean; status: 'tagged' | 'collected_only';
  tagging: { file: string; models: string[]; prompt_versions: string[]; current_prompt_version: string; codebook_version: string;
    tagged: number; relevant: number; app_other_topic: number; not_relevant: number; to_tag: number };
  collection: { sources: Source[]; collected: number; after_cleaning: number; sent_to_ai: number; dates: [string, string];
    left_out: { not_india: number; too_short: number; dropped: number } };
  checks: { screened: { read: number; maybe: number; found: number }; recall: { checked: number; relevant: number; dropped_total: number }; quotes: { found: number; not_found: number }; low_confidence: number };
  opportunities: { scores: ScoreRow[]; blockers: BlockerRow[]; platforms_counted: string[]; min_posts_per_platform: number; formula: string; checks: { check: string; top: string[] }[] };
  codebook: { version: string; fields: FieldDef[] };
  brief: BriefAnswer[];
  themes: Theme[];
  close_calls: { disagreed?: number; reread?: number; posts: { id: string; side: 'owes' | 'owed' | 'other'; why: string; quote: string }[] };
  survey: Survey | null;
  interviews: Record<string, string>[];
  quote_check: { shown: number; found: number; sample: number; human_done: number; human_right: number; label_right?: number; label_unsure?: number } | null;
  recheck: { read: number; both: number; late_before: number; late_after: number; overdue_in_unsettled: number; over_7: number } | null;
  compare: Compare | null;
  /** engine/15_check_unsettled.py: a person's own reading, made without seeing the AI's answers. */
  human_check?: { ids: string[]; main_done: number; main: number; late_ai: number; late_seen: number; late_agreed: number; answered: number; off_topic_seen: number; off_topic_caught: number;
    questions: Record<'shared' | 'state' | 'over_7', { same: number; answered: number; unsure: number }> } | null;
  app_use: Record<'need' | 'benefit', Record<string, string[]>>;
  late: { ids: string[]; over_7_ids: string[]; over_7_quotes: Record<string, string>; overdue_ids: string[]; app_ids: string[]; unclear_ids: string[]; loan_ids: string[]; fast_ids: string[]; written_by_ower: number; no_speed: number };
  hypotheses: Hypothesis[];
  validation: null | { rater: 'human' | 'second_ai'; rater_name: string; posts: number; targets: { agreement: number; kappa: number }; results: ValidationResult[]; disagreements: number };
  evidence_log: Record<string, string>[];
  /** evidence/AI_EVIDENCE_LOG.md. steps: step, tool, in, out, how it was checked, what changed. */
  ai_log: { steps: string[][]; disagreed: string[][]; person: string[][]; not_done: string[] };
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

/** How solid a claim is. observed: the writer says it. associated: the problem is there, the link to unsettled money isn't stated. */
export type Level = 'observed' | 'associated' | 'inferred' | 'against';
export interface Cause {
  id: string; bucket: string; title: string; claim: string; wrong_if: string; ask: string; fits: 'yes' | 'limited'; fits_note: string; caution?: string;
  decision: string; decided_by: string; level: Level; proven: boolean; threads: number; sources: string[];
  observed: Evidence[]; associated: Evidence[]; against: Evidence[];
}
/** engine/11_causes.py: each possible cause, with the evidence two AIs both found for and against it. */
export interface Causes { posts: number; bar: { posts: number; sources: number }; agreement: Record<string, number>; causes: Cause[] }
export interface Claim { cause: string; level: Level; quote: string }
export interface Data { meta: Meta; posts: Post[]; detective: Detective | null; causes: Causes | null }

export async function loadData(): Promise<Data> {
  const get = (f: string) => fetch(`${import.meta.env.BASE_URL}data/${f}`, { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    return r.json();
  });
  const [meta, posts, detective, causes] = await Promise.all([get('meta.json'), get('posts.json'), get('detective.json').catch(() => null), get('causes.json').catch(() => null)]);
  return { meta, posts, detective, causes };
}

export const asList = (v: TagValue | undefined): string[] => (v == null ? [] : Array.isArray(v) ? v : [v]);

// Values that mean "the post did not say". They are counted but shown apart, never as a finding.
export const SILENT = new Set(['unknown', 'unclear', 'na', 'not_applicable', 'none', 'none_mentioned', 'not_specific', 'not_mentioned']);

export class Index {
  fields: Map<string, FieldDef>;
  byId: Map<string, Post>;
  relevant: Post[];
  claims = new Map<string, Claim[]>();
  constructor(public meta: Meta, public posts: Post[], public detective: Detective | null = null, public causes: Causes | null = null) {
    this.fields = new Map(meta.codebook.fields.map((f) => [f.name, f]));
    this.byId = new Map(posts.map((p) => [p.id, p]));
    this.relevant = posts.filter((p) => p.tags.relevance === 'settling_or_sharing');
    for (const c of causes?.causes ?? []) for (const level of ['observed', 'associated', 'against'] as const) for (const e of c[level])
      this.claims.set(e.id, [...(this.claims.get(e.id) ?? []), { cause: c.title, level, quote: e.quote }]);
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
