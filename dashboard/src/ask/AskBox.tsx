import { useEffect, useRef, useState } from 'react';
import { ArrowRight, MessageCircleQuestion, Send, X } from 'lucide-react';
import { useIndex, useSelect } from '../data';
import { platformName } from '../components/PostCard';
import { build, match, search, STARTERS, type Answer, type Req } from './answers';
import type { Reply } from './server';

// The question box. Buttons show a ready answer at once. A typed question goes to Gemini when a server is set up, and otherwise finds the closest ready answer.

const URL = (import.meta.env.VITE_ASK_URL as string | undefined) || (import.meta.env.DEV ? '/api/ask' : '');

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

interface Turn { id: number; question: string; busy: boolean; req?: Req; answer?: string | null; posts?: string[]; note?: string }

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

function Reading({ turn, onAsk, onGo }: { turn: Turn; onAsk: (label: string, req: Req) => void; onGo: () => void }) {
  const ix = useIndex();
  const select = useSelect();
  if (turn.busy) return <p className="mt-3 text-[16px] text-muted">Looking through the analysis</p>;
  const a = build(ix.meta, ix.detective, turn.req!);
  const posts = ix.postsFor(turn.posts ?? []);
  return (
    <div className="enter mt-3">
      <h3 className="display text-[19px]">{a.title}</h3>
      <div className="mt-2 space-y-2 text-[16px] leading-normal">{(turn.answer ? [turn.answer] : a.text).map((t) => <p key={t}>{t}</p>)}</div>
      {a.chart && <Chart chart={a.chart} />}
      {a.table && <Table table={a.table} />}
      {posts.length > 0 && <ul className="mt-4 space-y-2">{posts.map((p) => (
        <li key={p.id}><button type="button" className="card card--link w-full p-4" onClick={() => select({ title: 'A post behind this answer', ids: [p.id] })}><span className="block text-[14px] text-muted">{platformName(p.platform)}</span><span className="mt-1 line-clamp-4 text-[15px]">“{p.english || p.text}”</span></button></li>))}</ul>}
      {a.unknown && <p className="mt-4 rounded-lg bg-surface p-3 text-[15px]"><b>Keep in mind:</b> {a.unknown}</p>}
      {a.link && <button type="button" className="btn btn--primary btn--small mt-4" onClick={() => { onGo(); showOnPage(a.link!.route, a.link!.at); }}>{a.link.label} <ArrowRight size={16} aria-hidden /></button>}
      <p className="mt-3 text-[14px] text-muted">{turn.note ?? (turn.answer ? 'Gemini wrote the explanation. The numbers in charts and tables come from our saved analysis.' : 'A ready answer from our saved analysis.')}</p>
      <div className="mt-3 flex flex-wrap gap-2">{a.next.map((n) => <button key={n.label} type="button" className="min-h-9 rounded-md border border-brand-deep px-3 py-1.5 text-left text-[15px] font-bold leading-snug text-accent transition-colors hover:bg-mint" onClick={() => onAsk(n.label, n.req)}>{n.label}</button>)}</div>
    </div>
  );
}

export function AskBox({ view }: { view: string }) {
  const ix = useIndex();
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const last = useRef<HTMLLIElement>(null);
  const busy = turns.some((t) => t.busy);

  const close = () => { setOpen(false); requestAnimationFrame(() => opener.current?.focus({ preventScroll: true })); };
  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { last.current?.scrollIntoView({ block: 'start' }); }, [turns.length]);
  if (ix.meta.status !== 'tagged' || !ix.meta.compare) return null;

  const show = (question: string, req: Req) => setTurns((t) => [...t, { id: t.length, question, busy: false, req }]);
  const send = async () => {
    const question = text.trim();
    if (!question || busy) return;
    const id = turns.length;
    setText('');
    setTurns((t) => [...t, { id, question, busy: true }]);
    let done: Partial<Turn>;
    try {
      if (!URL) throw new Error('no server');
      const r = await fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question }), signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(String(r.status));
      const reply = (await r.json()) as Reply;
      done = { req: reply.req, answer: reply.answer, posts: reply.posts };
    } catch {
      const req = match(question, ix.meta);
      const near = req.kind === 'none' ? search(ix.posts, question, 3) : [];
      done = { req: near.length ? { kind: 'posts' } : req, posts: near.map((p) => p.id), note: URL ? 'Gemini isn’t available right now, so this is the closest ready answer.' : 'This is the closest ready answer from our saved analysis.' };
    }
    setTurns((t) => t.map((x) => (x.id === id ? { ...x, ...done, busy: false } : x)));
  };

  return (
    <>
      <button ref={opener} type="button" data-guide="ask" aria-expanded={open} onClick={() => setOpen(true)}
        className={`btn btn--orange fixed right-4 z-20 h-14 w-14 rounded-full px-0 sm:h-12 sm:w-auto sm:px-5 sm:right-6 ${view === 'tour' ? 'bottom-24' : 'bottom-5'} ${open ? 'invisible' : ''}`}>
        <MessageCircleQuestion size={24} aria-hidden /> <span className="sr-only sm:not-sr-only">Ask a question</span>
      </button>
      {open && (
        <section role="dialog" aria-labelledby="ask-title" onKeyDown={(e) => { if (e.key === 'Escape') close(); }}
          className="panel fixed inset-0 z-30 flex flex-col bg-bg shadow-2xl sm:left-auto sm:w-[520px]">
          <div className="flex items-center justify-between gap-4 bg-brand px-5 py-3">
            <h2 id="ask-title" className="display text-[20px]">Ask about the analysis</h2>
            <button type="button" className="btn btn--bar btn--small w-11 px-0" aria-label="Close" onClick={close}><X size={18} /></button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5">
            {turns.length === 0 && (
              <>
                <p className="text-[17px]">Ask in your own words, or start with one of these. You’ll get a chart or a comparison, and a link to that part of the site.</p>
                <ul className="rows mt-4">{STARTERS.map((s) => <li key={s.label}><button type="button" className="row flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left text-[16px] font-bold" onClick={() => show(s.label, s.req)}>{s.label} <ArrowRight size={18} className="shrink-0" aria-hidden /></button></li>)}</ul>
              </>
            )}
            <ol aria-live="polite" className="space-y-9">
              {turns.map((t, i) => (
                <li key={t.id} ref={i === turns.length - 1 ? last : undefined} className="scroll-mt-2">
                  <p className="ml-auto w-fit max-w-[85%] rounded-lg bg-mint px-4 py-2 text-[16px] [overflow-wrap:anywhere]"><span className="sr-only">You asked: </span>{t.question}</p>
                  <Reading turn={t} onAsk={show} onGo={() => setOpen(false)} />
                </li>
              ))}
            </ol>
          </div>
          <form className="border-t border-line px-5 py-3" onSubmit={(e) => { e.preventDefault(); void send(); }}>
            <div className="flex gap-2">
              <input ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={300} aria-label="Your question" placeholder="Which problem is bigger?" autoComplete="off"
                className="h-11 min-w-0 flex-1 rounded-md border border-line-strong bg-bg px-4 text-[16px]" />
              <button type="submit" className="btn btn--primary w-11 px-0" aria-label="Send" disabled={busy || !text.trim()}><Send size={18} /></button>
            </div>
            {URL && <p className="mt-2 text-[14px] text-muted">Typed questions go to Google’s Gemini. Please don’t include personal details.</p>}
          </form>
        </section>
      )}
    </>
  );
}
