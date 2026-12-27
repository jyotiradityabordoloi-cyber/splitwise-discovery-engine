import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { fmt, useIndex, type Selection } from '../data';
import { PostCard } from './PostCard';

// ---------------------------------------------------------------- routing (hash, so any static host works)

export interface Route { view: string; param: string; query: URLSearchParams }
export function parseHash(h: string): Route {
  const raw = h.replace(/^#\/?/, '');
  const [path, query = ''] = raw.split('?');
  const [view = '', param = ''] = path.split('/');
  return { view: view || 'home', param, query: new URLSearchParams(query) };
}
export function useRoute() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const on = () => { setHash(location.hash); window.scrollTo(0, 0); };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return parseHash(hash);
}

export const NAV = [
  { view: 'home', label: 'Home' },
  { view: 'posts', label: 'Reviews' },
  { view: 'questions', label: 'Nine questions' },
  { view: 'people', label: 'Who says it' },
  { view: 'opportunities', label: 'Opportunities' },
  { view: 'method', label: 'How it works' },
];
// The causes page is the evidence behind the opportunities, so it sits under them.
const isOn = (item: string, view: string) => item === view || (item === 'opportunities' && view === 'causes');

/** The green top of a page, joined to the bar above it. */
export function PageTop({ children }: { children: React.ReactNode }) {
  return <div className="bg-brand"><div className="wrap pb-10 pt-8 sm:pb-14 sm:pt-12">{children}</div></div>;
}

function Mark() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden className="shrink-0">
      <path fill="currentColor" d="M2.5 21.5V12a9.5 9.5 0 0 1 19 0v9.5h-6V12a3.5 3.5 0 0 0-7 0v9.5z" />
    </svg>
  );
}

export function Nav({ view }: { view: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [view]);
  return (
    <header className="fixed inset-x-0 top-0 z-30 h-[var(--nav)] bg-brand">
      <div className="wrap flex h-full items-center gap-8">
        <a className="skip-link btn btn--secondary bg-bg" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
        <a href="#/home" className="flex shrink-0 items-center gap-2.5 whitespace-nowrap font-display text-[17px] font-bold tracking-[-0.02em] text-ink sm:text-[19px]">
          <Mark /> Splitwise reviews, explained
        </a>
        <nav aria-label="Main" className="ml-auto hidden items-center gap-5 whitespace-nowrap lg:flex xl:gap-8">
          {NAV.map((n) => (
            <a key={n.view} href={`#/${n.view}`} aria-current={isOn(n.view, view) ? 'page' : undefined}
              className={`relative py-2 text-[15px] font-bold text-ink after:absolute after:inset-x-0 after:-bottom-[15px] after:h-1 after:bg-ink ${isOn(n.view, view) ? '' : 'after:opacity-0 hover:after:opacity-25'}`}>
              {n.label}
            </a>
          ))}
        </nav>
        <button type="button" className="btn btn--bar btn--small ml-auto w-11 px-0 lg:hidden" aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>
      {open && (
        <div className="fixed inset-x-0 bottom-0 top-[var(--nav)] z-30 overflow-y-auto bg-bg lg:hidden">
          <nav aria-label="Menu" className="wrap flex flex-col py-4">
            {NAV.map((n) => (
              <a key={n.view} href={`#/${n.view}`} aria-current={isOn(n.view, view) ? 'page' : undefined}
                className={`flex h-14 items-center border-b border-line text-[20px] ${isOn(n.view, view) ? 'font-medium text-ink' : 'text-ink-2'}`}>
                {n.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}

const LINKS = [['GitHub', 'https://github.com/jyotiradityabordoloi-cyber'], ['LinkedIn', 'https://www.linkedin.com/in/jyotiraditya-bordoloi-721879237/']];

export function Footer() {
  const ix = useIndex();
  const m = ix.meta;
  return (
    <footer className="mt-20 bg-inv">
      <div className="wrap grid gap-8 py-12 text-[14px] text-inv-muted md:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5 font-display text-[18px] font-bold text-white"><Mark /> Splitwise reviews, explained</div>
          <p className="mt-3 max-w-[56ch]">
            A product-management case study on Splitwise in India, built from public posts only. Not made by or affiliated with Splitwise.
            Product names are trademarks of their owners.
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
          <dt>Data exported</dt><dd className="num text-white">{m.generated_at.replace('T', ' ')}</dd>
          <dt>Posts collected</dt><dd className="num text-white">{fmt(m.collection.collected)}</dd>
          <dt>Tag list</dt><dd className="num text-white">{m.codebook.version}</dd>
          <dt>Tagged by</dt><dd className="num text-white">{m.tagging.models.join(', ') || 'Not yet'}</dd>
        </dl>
      </div>
      <div className="wrap pb-24 lg:pb-20">
        <div className="flex flex-wrap items-center gap-x-6 border-t border-white/20 pt-4 text-[15px] text-inv-muted">
          <span>Who made this project</span>
          {LINKS.map(([label, href]) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-bold text-white underline underline-offset-4">{label}<span className="sr-only"> (opens in a new tab)</span></a>
          ))}
        </div>
      </div>
    </footer>
  );
}

// ---------------------------------------------------------------- the posts panel behind every number

export function Drawer({ sel, onClose }: { sel: Selection | null; onClose: () => void }) {
  const ix = useIndex();
  const [shown, setShown] = useState(20);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setShown(20);
    if (!sel) return;
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    document.body.style.overflow = 'hidden';
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', key);
    return () => { removeEventListener('keydown', key); document.body.style.overflow = ''; prev?.focus(); };
  }, [sel, onClose]);
  if (!sel) return null;
  const posts = ix.postsFor(sel.ids);
  return (
    <div className="fixed inset-0 z-40">
      <div className="shade absolute inset-0 bg-ink/40" onClick={onClose} aria-hidden />
      <section role="dialog" aria-modal="true" aria-labelledby="drawer-title"
        className="panel absolute inset-y-0 right-0 flex w-full max-w-[640px] flex-col bg-surface">
        <div className="flex items-start gap-4 bg-brand px-6 py-5">
          <div className="min-w-0">
            <div className="layer layer--evidence text-ink">Real reviews and comments</div>
            <h2 id="drawer-title" className="display mt-2 text-[24px] leading-tight">{sel.title}</h2>
            {sel.note && <p className="mt-1 text-[14px] text-ink">{sel.note}</p>}
          </div>
          <button ref={closeRef} type="button" className="btn btn--bar btn--small ml-auto w-11 shrink-0 px-0" aria-label="Close the posts" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
          {posts.slice(0, shown).map((p) => <PostCard key={p.id} post={p} />)}
          {posts.length > shown && (
            <button type="button" className="btn btn--secondary w-full" onClick={() => setShown(shown + 20)}>
              Show 20 more of {posts.length}
            </button>
          )}
          {!posts.length && <p className="text-muted">No posts.</p>}
        </div>
      </section>
    </div>
  );
}
