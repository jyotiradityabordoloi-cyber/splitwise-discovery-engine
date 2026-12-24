import { fmt, useIndex, useSelect, type Cause, type Level } from '../data';
import { NotTagged } from '../components/Bits';
import { LEVELS, LevelTag } from '../components/Facts';
import { platformName } from '../components/PostCard';

// Each possible cause of late settling, tested for and against. The researcher decides; the page never names a winner.

const BUCKET: Record<string, string> = {
  A: 'Paid, but not recorded', B: 'Not due yet', C: 'Stuck', D: 'Never meant to be exact',
};
const DECISION: Record<string, string> = { test: 'Test this first, in interviews', park: 'Park it for now', drop: 'Drop it' };

function Count({ c, level, label }: { c: Cause; level: 'observed' | 'associated' | 'against'; label: string }) {
  const select = useSelect();
  const n = c[level].length;
  const body = <><b className="block text-[26px] leading-none">{n}</b><span className="mt-1.5 block text-[14px] leading-snug text-ink-2">{label}</span></>;
  return n ? (
    <button type="button" className="card card--link p-3 sm:p-4" onClick={() => select({ title: c.title, note: `${LEVELS[level].name}: ${LEVELS[level].means}`, ids: c[level].map((e) => e.id) })}>{body}</button>
  ) : <div className="rounded-lg bg-surface p-3 sm:p-4">{body}</div>;
}

function CauseCard({ c }: { c: Cause }) {
  const ix = useIndex();
  const best = c.observed[0] ?? c.associated[0] ?? null;
  const from = best && ix.byId.get(best.id);
  return (
    <li id={c.id} className={`card p-5 sm:p-8 ${c.level === 'inferred' ? 'hypothesis' : ''}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <LevelTag level={c.level} />
        <span className="text-[14px] text-muted">{BUCKET[c.bucket]}</span>
      </div>
      <h2 className="display h3 mt-3">{c.title}</h2>
      <p className="mt-2 max-w-[75ch] text-[17px] text-ink-2">{c.claim}</p>
      <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
        <Count c={c} level="observed" label="say it kept money unsettled" />
        <Count c={c} level="associated" label="show the problem only" />
        <Count c={c} level="against" label="speak against it" />
      </div>
      {c.observed.length > 0 && <p className="mt-3 text-[15px] text-muted">The {c.observed.length === 1 ? 'first number comes' : `first ${c.observed.length} come`} from {c.threads} separate {c.threads === 1 ? 'person or thread' : 'people or threads'} and {c.sources.length} {c.sources.length === 1 ? 'source' : 'sources'}.</p>}
      {best && from && <p className="mt-5 text-[17px]">“{best.quote}” <span className="text-[14px] text-muted">{platformName(from.platform)}</span></p>}
      {c.caution && <p className="mt-5 max-w-[75ch] rounded-lg bg-surface p-4 text-[16px]"><b>Read this with care.</b> {c.caution}</p>}
      <dl className="mt-5 grid gap-x-10 gap-y-4 border-t border-line pt-5 text-[16px] md:grid-cols-2">
        <div><dt className="font-bold">What would prove this wrong</dt><dd className="text-ink-2">{c.wrong_if}</dd></div>
        <div><dt className="font-bold">What to ask people</dt><dd className="text-ink-2">{c.ask}</dd></div>
        <div><dt className="font-bold">{c.fits === 'yes' ? 'We could act on it' : 'The brief limits what we can do'}</dt><dd className="text-ink-2">{c.fits_note}</dd></div>
        <div><dt className="font-bold">Product manager’s decision</dt><dd className="text-ink-2">{DECISION[c.decision] ?? 'Not decided yet'}</dd></div>
      </dl>
    </li>
  );
}

export default function Causes() {
  const { causes: data } = useIndex();
  if (!data) return <div className="wrap py-16"><h1 className="display h2 mb-8">Possible causes</h1><NotTagged what="Testing the causes" /></div>;
  const proven = data.causes.filter((c) => c.proven).length;
  const a = data.agreement;
  return (
    <div className="wrap pb-10 pt-10 sm:pt-16">
      <a href="#/opportunities" className="link mb-6 inline-block text-[16px]">Back to the opportunities</a>
      <h1 className="display h1 max-w-[22ch]">What could be holding up payment?</h1>
      <p className="lead mt-5 max-w-[62ch] text-ink-2">
        Here are {data.causes.length} possible causes. Two AIs read all {fmt(data.posts)} posts about paying back and looked for evidence for and against each one.
      </p>
      <p className="card mt-8 max-w-[75ch] p-5 text-[17px]">
        <b>{proven === 0 ? 'None of them is proven yet.' : `${proven} of them ${proven === 1 ? 'passes' : 'pass'} our bar.`}</b> A cause needs at least {data.bar.posts} separate people or threads
        saying it kept money unsettled, from {data.bar.sources} or more sources.
      </p>
      <dl className="mt-8 grid gap-4 sm:grid-cols-3">
        {(['observed', 'associated', 'inferred'] as Level[]).map((l) => (
          <div key={l}><dt><LevelTag level={l} /></dt><dd className="mt-2 text-[16px] text-ink-2">{LEVELS[l].means}</dd></div>
        ))}
      </dl>
      <ol className="mt-10 space-y-5">{data.causes.map((c) => <CauseCard key={c.id} c={c} />)}</ol>
      <p className="mt-6 max-w-[80ch] text-[15px] text-muted">
        We keep a reading only when both AIs link the post to the same cause. That was {fmt(a.kept ?? 0)} of {fmt(a.either ?? 0)} readings. If the link to unsettled money
        isn’t clear, we use the weaker label. “Unsettled” includes app faults that stop someone from settling, so it doesn’t mean a friend paid late. Most posts don’t say if it passed 7 days. No person has checked these readings yet.
      </p>
    </div>
  );
}
