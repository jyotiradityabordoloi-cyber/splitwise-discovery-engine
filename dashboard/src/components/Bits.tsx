import type { ReactNode } from 'react';
import { useIndex } from '../data';

export function Layer({ kind, children }: { kind: 'evidence' | 'ai' | 'hypothesis'; children?: ReactNode }) {
  const text = { evidence: 'Source post', ai: 'AI reading', hypothesis: 'Our hypothesis' }[kind];
  return <span className={`layer layer--${kind}`}>{children ?? text}</span>;
}

export function SectionHead({ id, title, muted, children }: { id?: string; title: string; muted?: string; children?: ReactNode }) {
  return (
    <div className="mb-8 max-w-[62ch]">
      <h2 id={id} className="display h2">
        {title}
        {muted && <span className="text-muted"> {muted}</span>}
      </h2>
      {children && <div className="lead mt-4 text-ink-2">{children}</div>}
    </div>
  );
}

export function Stat({ label, value, note, accent }: { label: string; value: ReactNode; note?: ReactNode; accent?: boolean }) {
  return (
    <div className="border-t border-line pt-4">
      <div className="label">{label}</div>
      <div className={`num mt-2 text-[28px] leading-none sm:text-[34px] ${accent ? 'text-accent' : ''}`}>{value}</div>
      {note && <div className="mt-2 text-[14px] leading-snug text-muted">{note}</div>}
    </div>
  );
}

export function FakeBanner() {
  const ix = useIndex();
  if (!ix.meta.fake) return null;
  return (
    <div role="alert" className="bg-inv py-2 text-center text-[14px] font-medium text-inv-ink">
      Fake test data for checking the layout. These numbers mean nothing and must never be published.
    </div>
  );
}

/** Shown wherever AI tags are needed but tagging has not run yet. */
export function NotTagged({ what }: { what: string }) {
  const ix = useIndex();
  return (
    <div className="card p-6 sm:p-8">
      <div className="layer layer--ai">AI reading not run yet</div>
      <p className="mt-3 max-w-[60ch] text-ink-2">
        {what} needs the AI tags. {ix.meta.collection.sent_to_ai.toLocaleString('en-IN')} posts are cleaned and waiting.
        Nothing is shown here until real tags exist, so no number on this page is estimated.
      </p>
      <pre className="num mt-5 overflow-x-auto rounded-md bg-surface p-4 text-[13px] leading-relaxed text-ink-2">
{`python engine/04_tag.py
python engine/06_analyze.py
python engine/09_export_dashboard.py`}
      </pre>
    </div>
  );
}

export function Small({ n, min = 10 }: { n: number; min?: number }) {
  if (n >= min) return null;
  return <span className="chip ml-2 align-middle">Only {n} posts</span>;
}
