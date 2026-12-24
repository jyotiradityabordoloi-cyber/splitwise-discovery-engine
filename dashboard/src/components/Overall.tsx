import { Frown, Meh, Smile } from 'lucide-react';
import { fmt, useIndex, useSelect, type Post } from '../data';
import { Fact } from './Facts';

// What people say about Splitwise in general. Useful background, but it doesn't explain late payment, so it sits with the reviews.

const PROBLEMS = [
  { key: 'paywall_pricing', title: 'Price, ads and daily limits' },
  { key: 'bugs_sync', title: 'Slow or broken app' },
  { key: 'settling', title: 'Trouble paying each other back' },
  { key: 'ui_design', title: 'Hard to use' },
];
const LIKES: Record<string, string> = {
  tracks: 'Keeps track of who owes what', easy: 'Easy to use', trips: 'Great for trips', does_maths: 'Does the maths for you',
  home: 'Good for flatmates and couples', settles: 'Helps people settle up', less_awkward: 'Avoids awkward money talks',
};
const STAR_FILL: Record<number, string> = { 5: 'bg-star5', 4: 'bg-star4', 3: 'bg-star3', 2: 'bg-star2', 1: 'bg-bad' };

const APP_STEPS: [string, string][] = [
  ['check', 'Seeing or trusting the amount'], ['add', 'Adding or editing an expense'], ['pay', 'Sending the money'], ['split', 'Choosing how to divide it'],
  ['record', 'Marking it as paid'], ['who', 'Knowing who pays whom'], ['na', 'No single step'],
];

function Row({ title, n, of, fill, unit, onClick }: { title: string; n: number; of: number; fill: string; unit: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="block w-full rounded-md p-2 text-left transition-colors hover:bg-surface">
      <span className="flex items-baseline justify-between gap-4">
        <span className="text-[17px] font-bold leading-snug">{title}</span>
        <span className="shrink-0 text-[15px] text-ink-2">{fmt(n)} {unit}</span>
      </span>
      <span className="mt-2 block h-3 rounded-full bg-surface" aria-hidden>
        <span className={`block h-3 rounded-full ${fill}`} style={{ width: `${(100 * n) / of}%` }} />
      </span>
    </button>
  );
}

export function Overall() {
  const ix = useIndex();
  const select = useSelect();
  const d = ix.detective;
  const ids = (l: Post[]) => l.map((p) => p.id);
  // Apple's "most helpful" list is picked by votes, so it says nothing about how happy people are overall.
  const ours = ix.posts.filter((p) => (p.platform === 'splitwise' && p.feed !== 'mosthelpful') || p.platform === 'splitwise_android');
  const iphone = ours.filter((p) => p.platform === 'splitwise' && p.rating != null);
  const android = ours.filter((p) => p.platform === 'splitwise_android' && p.rating != null);
  const byStar = [5, 4, 3, 2, 1].map((n) => ({ n, fill: STAR_FILL[n], list: android.filter((p) => p.rating === n) }));
  const moods = [
    { name: 'Unhappy', stars: '1 or 2 stars', Icon: Frown, fill: 'bg-bad', ink: 'text-bad', list: iphone.filter((p) => p.rating! <= 2) },
    { name: 'Mixed', stars: '3 stars', Icon: Meh, fill: 'bg-mid', ink: 'text-muted', list: iphone.filter((p) => p.rating === 3) },
    { name: 'Happy', stars: '4 or 5 stars', Icon: Smile, fill: 'bg-good', ink: 'text-good', list: iphone.filter((p) => p.rating! >= 4) },
  ];
  const share = (n: number, of: number) => (of ? Math.round((100 * n) / of) : 0);
  const low = ours.filter((p) => p.rating != null && p.rating <= 2);
  const problems = PROBLEMS.map((x) => ({
    ...x,
    list: low.filter((p) => x.key === 'settling' ? p.tags.relevance === 'settling_or_sharing'
      : p.tags.relevance === 'sharing_app_other' && p.tags.other_topic === x.key),
  })).sort((a, b) => b.list.length - a.list.length);
  const likes = d ? Object.entries(d.likes).map(([key, list]) => ({ key, list })).sort((a, b) => b.list.length - a.list.length).slice(0, 5) : [];
  const named = d ? new Set(Object.values(d.likes).flat()).size : 0;
  const need = ix.meta.app_use?.need ?? {};
  const appNeeds = APP_STEPS.map(([key, label]) => ({ label, ids: need[key] ?? [] })).filter((x) => x.ids.length);
  const appTotal = appNeeds.reduce((n, x) => n + x.ids.length, 0);

  return (
    <details className="mt-3 border-b border-line pb-4">
      <summary className="cursor-pointer py-2 text-[16px] font-bold text-ink">What people say about Splitwise overall</summary>
      <div>
          <p className="lead mt-3 max-w-[60ch] text-ink-2">
            People like how it keeps track of shared costs. The biggest complaint is money: {share(problems[0].list.length, low.length)}% of bad reviews are about price, ads or limits.
          </p>
        <div className="card mt-8 p-6 sm:p-8">
          <h3 className="display h3">Are people happy with it?</h3>
          <p className="mt-2 text-[17px] text-ink-2">People are split: about half are unhappy, and nearly as many are happy.</p>
          <div className="mt-7 flex h-10 gap-[2px] overflow-hidden rounded-md" aria-hidden>
            {moods.map((m) => <div key={m.name} className={m.fill} style={{ width: `${(100 * m.list.length) / iphone.length}%` }} />)}
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {moods.map((m) => (
              <button key={m.name} type="button" className="card card--link flex items-center gap-4 p-4"
                onClick={() => select({ title: `${m.name} reviews`, note: `${m.stars}, iPhone reviews from India`, ids: ids(m.list) })}>
                <m.Icon size={40} className={`shrink-0 ${m.ink}`} aria-hidden />
                <span>
                  <span className="block text-[28px] font-bold leading-none">{share(m.list.length, iphone.length)}%</span>
                  <span className="mt-1 block text-[16px] font-bold">{m.name}</span>
                  <span className="block text-[14px] text-muted">{m.stars}</span>
                </span>
              </button>
            ))}
          </div>
          <p className="mt-5 text-[14px] text-muted">Based on {fmt(iphone.length)} recent iPhone reviews from India’s App Store. Unhappy people often write more reviews, so all users together may be happier than this.</p>
          <div className="mt-8 border-t border-line pt-7">
            <h3 className="display h3">Play Store reviews we read</h3>
            <p className="mt-2 text-[17px] text-ink-2">This shows how many we read for each rating, not how happy people are. We copied a set from each star rating ourselves.</p>
            <div className="mt-5 space-y-3">
              {byStar.map((x) => { const title = `${x.n} star${x.n > 1 ? 's' : ''}`; return <Row key={x.n} title={title} n={x.list.length} of={android.length} fill={x.fill} unit="reviews"
                onClick={() => select({ title: `Play Store: ${title}`, note: 'Splitwise reviews copied by hand', ids: ids(x.list) })} />; })}
            </div>
            <p className="mt-4 px-2 text-[14px] text-muted">{fmt(android.length)} Play Store reviews in total. They also count in “What people like” and “What goes wrong” below.</p>
          </div>
        </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="card p-5 sm:p-6">
              <h3 className="display h3 flex items-center gap-2.5"><Smile className="text-good" aria-hidden /> What people like</h3>
              <div className="mt-4 space-y-3">
                {likes.map((x) => <Row key={x.key} title={LIKES[x.key]} n={x.list.length} of={named} fill="bg-good" unit="reviews"
                  onClick={() => select({ title: LIKES[x.key], note: '4 and 5 star Splitwise reviews', ids: x.list })} />)}
              </div>
              <p className="mt-4 px-2 text-[14px] text-muted">From {fmt(named)} happy reviews that say what they like. One review can name several things.</p>
            </div>
            <div className="card p-5 sm:p-6">
              <h3 className="display h3 flex items-center gap-2.5"><Frown className="text-bad" aria-hidden /> What goes wrong</h3>
              <div className="mt-4 space-y-3">
                {problems.map((x) => <Row key={x.key} title={x.title} n={x.list.length} of={low.length} fill="bg-bad" unit="reviews"
                  onClick={() => select({ title: x.title, note: '1 and 2 star Splitwise reviews', ids: ids(x.list) })} />)}
              </div>
              <p className="mt-4 px-2 text-[14px] text-muted">From {fmt(low.length)} reviews with 1 or 2 stars. Rare topics are left out.</p>
            </div>
          </div>
        {appNeeds.length > 0 && <div className="card mt-4 p-5 sm:p-8">
          <h3 className="display h3">Problems and requests about the apps</h3>
          <p className="mt-2 max-w-[68ch] text-[17px] text-ink-2">
            {fmt(appTotal)} more reviews and comments name a problem or make a request about using an app for shared costs. They don’t describe people paying each other back, so they are not part of the {ix.meta.tagging.relevant}.
          </p>
          <div className="mt-5 grid gap-x-8 gap-y-1 md:grid-cols-2">{appNeeds.map((x) => <Fact key={x.label} label={x.label} ids={x.ids} of={Math.max(...appNeeds.map((y) => y.ids.length))} note="Reviews and comments about the apps. Two AIs agreed." />)}</div>
          <p className="mt-4 px-2 text-[14px] text-muted">Complaints that are only about price, ads or daily limits are not included.</p>
        </div>}
      </div>
    </details>
  );
}
