import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { fmt, useIndex, type Meta } from '../data';

// The first-visit guide: a small box that points at real parts of the site, one after another, like the start of a game.
// It starts by itself on the home page once, and the home page button starts it again.

const SEEN = 'guide-seen';
const seen = () => { try { return localStorage.getItem(SEEN) === '1'; } catch { return false; } };
const markSeen = () => { try { localStorage.setItem(SEEN, '1'); } catch { /* private window: the guide shows again next time */ } };
export const startGuide = () => window.dispatchEvent(new Event('start-guide'));

interface Stop { route: string; at?: string; asks?: string; title: string; text: (m: Meta) => string; next?: string; touch?: boolean; pinned?: boolean }
const STOPS: Stop[] = [
  { route: 'home', title: 'Welcome! Let us show you around', next: 'Start',
    text: () => 'Splitwise wants more shared expenses fully settled within 7 days. We built an AI engine to find out what gets in the way. This takes about a minute.' },
  { route: 'home', at: 'numbers', asks: 'How data is gathered', title: 'What we read',
    text: (m) => `We collected ${fmt(m.collection.collected)} public posts. AI read the ${fmt(m.tagging.tagged)} most useful ones. ${fmt(m.tagging.relevant)} are about paying back, and ${m.late.ids.length} describe money that isn’t settled.` },
  { route: 'tour/3', at: 'judge', asks: 'How data is analysed', title: 'How the AI decides', touch: true,
    text: () => 'Two AIs must agree before a post counts. Try it: pick an answer, then see what they said.' },
  { route: 'method', at: 'trail', asks: 'How themes and insights are made', title: 'From one post to an insight',
    text: () => 'Follow one real review here. Similar posts are grouped into a problem, and then we compare it with the 7-day goal.' },
  { route: 'questions', at: 'questions', asks: 'Nine questions to answer', title: 'The nine questions',
    text: (m) => `Each question gets a short answer, and a label for how strong the evidence is. ${m.brief.filter((q) => q.strength === 'weak').length} of the ${m.brief.length} are weak, and we say so.` },
  { route: 'opportunities', at: 'problems', asks: 'Compare the opportunity areas', title: 'The problems, side by side',
    text: (m) => `We found ${m.compare!.areas.length} problems. See how common each one is, and whether it comes with overdue money. Later, you can open any of them to read the posts.` },
  { route: 'opportunities', at: 'answer', asks: 'Discover the user problem', title: 'Our answer',
    text: (m) => `This is the problem that matters most. ${m.compare!.problem.overdue_ids.length} of the ${m.compare!.overdue} posts about overdue money are about it.` },
  { route: 'opportunities', at: 'bias', asks: 'Account for complaints and quiet users', title: 'Who we might be hearing too much',
    text: () => 'Unhappy people post more. So we check whether each problem also comes up in posts that aren’t complaints.' },
  { route: 'method', at: 'quality', asks: 'How quality was checked', title: 'Can you trust it?',
    text: () => 'Every check is listed here, including the ones we didn’t pass and the ones not done yet.' },
  { route: 'home', at: 'ask', pinned: true, title: 'Short on time? Just ask',
    text: () => 'Type a question on any page. You’ll get a chart or a comparison, and a link to that part of the site.' },
  { route: 'home', at: 'replay', title: 'That’s it. Now explore', next: 'Finish',
    text: () => 'Select any number to read the real posts behind it. To see this guide again, use this button.' },
];

interface Box { top: number; left: number; width: number; height: number }
const PAD = 8;

export function Guide({ view }: { view: string }) {
  const { meta } = useIndex();
  const ready = meta.status === 'tagged' && !!meta.compare;
  const [n, setN] = useState<number | null>(() => (ready && view === 'home' && !seen() ? 0 : null));
  const [hole, setHole] = useState<Box | null>(null);
  const [size, setSize] = useState({ w: 380, h: 220 });
  const box = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const stop = n == null ? null : STOPS[n];

  const close = useCallback(() => { markSeen(); setN(null); setHole(null); back.current?.focus?.(); }, []);
  const go = useCallback((to: number) => { if (to >= STOPS.length) close(); else if (to >= 0) setN(to); }, [close]);

  useEffect(() => {
    const start = () => { back.current = document.activeElement as HTMLElement | null; if (ready) setN(0); };
    addEventListener('start-guide', start);
    return () => removeEventListener('start-guide', start);
  }, [ready]);

  // Go to the right page, wait for the part to appear, bring it into view, and keep the highlight on it while the page moves.
  useEffect(() => {
    if (!stop) return;
    const here = location.hash.replace(/^#\/?/, '') || 'home';
    const moved = here !== stop.route;
    if (moved) { setHole(null); location.hash = `#/${stop.route}`; }
    if (!stop.at) { setHole(null); return; }
    let frame = 0, placed = false, last = '';
    const began = performance.now();
    const follow = () => {
      const now = location.hash.replace(/^#\/?/, '') || 'home';
      if (now !== stop.route) { close(); return; } // the visitor went elsewhere, for example with the browser's Back button
      const el = document.querySelector<HTMLElement>(`[data-guide="${stop.at}"]`);
      if (el) {
        const r = el.getBoundingClientRect();
        const nav = document.querySelector('header')?.getBoundingClientRect().bottom ?? 72;
        if (!placed && performance.now() - began > (moved ? 120 : 0)) { // after a page change, let the router reset the scroll first
          placed = true;
          const calm = moved || matchMedia('(prefers-reduced-motion: reduce)').matches;
          if (!stop.pinned) window.scrollTo({ top: Math.max(0, scrollY + r.top - nav - 24), behavior: calm ? 'auto' : 'smooth' });
        }
        const top = Math.max(nav + 4, r.top - PAD), left = Math.max(4, r.left - PAD);
        const b = { top, left, width: Math.min(innerWidth - 4, r.right + PAD) - left, height: Math.max(0, Math.min(innerHeight - 4, r.bottom + PAD) - top) };
        const key = Object.values(b).map(Math.round).join();
        if (placed && key !== last) { last = key; setHole(b); }
      }
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [stop, close]);

  useLayoutEffect(() => {
    if (box.current) setSize({ w: box.current.offsetWidth, h: box.current.offsetHeight });
  }, [n, hole?.width]);
  useEffect(() => { if (n != null) next.current?.focus({ preventScroll: true }); }, [n]);

  useEffect(() => {
    if (n == null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') go(n + 1);
      else if (e.key === 'ArrowLeft') go(n - 1);
      else if (e.key === 'Tab' && !STOPS[n].touch && box.current) { // the rest of the page is covered, so keep the keyboard in the box
        const all = [...box.current.querySelectorAll<HTMLElement>('button')];
        const edge = e.shiftKey ? all[0] : all[all.length - 1];
        if (!box.current.contains(document.activeElement) || document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? all[all.length - 1] : all[0]).focus(); }
      }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [n, close, go]);

  if (n == null || !stop) return null;
  const vw = document.documentElement.clientWidth, vh = window.innerHeight, gap = 14;
  const phone = vw < 640;
  // Keep room for the box under the highlighted part. If the part is too tall, only its top is highlighted.
  let shown = hole, top = (vh - size.h) / 2, left = (vw - size.w) / 2;
  if (hole) {
    const above = hole.top - gap - size.h > 80 && hole.top + hole.height + gap + size.h > vh;
    if (above) top = hole.top - gap - size.h;
    else { shown = { ...hole, height: Math.max(60, Math.min(hole.height, vh - 16 - size.h - gap - hole.top)) }; top = Math.min(vh - 16 - size.h, hole.top + shown.height + gap); }
    left = Math.min(Math.max(12, hole.left + (hole.width > size.w * 2 ? hole.width - size.w - 24 : 0)), vw - size.w - 12);
  }
  if (phone) left = 12;
  const cover = 'fixed z-50';
  return (
    <>
      {shown && stop.touch ? ( // four covers around the part, so only that part can be used
        <>
          <div className={cover} style={{ inset: 0, bottom: 'auto', height: shown.top }} />
          <div className={cover} style={{ inset: 0, top: shown.top + shown.height }} />
          <div className={cover} style={{ top: shown.top, height: shown.height, left: 0, width: shown.left }} />
          <div className={cover} style={{ top: shown.top, height: shown.height, left: shown.left + shown.width, right: 0 }} />
        </>
      ) : <div className={cover} style={{ inset: 0 }} />}
      {shown ? <div aria-hidden className="pointer-events-none fixed z-50 rounded-lg outline outline-3 outline-brand" style={{ ...shown, boxShadow: '0 0 0 9999px rgb(20 24 28 / 0.62)' }} />
        : <div aria-hidden className="pointer-events-none fixed inset-0 z-50" style={{ background: 'rgb(20 24 28 / 0.62)' }} />}
      <div ref={box} role="dialog" aria-modal={!stop.touch} aria-labelledby="guide-title" aria-describedby="guide-text"
        className="fixed z-50 rounded-lg bg-bg p-5 shadow-2xl" style={{ top, left, width: phone ? vw - 24 : 380, visibility: stop.at && !hole ? 'hidden' : undefined }}>
        {stop.asks && <p className="text-[14px] font-bold text-accent">The brief asks: {stop.asks.charAt(0).toLowerCase() + stop.asks.slice(1)}</p>}
        <h2 id="guide-title" className="display mt-1 text-[20px]">{stop.title}</h2>
        <p id="guide-text" className="mt-2 text-[16px] leading-normal text-ink-2">{stop.text(meta)}</p>
        <div className="mt-3 flex gap-1.5" aria-hidden>{STOPS.map((s, i) => <span key={s.title} className={`h-1.5 flex-1 rounded-full ${i <= n ? 'bg-brand' : 'bg-line'}`} />)}</div>
        <div className="mt-4 flex items-center gap-2">
          {n < STOPS.length - 1 && <button type="button" className="btn btn--small -ml-3 px-3 text-muted" onClick={close}>Skip</button>}
          <span className="sr-only">Step {n + 1} of {STOPS.length}</span>
          {n > 0 && <button type="button" className="btn btn--secondary btn--small ml-auto" onClick={() => go(n - 1)}>Back</button>}
          <button ref={next} type="button" className={`btn btn--primary btn--small ${n === 0 ? 'ml-auto' : ''}`} onClick={() => go(n + 1)}>{stop.next ?? 'Next'}</button>
        </div>
      </div>
    </>
  );
}
