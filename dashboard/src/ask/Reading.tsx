import { ArrowRight } from 'lucide-react';
import { fmt, useIndex, useSelect, type Index, type Post } from '../data';
import { platformName } from '../components/PostCard';
import { build, find, match, readable, type Answer, type Req } from './answers';
import type { Reply } from './server';

// How an answer looks, and how a typed question gets one.

/** Set when a server can pass typed questions to Gemini. Without it, every answer is a ready one. */
export const ASK_URL = (import.meta.env.VITE_ASK_URL as string | undefined) || (import.meta.env.DEV ? '/api/ask' : '');

const isShort = (q: string) => q.trim().split(/\s+/).length < 3;

/** A typed question goes to Gemini when a server is set up, and otherwise finds the closest ready answer. A word or two needs no AI. */
export async function answerFor(question: string, ix: Index): Promise<Partial<Turn>> {
  const ready = (note?: string): Partial<Turn> => {
    const req = match(question, ix.meta);
    return { req: req.kind === 'none' && find(ix.posts, question).list.length ? { kind: 'posts' } : req, note };
  };
  // A clear request for the top problems, a graph or a full comparison needs no AI either.
  const plain = match(question, ix.meta);
  const clear = ['top', 'graph', 'sides', 'influence', 'measure', 'differs'].includes(plain.kind) || plain.areas?.[0] === 'all';
  if (clear || isShort(question) || !ASK_URL) return ready();
  try {
    const r = await fetch(ASK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question }), signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(String(r.status));
    const reply = (await r.json()) as Reply;
    return { req: reply.req, answer: reply.answer, posts: reply.posts };
  } catch {
    return ready('Gemini isn’t available right now, so this is the closest ready answer.');
  }
}

/** The real posts for an answer: the ones it counts, or every post that uses the words when we haven't counted the topic. */
function behind(a: Answer, turn: Turn, ix: Index): { posts: Post[]; label: string; loose: boolean } {
  const loose = turn.req!.kind === 'posts';
  const hits = find(ix.posts, turn.question);
  const made = ['top', 'compare', 'graph', 'sides'].includes(turn.req!.kind);
  if (loose || (!made && !turn.ready && isShort(turn.question) && hits.list.length > 4)) {
    const first = ix.postsFor(turn.posts ?? []); // the ones Gemini used
    const posts = [...first, ...hits.list.filter((p) => !first.includes(p))];
    return { posts, loose, label: hits.all && isShort(turn.question) ? `that mention “${turn.question.trim()}”` : 'closest to your words' };
  }
  const place = new Map(hits.list.map((p, i) => [p.id, 1 - i / hits.list.length]));
  const score = (p: Post) => (place.get(p.id) ?? 0) + readable(p);
  const ids = a.ids ?? (a.cards && [...new Set(a.cards.flatMap((c) => c.ids))]) ?? [...new Set(a.chart?.rows.flatMap((r) => r.ids ?? []) ?? [])];
  return { posts: ix.postsFor(ids).sort((x, y) => score(y) - score(x)), loose, label: 'behind this answer' };
}

/** Open the page an answer points to, bring that part into view, and light it up for a moment. */
function showOnPage(route: string, at: string) {
  const moved = location.hash !== `#/${route}`;
  location.hash = `#/${route}`;
  const began = performance.now();
  const look = () => {
    const el = document.querySelector<HTMLElement>(`#main ${at}`);
    if (!el || performance.now() - began < (moved ? 200 : 0)) { if (performance.now() - began < 4000) requestAnimationFrame(look); return; }
    if (el instanceof HTMLDetailsElement) el.open = true;
    el.scrollIntoView({ block: 'start', behavior: 'auto' });
    el.classList.add('lit');
    setTimeout(() => el.classList.remove('lit'), 2600);
  };
  requestAnimationFrame(look);
}

export interface Turn { id: number; question: string; busy: boolean; req?: Req; ready?: boolean; answer?: string | null; posts?: string[]; note?: string }

function Chart({ chart }: { chart: NonNullable<Answer['chart']> }) {
  const select = useSelect();
  const most = Math.max(1, ...chart.rows.map((r) => r.n));
  return (
    <figure className="mt-4">
      <figcaption className="text-[14px] text-muted">{chart.title}</figcaption>
      <ul className="mt-2 space-y-1">
        {chart.rows.map((r) => {
          const inside = (
            <>
              <span className="flex items-baseline justify-between gap-3 text-[15px]"><span>{r.label}</span><span className="shrink-0"><b>{r.show ?? r.n}</b>{r.red ? <span className="text-ink-2">, {r.red} overdue</span> : null}</span></span>
              <span className="mt-1 block h-2.5 rounded-full bg-surface" aria-hidden>
                <span className={`flex h-2.5 overflow-hidden rounded-full ${chart.red ? 'bg-line-strong' : 'bg-brand'}`} style={{ width: `${(100 * r.n) / most}%` }}>{r.red ? <span className="block h-2.5 bg-owe" style={{ width: `${(100 * r.red) / r.n}%` }} /> : null}</span>
              </span>
            </>
          );
          return <li key={r.label}>{r.ids?.length
            ? <button type="button" className="block min-h-11 w-full rounded-md px-1 py-1.5 text-left transition-colors hover:bg-surface" onClick={() => select({ title: r.label, note: chart.title, ids: r.ids! })}>{inside}</button>
            : <div className="px-1 py-1.5">{inside}</div>}</li>;
        })}
      </ul>
      {chart.red && <p className="mt-1 text-[14px] text-muted">{chart.red}</p>}
    </figure>
  );
}

function Table({ table }: { table: NonNullable<Answer['table']> }) {
  return (
    <div className="mt-4 overflow-x-auto" tabIndex={0} role="group" aria-label="Comparison table">
      <table className="w-full text-left text-[15px] leading-snug">
        <thead><tr className="border-b border-line-strong align-bottom text-[14px] text-muted">{table.head.map((h, i) => <th key={i} className="py-2 pr-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{table.rows.map((r) => <tr key={r[0]} className="border-b border-line align-top last:border-0">{r.map((c, i) => (i === 0 ? <th key={i} scope="row" className="py-2 pr-3 font-bold">{c}</th> : <td key={i} className="py-2 pr-3 text-ink-2">{c}</td>))}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function Reading({ turn, onAsk, onGo }: { turn: Turn; onAsk: (label: string, req: Req) => void; onGo?: () => void }) {
  const ix = useIndex();
  const select = useSelect();
  if (turn.busy) return <p className="mt-3 text-[16px] text-muted">Looking through the reviews</p>;
  const a = build(ix.meta, ix.detective, turn.req!, ix.posts);
  const { posts, label, loose } = behind(a, turn, ix);
  const title = `Posts ${label}`;
  return (
    <div className="enter mt-3">
      <h3 className="display text-[19px]">{a.title}</h3>
      <div className="mt-2 space-y-2 text-[16px] leading-normal">{(turn.answer ? [turn.answer] : a.text).map((t) => <p key={t}>{t}</p>)}</div>
      {a.chart && <Chart chart={a.chart} />}
      {a.cards && (
        <ol className="mt-4 space-y-3">{a.cards.map((c, i) => (
          <li key={c.title}><button type="button" className="card card--link w-full p-4 text-left" onClick={() => select({ title: c.title, ids: c.ids })}>
            <span className="block text-[17px] font-bold">{i + 1}. {c.title}</span><span className="mt-0.5 block text-[14px] text-muted">{c.count}</span>
            <span className="mt-2 block text-[15px]">{c.need}</span>{c.quote && <span className="mt-2 block text-[15px] text-ink-2">“{c.quote}”</span>}
          </button></li>))}</ol>
      )}
      {a.table && <Table table={a.table} />}
      {posts.length > 0 && (
        <div className="mt-5">
          {loose && <ul className="mb-3 space-y-2">{posts.slice(0, 3).map((p) => (
            <li key={p.id}><button type="button" className="card card--link w-full p-4" onClick={() => select({ title, ids: [p.id] })}><span className="block text-[14px] text-muted">{platformName(p.platform)}</span><span className="mt-1 line-clamp-4 text-[15px]">“{p.english || p.text}”</span></button></li>))}</ul>}
          {(!loose || posts.length > 3) && <button type="button" className="link text-left text-[16px] font-bold" onClick={() => select({ title, ids: posts.map((p) => p.id) })}>Read the {posts.length === 1 ? 'post' : `${fmt(posts.length)} posts`} {label}</button>}
        </div>
      )}
      {a.unknown && <p className="mt-4 rounded-lg bg-surface p-3 text-[15px]"><b>Keep in mind:</b> {a.unknown}</p>}
      {a.link && <button type="button" className="btn btn--primary btn--small mt-4" onClick={() => { onGo?.(); showOnPage(a.link!.route, a.link!.at); }}>{a.link.label} <ArrowRight size={16} aria-hidden /></button>}
      <p className="mt-3 text-[14px] text-muted">{turn.note ?? (turn.answer ? 'Gemini wrote the explanation. The numbers in charts and tables come from our saved analysis.' : 'A ready answer from our saved analysis.')}</p>
      <div className="mt-3 flex flex-wrap gap-2">{a.next.map((n) => <button key={n.label} type="button" className="min-h-9 rounded-md border border-brand-deep px-3 py-1.5 text-left text-[15px] font-bold leading-snug text-accent transition-colors hover:bg-mint" onClick={() => onAsk(n.label, n.req)}>{n.label}</button>)}</div>
    </div>
  );
}
