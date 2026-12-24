import { fmt, useSelect, type Level, type Strength } from '../data';

const STRENGTH: Record<Strength, [string, string]> = {
  good: ['Good evidence', 'bg-good text-white'], some: ['Some evidence', 'bg-surface text-ink'], weak: ['Weak evidence', 'bg-bad text-white'],
};
export function StrengthTag({ level }: { level: Strength }) {
  const [text, look] = STRENGTH[level];
  return <span className={`inline-flex h-7 shrink-0 items-center rounded-full px-3 text-[14px] font-bold ${look}`}>{text}</span>;
}

export const LEVELS: Record<Level, { name: string; means: string; look: string }> = {
  observed: { name: 'Observed', means: 'The writer says this kept money from being settled.', look: 'bg-good text-white' },
  associated: { name: 'Associated', means: 'The problem is there, but the post doesn\u2019t clearly say it kept money from being settled.', look: 'bg-star2 text-ink' },
  inferred: { name: 'Inferred', means: 'Our idea. People may mention the problem, but no post says it kept money from being settled.', look: 'border border-dashed border-line-strong text-ink-2' },
  against: { name: 'Against', means: 'The post suggests this didn\u2019t hold up paying.', look: 'bg-bad text-white' },
};
export function LevelTag({ level }: { level: Level }) {
  return <span title={LEVELS[level].means} className={`inline-flex h-7 shrink-0 items-center rounded-full px-3 text-[14px] font-bold ${LEVELS[level].look}`}>{LEVELS[level].name}</span>;
}

/** One counted bar. Selecting it opens the posts it counts. */
export function Fact({ label, ids, of, note, fill = 'bg-accent' }: { label: string; ids: string[]; of: number; note: string; fill?: string }) {
  const select = useSelect();
  return (
    <button type="button" onClick={() => select({ title: label, note, ids })} className="block min-h-11 w-full rounded-md p-2 text-left transition-colors hover:bg-surface">
      <span className="flex items-baseline justify-between gap-4 text-[16px]">
        <span>{label}</span>
        <span className="shrink-0 text-[15px] text-ink-2">{fmt(ids.length)} {ids.length === 1 ? 'post' : 'posts'}</span>
      </span>
      <span className="mt-1.5 block h-2.5 rounded-full bg-surface" aria-hidden>
        <span className={`block h-2.5 rounded-full ${fill}`} style={{ width: `${(100 * ids.length) / Math.max(1, of)}%` }} />
      </span>
    </button>
  );
}
