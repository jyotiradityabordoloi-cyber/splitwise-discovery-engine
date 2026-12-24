import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useIndex, useSelect } from '../data';
import { NotTagged, SectionHead, Small } from '../components/Bits';

const PARTS = [
  { key: 'share', label: 'How often it comes up', note: 'Share of posts about settling, averaged across platforms so one loud source can’t dominate' },
  { key: 'pain', label: 'How painful it is', note: 'Average pain the AI read in those posts, 0 to 3' },
  { key: 'influence', label: 'How much the product can change it', note: 'Our judgement, written down per blocker' },
  { key: 'allowed', label: 'Fit with the brief’s rules', note: 'Allowed under the brief’s rules on reminders, rewards and payments' },
] as const;
type Key = (typeof PARTS)[number]['key'];
const DEFAULT: Record<Key, number> = { share: 1, pain: 1, influence: 1, allowed: 1 };
const pctf = (x: number | '') => (x === '' ? '–' : `${Math.round(x * 100)}%`);

export default function Opportunities() {
  const ix = useIndex();
  const select = useSelect();
  const o = ix.meta.opportunities;
  const [w, setW] = useState(DEFAULT);
  const changed = PARTS.some((p) => w[p.key] !== 1);
  const blockers = new Map(o.blockers.map((b) => [b.blocker, b]));

  const rows = useMemo(() => {
    const raw = o.scores.map((s) => {
      const parts: Record<Key, number> = { share: s.bias_adjusted_share, pain: s.avg_pain / 3, influence: s.influence, allowed: s.allowed };
      const v = PARTS.reduce((acc, p) => acc * Math.pow(parts[p.key], w[p.key]), 1);
      return { ...s, v: s.posts ? v : 0 };
    });
    const top = Math.max(...raw.map((r) => r.v)) || 1;
    return raw.map((r) => ({ ...r, live: Math.round((100 * r.v) / top) })).sort((a, b) => b.live - a.live || b.posts - a.posts);
  }, [o.scores, w]);

  if (ix.meta.status !== 'tagged') {
    return <div className="wrap py-16"><h1 className="display h2 mb-8">Opportunities ranked by evidence</h1><NotTagged what="Scoring the opportunities" /></div>;
  }

  return (
    <div className="wrap pb-10 pt-12">
      <p className="label">Opportunity scorecard</p>
      <h1 className="display h2 mt-3 max-w-[26ch]">Which blockers are worth solving first</h1>
      <p className="lead mt-5 max-w-[64ch] text-ink-2">
        Score = how often × how painful × how much the product can change it × fit with the brief’s rules, scaled so the top blocker is 100.
        Change how much each part counts below. The weights are for exploring and are not saved.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside aria-label="Weights" className="lg:sticky lg:top-[calc(var(--nav)+24px)] lg:self-start">
          <div className="card p-6">
            <h2 className="display text-[20px]">How much each part counts</h2>
            <div className="mt-5 space-y-6">
              {PARTS.map((p) => (
                <div key={p.key}>
                  <div className="flex items-baseline justify-between gap-3">
                    <label htmlFor={`w-${p.key}`} className="text-[15px] font-medium">{p.label}</label>
                    <output htmlFor={`w-${p.key}`} className="num text-[14px] text-ink-2">{w[p.key] === 0 ? 'Off' : `×${w[p.key]}`}</output>
                  </div>
                  <input id={`w-${p.key}`} type="range" min={0} max={2} step={0.5} value={w[p.key]}
                    onChange={(e) => setW({ ...w, [p.key]: Number(e.target.value) })}
                    className="mt-2 w-full accent-[var(--color-accent)]" />
                  <p className="mt-1 text-[13px] leading-snug text-muted">{p.note}</p>
                </div>
              ))}
            </div>
            <button type="button" className="btn btn--secondary btn--small mt-6" disabled={!changed} onClick={() => setW(DEFAULT)}>
              <RotateCcw size={15} aria-hidden /> Reset the weights
            </button>
          </div>
          <p className="mt-4 text-[13px] text-muted">
            The weight is a power on each part: off ignores it, ×2 makes it count twice as hard. Platforms in the frequency average:{' '}
            {o.platforms_counted.join(', ') || 'none yet'} (each with {o.min_posts_per_platform}+ posts about settling).
          </p>
        </aside>

        <section aria-labelledby="score-title" className="min-w-0">
          <h2 id="score-title" className="sr-only">Ranked blockers</h2>
          <ol className="space-y-3">
            {rows.map((r, i) => {
              const b = blockers.get(r.blocker);
              return (
                <li key={r.blocker}>
                  <button type="button" disabled={!r.posts}
                    className={`card w-full p-5 text-left ${r.posts ? 'card--link' : 'opacity-60'}`}
                    onClick={() => select({ title: r.label, note: `${r.posts} posts about settling · bucket ${r.bucket}`, ids: r.ids, field: 'blockers', value: r.blocker })}>
                    <span className="grid grid-cols-[40px_minmax(0,1fr)_64px] items-start gap-4">
                      <span className="num pt-1 text-[14px] text-muted">{String(i + 1).padStart(2, '0')}</span>
                      <span className="min-w-0">
                        <span className="block text-[18px] font-medium leading-snug">{r.label}<Small n={r.posts} /></span>
                        <span className="mt-1 block text-[14px] leading-snug text-ink-2">{r.why}</span>
                        <span className="mt-3 block h-1.5 w-full rounded-sm bg-surface">
                          <span className={`block h-1.5 rounded-sm ${i < 3 ? 'bg-accent' : 'bg-bar-1'}`} style={{ width: `${r.live}%` }} />
                        </span>
                        <span className="num mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
                          <span>Bucket {r.bucket}</span>
                          <span>{r.posts} posts</span>
                          <span>Often {pctf(r.bias_adjusted_share)}</span>
                          <span>Pain {r.avg_pain.toFixed(1)}</span>
                          <span>Product can change it {r.influence}</span>
                          <span>Fit {r.allowed}</span>
                          {b && <span title="Share among complaints against share among other posts: a big gap means complaint bias">In complaints {pctf(b.share_in_complaints)} · elsewhere {pctf(b.share_in_non_complaints)}</span>}
                        </span>
                      </span>
                      <span className={`num text-right text-[28px] leading-none ${i < 3 ? 'text-accent' : ''}`}>{r.live}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <section className="mt-20 border-t border-line pt-14">
        <SectionHead title="How to read the scorecard">
          The two judgement parts, what the product can change and what the brief allows, are set per blocker in config/opportunity_map.json with a reason each.
        </SectionHead>
        <ul className="grid max-w-[1000px] gap-x-10 gap-y-5 text-ink-2 md:grid-cols-2">
          <li><span className="font-medium text-ink">Under-reported buckets.</span> “Paid but not recorded” and “Not due yet” rarely show up in public posts, so a low count there is not proof of a small problem. Interviews size them.</li>
          <li><span className="font-medium text-ink">Complaint bias.</span> Each blocker’s share among complaints is shown beside its share among other posts. A blocker that only lives in complaints is louder than it is common.</li>
          <li><span className="font-medium text-ink">One loud source.</span> Frequency is averaged across platforms, so 400 Splitwise reviews cannot outvote the rest.</li>
          <li><span className="font-medium text-ink">Small numbers.</span> A blocker with under 10 posts is marked. Treat its rank as a lead for interviews.</li>
        </ul>
      </section>
    </div>
  );
}
