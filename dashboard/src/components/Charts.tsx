// Light HTML charts: every bar and segment is a button that opens the posts behind it.
import { asList, pct, SILENT, useIndex, useSelect, type Post } from '../data';
import { Small } from './Bits';

interface Item { value: string; label: string; definition: string; ids: string[]; count: number }

export function Bars({ items, total, field, base, max = 12 }: { items: Item[]; total: number; field: string; base: string; max?: number }) {
  const select = useSelect();
  const ix = useIndex();
  const top = Math.max(1, ...items.map((i) => i.count));
  if (!items.length) return <p className="text-muted">No post in this set says anything about this.</p>;
  return (
    <div>
      <ul className="space-y-1">
        {items.slice(0, max).map((it) => (
          <li key={it.value}>
            <button
              type="button"
              className="bar-btn group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 rounded-md px-2 py-2 text-left hover:bg-surface/70"
              title={it.definition}
              aria-label={`${it.label}: ${it.count} posts. Show them.`}
              onClick={() => select({ title: it.label, note: `${ix.fieldLabel(field)} · ${it.count} of ${total} ${base}`, ids: it.ids, field, value: it.value })}
            >
              <span className="min-w-0">
                <span className="block truncate text-[15px] text-ink">{it.label}</span>
                <span className="mt-1.5 block h-2 w-full rounded-sm bg-surface">
                  <span className="bar-fill block h-2 rounded-sm bg-bar-1" style={{ width: `${(100 * it.count) / top}%` }} />
                </span>
              </span>
              <span className="num w-[92px] text-right text-[14px] text-ink-2">
                {it.count} <span className="text-muted">· {pct(it.count, total)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[13px] text-muted">Share of {total} {base}. A post can carry several values. Select a bar to read its posts.</p>
    </div>
  );
}

/** Rows split by the values of a column field, as 100% bars over the posts that state both. */
export function Cross({ posts, row, col }: { posts: Post[]; row: string; col: string }) {
  const ix = useIndex();
  const select = useSelect();
  const both = posts.filter((p) => asList(p.tags[row]).some((v) => !SILENT.has(v)) && asList(p.tags[col]).some((v) => !SILENT.has(v)));
  // Ordered fields (speed, size, amount, bucket) keep their natural order and colours; the rest sort by count.
  const inOrder = (field: string, items: ReturnType<typeof ix.count>) => {
    if (!ORDERED.has(field)) return items;
    const order = ix.field(field)?.values.map((v) => v.value) ?? [];
    return [...items].sort((a, b) => order.indexOf(a.value) - order.indexOf(b.value));
  };
  const rows = inOrder(row, ix.count(both, row));
  const cols = inOrder(col, ix.count(both, col).slice(0, 6));
  const shades = ['bg-accent', 'bg-bar-1', 'bg-bar-2', 'bg-bar-3', 'bg-bar-4', 'bg-surface'];
  if (!both.length) return <p className="text-muted">No post states both {ix.fieldLabel(row).toLowerCase()} and {ix.fieldLabel(col).toLowerCase()} yet.</p>;
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-x-5 gap-y-2">
        {cols.map((c, i) => (
          <span key={c.value} className="inline-flex items-center gap-2 text-[13px] text-ink-2">
            <span className={`h-2.5 w-2.5 rounded-sm ${shades[i]}`} aria-hidden /> {c.label}
          </span>
        ))}
      </div>
      <ul className="space-y-3">
        {rows.slice(0, 9).map((r) => {
          const rp = both.filter((p) => asList(p.tags[row]).includes(r.value));
          return (
            <li key={r.value} className="grid grid-cols-1 gap-1.5 sm:grid-cols-[180px_minmax(0,1fr)_56px] sm:items-center sm:gap-4">
              <span className="text-[15px]">{r.label}<Small n={rp.length} /></span>
              <span className="flex h-6 w-full overflow-hidden rounded-sm bg-surface">
                {cols.map((c, i) => {
                  const ids = rp.filter((p) => asList(p.tags[col]).includes(c.value)).map((p) => p.id);
                  if (!ids.length) return null;
                  return (
                    <button
                      key={c.value}
                      type="button"
                      className={`${shades[i]} h-full border-r border-card/70 transition-opacity hover:opacity-80`}
                      style={{ width: `${(100 * ids.length) / rp.length}%` }}
                      title={`${r.label} · ${c.label}: ${ids.length} of ${rp.length}`}
                      aria-label={`${r.label}, ${c.label}: ${ids.length} of ${rp.length} posts. Show them.`}
                      onClick={() => select({ title: `${r.label} · ${c.label}`, note: `${ids.length} of ${rp.length} posts`, ids })}
                    />
                  );
                })}
              </span>
              <span className="num text-right text-[13px] text-muted">n={rp.length}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[13px] text-muted">Only the {both.length} posts that state both are counted. Select a segment to read its posts.</p>
    </div>
  );
}

const ORDERED = new Set(['settle_speed', 'group_size', 'amount', 'metric_bucket', 'pain_level']);

const FAST = (p: Post) => p.tags.settle_speed === 'fast_within_week' || p.tags.metric_bucket === 'settled_fast';
const SLOW = (p: Post) => p.tags.settle_speed === 'slow_over_week' || p.tags.settle_speed === 'never_or_still_open';

/** Fast settlers against slow ones, value by value. */
export function Compare({ posts, field }: { posts: Post[]; field: string }) {
  const ix = useIndex();
  const select = useSelect();
  const fast = posts.filter(FAST);
  const slow = posts.filter(SLOW);
  const values = ix.count([...fast, ...slow], field).slice(0, 8);
  if (!values.length) return <p className="text-muted">No post states a settle speed and {ix.fieldLabel(field).toLowerCase()} yet.</p>;
  const side = (set: Post[], v: string) => set.filter((p) => asList(p.tags[field]).includes(v));
  return (
    <div>
      <div className="mb-3 grid grid-cols-3 gap-x-3 text-[13px] font-medium text-muted sm:grid-cols-[minmax(0,1fr)_72px_72px_88px] sm:gap-x-4">
        <span className="hidden sm:block">{ix.fieldLabel(field)}</span>
        <span className="sm:text-right">Fast <span className="num">n={fast.length}</span></span>
        <span className="sm:text-right">Slow <span className="num">n={slow.length}</span></span>
        <span className="text-right">Gap</span>
      </div>
      <ul className="divide-y divide-line border-y border-line">
        {values.map((v) => {
          const f = side(fast, v.value), s = side(slow, v.value);
          const cell = (set: Post[], of: Post[], who: string) => (
            <button type="button" className="num text-left text-[14px] hover:text-accent sm:text-right"
              onClick={() => select({ title: `${v.label}: ${who} settlers`, note: `${set.length} of ${of.length} posts`, ids: set.map((p) => p.id) })}
              aria-label={`${v.label}, ${who} settlers: ${set.length} of ${of.length}. Show them.`}>
              {pct(set.length, of.length)}
            </button>
          );
          const gap = fast.length && slow.length ? Math.round((100 * s.length) / slow.length - (100 * f.length) / fast.length) : 0;
          const big = Math.abs(gap) >= 10 && fast.length >= 10 && slow.length >= 10;
          return (
            <li key={v.value} className="grid grid-cols-3 items-center gap-x-3 gap-y-1 py-2.5 sm:grid-cols-[minmax(0,1fr)_72px_72px_88px] sm:gap-x-4">
              <span className="col-span-3 text-[15px] sm:col-span-1" title={v.definition}>{v.label}</span>
              {cell(f, fast, 'fast')}
              {cell(s, slow, 'slow')}
              <span className={`num text-right text-[14px] ${big ? 'font-medium text-accent' : 'text-muted'}`}>
                {gap > 0 ? '+' : gap < 0 ? '−' : ''}{Math.abs(gap)} pts
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[13px] text-muted">
        Gap = slow share minus fast share. Gaps of 10 points or more, with 10+ posts on each side, are marked. People who settle fast rarely post,
        so the fast side is thin by design: read a gap as a lead for interviews.
        <Small n={fast.length} />
      </p>
    </div>
  );
}
