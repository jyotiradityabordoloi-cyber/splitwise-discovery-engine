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
  return { view: view || 'overview', param, query: new URLSearchParams(query) };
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
  { view: 'overview', label: 'Research details' },
  { view: 'home', label: 'Summary' },
  { view: 'posts', label: 'Read the reviews' },
];
// The technical pages, for anyone who wants to check the work.
const DETAILS = [
  { view: 'overview', label: 'Overview' },
  { view: 'questions', label: 'Questions' },
  { view: 'opportunities', label: 'Scores' },
  { view: 'groups', label: 'Groups' },
  { view: 'method', label: 'Method' },
];
const inDetails = (view: string) => DETAILS.some((d) => d.view === view);
const isOn = (item: string, view: string) => item === view || (item === 'overview' && inDetails(view));

export function DetailsNav({ view }: { view: string }) {
  if (!inDetails(view)) return null;
  return (
    <nav aria-label="Research details" className="border-b border-line bg-surface">
      <div className="wrap flex flex-wrap gap-x-6">
        {DETAILS.map((d) => (
          <a key={d.view} href={`#/${d.view}`} aria-current={view === d.view ? 'page' : undefined}
            className={`flex h-11 items-center text-[15px] ${view === d.view ? 'font-bold text-ink' : 'text-ink-2 hover:text-ink'}`}>{d.label}</a>
        ))}
      </div>
    </nav>
  );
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
    <header className="fixed inset-x-0 top-0 z-30 h-[var(--nav)] border-b border-line bg-bg">
      <div className="wrap flex h-full items-center gap-8">
        <a className="skip-link btn btn--secondary bg-bg" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
        <a href="#/overview" className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-[18px] font-medium tracking-[-0.02em] text-ink sm:text-[20px]">
          <Mark /> Splitwise reviews, explained
        </a>
        <nav aria-label="Main" className="ml-auto hidden items-center gap-8 md:flex">
          {NAV.map((n) => (
            <a key={n.view} href={`#/${n.view}`} aria-current={isOn(n.view, view) ? 'page' : undefined}
              className={`relative py-2 text-[15px] font-medium transition-colors ${isOn(n.view, view) ? 'text-ink after:absolute after:inset-x-0 after:-bottom-[15px] after:h-0.5 after:bg-ink' : 'text-muted hover:text-ink'}`}>
              {n.label}
            </a>
          ))}
        </nav>
        <button type="button" className="btn btn--secondary btn--small ml-auto w-11 px-0 md:hidden" aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>
      {open && (
        <div className="fixed inset-x-0 bottom-0 top-[var(--nav)] z-30 overflow-y-auto bg-bg md:hidden">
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

export function Footer() {
  const ix = useIndex();
  const m = ix.meta;
  return (
    <footer className="mt-24 border-t border-line">
      <div className="wrap grid gap-8 py-12 text-[14px] text-muted md:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5 text-[18px] font-medium text-ink"><Mark /> Splitwise reviews, explained</div>
          <p className="mt-3 max-w-[56ch]">
            A product-management case study on Splitwise in India, built from public posts only. Not made by or affiliated with Splitwise.
            Product names are trademarks of their owners.
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
          <dt>Data exported</dt><dd className="num text-ink-2">{m.generated_at.replace('T', ' ')}</dd>
          <dt>Posts collected</dt><dd className="num text-ink-2">{fmt(m.collection.collected)}</dd>
          <dt>Tag list</dt><dd className="num text-ink-2">{m.codebook.version}</dd>
          <dt>Tagged by</dt><dd className="num text-ink-2">{m.tagging.models.join(', ') || 'Not yet'}</dd>
        </dl>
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
      <div className="absolute inset-0 bg-ink/30" onClick={onClose} aria-hidden />
      <section role="dialog" aria-modal="true" aria-labelledby="drawer-title"
        className="absolute inset-y-0 right-0 flex w-full max-w-[640px] flex-col border-l border-line bg-bg">
        <div className="flex items-start gap-4 border-b border-line px-6 py-5">
          <div className="min-w-0">
            <div className="layer layer--evidence">Real reviews and comments</div>
            <h2 id="drawer-title" className="display mt-2 text-[24px] leading-tight">{sel.title}</h2>
            {sel.note && <p className="mt-1 text-[14px] text-muted">{sel.note}</p>}
          </div>
          <button ref={closeRef} type="button" className="btn btn--secondary btn--small ml-auto w-11 shrink-0 px-0" aria-label="Close the posts" onClick={onClose}>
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
