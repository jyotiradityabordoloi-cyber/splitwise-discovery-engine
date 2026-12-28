import { useEffect, useRef, useState } from 'react';
import { ArrowRight, MessageCircleQuestion, Send, X } from 'lucide-react';
import { useIndex } from '../data';
import { STARTERS, type Req } from './answers';
import { answerFor, ASK_URL, Reading, type Turn } from './Reading';

// The question box, on every page. Its buttons show a ready answer at once.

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
  useEffect(() => { last.current?.scrollIntoView({ block: 'start' }); }, [turns.length, open, busy]); // again when the answer arrives, because it is taller than the wait
  if (ix.meta.status !== 'tagged' || !ix.meta.compare) return null;

  const show = (question: string, req: Req) => setTurns((t) => [...t, { id: t.length, question, busy: false, req, ready: true }]);
  const send = async () => {
    const question = text.trim();
    if (!question || busy) return;
    const id = turns.length;
    setText('');
    setTurns((t) => [...t, { id, question, busy: true }]);
    const done = await answerFor(question, ix);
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
            <h2 id="ask-title" className="display text-[20px]">Ask a question</h2>
            <button type="button" className="btn btn--bar btn--small w-11 px-0" aria-label="Close" onClick={close}><X size={18} /></button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5">
            {turns.length === 0 && (
              <>
                <p className="text-[17px]">Ask in your own words, or start with one of these. You can find a problem, compare a few, or ask for a graph. Every answer comes from the posts on this site.</p>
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
              <input ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={300} aria-label="Your question" placeholder="Type a word or a question" autoComplete="off"
                className="h-11 min-w-0 flex-1 rounded-md border border-line-strong bg-bg px-4 text-[16px]" />
              <button type="submit" className="btn btn--primary w-11 px-0" aria-label="Send" disabled={busy || !text.trim()}><Send size={18} /></button>
            </div>
            {ASK_URL && <p className="mt-2 text-[14px] text-muted">Typed questions may go to Google’s Gemini. Please don’t include personal details.</p>}
          </form>
        </section>
      )}
    </>
  );
}
