import { useIndex } from '../data';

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
