import type { ReactNode } from 'react';
import { ArrowRight, Check, Frown, Meh, Smile, X } from 'lucide-react';
import { fmt, useIndex, useSelect, type Post } from '../data';

// The plain-language front page. Every number is counted here from the posts, and opens them.
// A quote is shown only if those exact words are in the post, so none can be made up or drift.

const flat = (s: string) => s.replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').toLowerCase();

function Quote({ id, words }: { id: string; words: string }) {
  const p = useIndex().byId.get(id);
  if (!p || !flat(p.text).includes(flat(words))) return null;
  return (
    <blockquote className="border-l-[3px] border-accent pl-4">
      <p className="text-[17px] leading-relaxed text-ink">“{words}”</p>
      <footer className="mt-1 text-[14px] text-muted">
        {p.rating}-star review, {p.platform === 'splitwise_android' ? 'Android' : 'iPhone'}
      </footer>
    </blockquote>
  );
}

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
// The steps of paying a friend back, in order.
const STEPS = [
  { key: 'add', title: 'Add the expense', stuck: 'Limits and errors get in the way' },
  { key: 'split', title: 'Agree on the split', stuck: 'People disagree on who owes what share' },
  { key: 'check_amount', title: 'Check the amount', stuck: 'The total looks wrong, and people can’t see why' },
  { key: 'who_to_pay', title: 'See who to pay', stuck: 'It’s not clear who should get the money' },
  { key: 'ask', title: 'Ask for the money', stuck: 'Asking a friend feels awkward' },
  { key: 'pay', title: 'Send the money', stuck: 'A friend doesn’t pay, or people want a pay button in the app' },
  { key: 'mark_paid', title: 'Mark it as paid', stuck: 'You can’t tick off just one bill' },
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

function Advice({ good, title, children }: { good: boolean; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white ${good ? 'bg-good' : 'bg-bad'}`} aria-hidden>
        {good ? <Check size={17} /> : <X size={17} />}
      </span>
      <span><span className="block text-[18px] font-bold leading-snug">{title}</span><span className="mt-1 block text-[16px] text-ink-2">{children}</span></span>
    </li>
  );
}

export default function Home() {
  const ix = useIndex();
  const select = useSelect();
  const d = ix.detective;
  const ids = (l: Post[]) => l.map((p) => p.id);
  const ours = ix.posts.filter((p) => p.platform === 'splitwise' || p.platform === 'splitwise_android');
  const iphone = ours.filter((p) => p.platform === 'splitwise' && p.rating != null);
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
  const steps = d ? STEPS.map((x) => ({ ...x, list: d.steps[x.key] ?? [] })) : [];
  const most = Math.max(1, ...steps.map((x) => x.list.length));
  const top = new Set([...steps].sort((a, b) => b.list.length - a.list.length).slice(0, 3).map((x) => x.key));
  const stuckN = steps.reduce((a, x) => a + x.list.length, 0);

  return (
    <>
      <section className="wrap pb-14 pt-10 sm:pt-16">
        <h1 className="display h1 max-w-[18ch]">What people say about Splitwise</h1>
        <p className="lead mt-5 max-w-[56ch] text-ink-2">
          We read {fmt(ours.length)} Splitwise reviews, plus comments from YouTube, Reddit and other apps.
          See what people like, what goes wrong, where paying back gets stuck, and what to do about it. Tap any number to read the real reviews.
        </p>

        <div className="card mt-10 p-6 sm:p-8">
          <h2 className="display h2">Are people happy with it?</h2>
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
        </div>
      </section>

      <section className="border-y border-line bg-surface py-14 sm:py-20">
        <div className="wrap">
          <h2 className="display h2">What’s good and what’s not?</h2>
          <p className="lead mt-3 max-w-[60ch] text-ink-2">
            People like how it keeps track of shared costs. The biggest complaint is money: {share(problems[0].list.length, low.length)}% of bad reviews are about price, ads or limits.
          </p>
          <div className="mt-8 grid gap-4 lg:grid-cols-2">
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
        </div>
      </section>

      {d && (
        <>
          <section className="wrap py-14 sm:py-20">
            <h2 className="display h2 max-w-[26ch]">Where does paying a friend back get stuck?</h2>
            <p className="lead mt-3 max-w-[60ch] text-ink-2">
              Paying back takes seven steps. We asked the AI to find the step where each post got stuck. The longest bars are the biggest trouble spots.
            </p>
            <ol className="mt-8 space-y-2">
              {steps.map((x, i) => (
                <li key={x.key}>
                  <button type="button" className="card card--link grid w-full items-center gap-x-5 gap-y-2 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
                    onClick={() => select({ title: `Stuck at: ${x.title.toLowerCase()}`, note: x.stuck, ids: x.list })}>
                    <span className="flex items-center gap-4">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[16px] font-bold ${top.has(x.key) ? 'bg-bad text-white' : 'bg-surface text-ink'}`} aria-hidden>{i + 1}</span>
                      <span><span className="block text-[18px] font-bold leading-snug">{x.title}</span><span className="block text-[15px] text-ink-2">{x.stuck}</span></span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="block h-4 flex-1 rounded-full bg-surface" aria-hidden>
                        <span className={`block h-4 rounded-full ${top.has(x.key) ? 'bg-bad' : 'bg-mid'}`} style={{ width: `${(100 * x.list.length) / most}%` }} />
                      </span>
                      <span className="w-16 shrink-0 text-right text-[15px] text-ink-2">{x.list.length} posts</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <p className="mt-4 max-w-[80ch] text-[14px] text-muted">
              Counts {stuckN} of {d.settling} posts about paying back: only those where two AIs picked the same step. In {d.money.paid_not_recorded.length} posts, someone had
              paid but the app didn’t show it. That is probably more common in real life, because people rarely post about it.
            </p>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              <Quote id="as_splitwise_aaea6868d2" words="It show i have to pay 2700 but when I calculate it comes 2300 rs" />
              <Quote id="mn_32db5b6dea" words="I wish there is a feature to settle up individual transactions" />
              <Quote id="mn_659b2900f1" words="Settling up is not transparent at all" />
            </div>
          </section>

          <section className="border-y border-line bg-surface py-14 sm:py-20">
            <div className="wrap">
              <h2 className="display h2 max-w-[26ch]">Which problem really makes people pay late?</h2>
              <p className="lead mt-3 max-w-[62ch] text-ink-2">
                A problem can be common without causing late payment. So we checked our own ideas: how many posts show each problem, and how many of those talk about money not paid back on time?
              </p>
              <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {[...d.beliefs].sort((a, b) => b.support.length - a.support.length).map((b) => {
                  const late = b.support.filter((x) => b.late_ids.includes(x.id));
                  return (
                    <article key={b.id} className={`card flex flex-col p-5 sm:p-6 ${late.length >= 3 ? 'border-accent' : ''}`}>
                      <h3 className="display h3">{b.question}</h3>
                      <div className="mt-4 space-y-2">
                        {([['show this problem', b.support, 'bg-mid'], ['talk about late money', late, 'bg-bad']] as const).map(([word, list, fill]) => (
                          <button key={word} type="button" disabled={!list.length} className="block min-h-11 w-full rounded-md text-left enabled:hover:bg-surface"
                            onClick={() => select({ title: b.question, note: `Posts that ${word}`, ids: list.map((x) => x.id) })}>
                            <span className="text-[15px]"><b className="text-[18px]">{list.length}</b> {list.length === 1 ? word.replace('show', 'shows').replace('talk', 'talks') : word}</span>
                            <span className="mt-1 block h-3 rounded-full bg-surface" aria-hidden>
                              <span className={`block h-3 rounded-full ${fill}`} style={{ width: `${(100 * list.length) / Math.max(...d.beliefs.map((x) => x.support.length))}%` }} />
                            </span>
                          </button>
                        ))}
                      </div>
                      <p className="mb-4 mt-4 text-[16px] text-ink-2">{b.but}</p>
                      <p className="mt-auto border-t border-line pt-3 text-[15px] text-ink-2"><b className="text-ink">Ask in interviews:</b> {b.ask}</p>
                    </article>
                  );
                })}
              </div>
              <p className="mt-5 max-w-[80ch] text-[14px] text-muted">
                Only posts that two AIs both picked are counted. One AI then read them all for signs of late payment. Few posts either way, so interviews must settle it.
              </p>
            </div>
          </section>

          <section className="wrap py-14 sm:py-20">
            <h2 className="display h2">What should Splitwise do?</h2>
            <p className="lead mt-3 max-w-[60ch] text-ink-2">These are our ideas from the patterns above. We still need to test them with real users.</p>
            <div className="mt-8 grid gap-4 lg:grid-cols-2">
              <div className="card p-6 sm:p-8">
                <h3 className="display h3">Do this</h3>
                <ul className="mt-5 space-y-5">
                  <Advice good title="Show how the amount was worked out">{d.steps.check_amount.length} posts get stuck because the number looks wrong.</Advice>
                  <Advice good title="Let people mark one bill as paid">{d.steps.mark_paid.length} posts get stuck at marking a payment.</Advice>
                  <Advice good title="Make it clear who pays whom, and why">Few posts say this, but it is part of the same trust problem.</Advice>
                  <Advice good title="Make owing money less awkward">For example, let friends see a clear shared summary, so nobody has to chase anyone.</Advice>
                  <Advice good title="Keep it easy">Being simple and keeping track are what happy users like most.</Advice>
                </ul>
              </div>
              <div className="card p-6 sm:p-8">
                <h3 className="display h3">Don’t do this</h3>
                <ul className="mt-5 space-y-5">
                  <Advice good={false} title="Don’t just send more reminders">Our project rules don’t allow it, and a reminder can’t fix an amount someone doubts.</Advice>
                  <Advice good={false} title="Don’t offer cashback or rewards">Also against our project rules, and it doesn’t fix the steps above.</Advice>
                  <Advice good={false} title="Don’t rebuild payments">Some people want a pay button, but changing how payments work is outside this project.</Advice>
                  <Advice good={false} title="Don’t blame price alone">It is the loudest complaint, but it rarely explains why friends pay late.</Advice>
                </ul>
              </div>
            </div>
          </section>
        </>
      )}

      <section className="bg-inv py-12 text-inv-ink">
        <div className="wrap">
          <h2 className="display h2">How sure are we?</h2>
          <ul className="mt-4 max-w-[75ch] list-disc space-y-3 pl-5 text-[17px]">
            <li>The reviews are real, and you can read each one here.</li>
            <li>An AI sorted them, and a second AI checked what people like and everything about paying back. No person has checked them yet.</li>
            <li>The paying-back patterns come from small numbers of posts, so treat them as hints, not proof. Most don’t say whether anyone paid late.</li>
          </ul>
        </div>
      </section>

      <section className="wrap flex flex-wrap gap-3 pt-14">
        <a href="#/posts" className="btn btn--primary">Read the reviews <ArrowRight size={18} aria-hidden /></a>
        <a href="#/overview" className="btn btn--secondary">See the research details</a>
      </section>
    </>
  );
}
