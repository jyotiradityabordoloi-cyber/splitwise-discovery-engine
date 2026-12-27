import { ArrowRight, Frown, Lightbulb, Meh, Smile, Tag } from 'lucide-react';
import { fmt, useIndex, useSelect, type Post, type ScoreRow } from '../data';
import { NotTagged } from '../components/Bits';
import { Fact } from '../components/Facts';
import { startGuide } from '../components/Guide';
import { Survey } from '../components/Survey';
import { Tile } from '../components/Tile';
import { Unsettled } from '../components/Unsettled';
import { platformPlural } from '../components/PostCard';
import { topicsOf } from '../ask/topics';

// The front page: what we read, then what people say in general, then the 7-day goal, and our conclusion last. Every number is counted from the posts.

const LIKES: Record<string, string> = {
  tracks: 'Keeps track of who owes what', easy: 'Easy to use', trips: 'Great for trips', does_maths: 'Does the maths for you',
  home: 'Good for flatmates and couples', settles: 'Helps people settle up', less_awkward: 'Avoids awkward money talks',
};
// The same reasons as the tag list, in everyday words.
const REASONS: Record<string, string> = {
  unwilling_to_pay: 'A friend avoids paying', awkward_to_ask: 'Asking for the money feels awkward', app_unreliable: 'The app breaks or loses data',
  doubt_numbers: 'The amount looks wrong', cannot_settle_one_bill: 'You can\u2019t mark one bill as paid', split_disagreement: 'People disagree on the split',
  payment_friction: 'Sending the money is a hassle', who_pays_whom_confusion: 'It\u2019s unclear who should pay whom',
};
const LINK: Record<ScoreRow['evidence'], [string, string]> = {
  linked: ['Linked to overdue money', 'bg-bad text-white'], hint: ['Only a hint', 'bg-surface text-ink'], unproven: ['Not proven', 'bg-surface text-ink-2'],
};

// The journey from adding an expense to closing it.
const STEPS: { key: string; title: string; says: string }[] = [
  { key: 'add', title: 'Adding the expense', says: 'People want to log advances and credits, or fix an entry.' },
  { key: 'split', title: 'Agreeing on the split', says: 'People don\u2019t want to pay for what they didn\u2019t eat or use.' },
  { key: 'check_amount', title: 'Checking the amount', says: 'The total doesn\u2019t match what people work out themselves.' },
  { key: 'who_to_pay', title: 'Knowing who to pay', says: 'It isn\u2019t clear who owes whom.' },
  { key: 'ask', title: 'Asking for the money', says: 'Most want the app to remind their friends for them.' },
  { key: 'pay', title: 'Sending the money', says: 'Most want to pay inside the app. In others, the friend just doesn\u2019t pay.' },
  { key: 'mark_paid', title: 'Marking it as paid', says: 'People can\u2019t mark one bill as paid, or worry that anyone can mark it.' },
];

const STAR_FILL: Record<number, string> = { 5: 'bg-star5', 4: 'bg-star4', 3: 'bg-star3', 2: 'bg-star2', 1: 'bg-star1' };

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

function Step({ i, step, list, late, most }: { i: number; step: (typeof STEPS)[number]; list: string[]; late: number; most: number }) {
  const select = useSelect();
  return (
    <li>
      <button type="button" className="row grid w-full cursor-pointer grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 p-4 text-left sm:gap-x-5 sm:px-5 md:grid-cols-[40px_minmax(0,1.4fr)_minmax(0,1fr)_96px]"
        onClick={() => select({ title: step.title, note: 'Posts about this step. Both AIs agreed.', ids: list })}>
        <Tile of={step.key} />
        <span>
          <span className="block text-[18px] font-bold leading-snug">{i}. {step.title}</span>
          <span className="mt-1 block text-[15px] text-ink-2">{step.says}</span>
        </span>
        <span className="text-right md:order-last">
          <span className="block text-[20px] font-bold leading-tight text-accent">{list.length}<span className="sr-only"> posts</span></span>
          {late > 0 && <span className="block text-[14px] text-bad">{late} overdue</span>}
        </span>
        <span className="col-span-full block h-3 rounded-full bg-surface md:col-span-1" aria-hidden>
          <span className="block h-3 rounded-full bg-brand" style={{ width: `${(100 * list.length) / most}%` }} />
        </span>
      </button>
    </li>
  );
}

function Reason({ r, most }: { r: ScoreRow; most: number }) {
  const select = useSelect();
  const [text, look] = r.blocker === 'app_unreliable' && r.evidence === 'unproven' ? ['App fault, not proof', LINK.unproven[1]] : LINK[r.evidence];
  const overdue = r.overdue_ids.length;
  const other = r.late_posts - overdue;
  const title = REASONS[r.blocker] ?? r.label;
  return (
    <li>
      <button type="button" className="row grid w-full cursor-pointer grid-cols-[40px_minmax(0,1fr)] items-center gap-x-4 gap-y-3 p-4 text-left sm:gap-x-5 sm:px-5 md:grid-cols-[40px_minmax(0,1.1fr)_minmax(0,1fr)_210px]"
        onClick={() => select({ title, note: `${r.posts} posts mention this. ${overdue} describe overdue or refused money${other ? `, ${other} more are unsettled for another or unclear reason` : ''}.`, ids: [...r.overdue_ids, ...r.late_ids.filter((i) => !r.overdue_ids.includes(i)), ...r.ids.filter((i) => !r.late_ids.includes(i))] })}>
        <Tile of={r.blocker} />
        <span className="text-[18px] font-bold leading-snug">{title}</span>
        <span className="col-span-full md:col-span-1">
          <span className="block text-[15px] text-ink-2"><b className={overdue ? 'text-bad' : 'text-ink'}>{overdue}</b> of {r.posts} posts describe overdue or refused money{other > 0 && `, ${other} unsettled for another or unclear reason`}</span>
          <span className="mt-1.5 flex h-3 rounded-full" aria-hidden>
            <span className="h-3 bg-owe first:rounded-l-full" style={{ width: `${(100 * overdue) / most}%` }} />
            <span className={`h-3 bg-star2 ${overdue ? '' : 'rounded-l-full'}`} style={{ width: `${(100 * other) / most}%` }} />
            <span className={`h-3 rounded-r-full bg-mid ${r.late_posts ? '' : 'rounded-l-full'}`} style={{ width: `${(100 * (r.posts - r.late_posts)) / most}%` }} />
          </span>
        </span>
        <span className="col-span-full md:col-span-1 md:text-right"><span className={`inline-flex h-7 items-center rounded-md px-2.5 text-[14px] font-bold ${look}`}>{text}</span></span>
      </button>
    </li>
  );
}

/** The conclusion, after the evidence for it. Marked as proposed until the researcher approves it. */
function MainProblem() {
  const { meta } = useIndex();
  const select = useSelect();
  const p = meta.compare?.problem;
  if (!p) return null;
  return (
    <section id="answer" className="wrap">
      <div className="rounded-lg bg-mint p-6 sm:p-10">
        <h2 className="text-[17px] font-bold text-accent">What we discovered: the problem that matters most</h2>
        <p className="display h3 mt-3 max-w-[34ch] sm:text-[30px]">{p.statement}</p>
        <p className="mt-5 max-w-[68ch] text-[17px] text-ink-2">
          Most posts about unsettled money describe a friend who hasn’t paid, or someone who finds it awkward to ask. Many people also say the amount looks wrong, but we haven’t shown that this alone makes anyone pay late.
        </p>
        <p className="mt-4 max-w-[68ch] text-[17px] text-ink-2">
          <button type="button" className="link" onClick={() => select({ title: 'The problem that matters most', note: 'Overdue or refused money, where a friend doesn’t pay or it’s hard to ask.', ids: p.overdue_ids })}>{p.overdue_ids.length} of the {meta.compare!.overdue} overdue posts</button> are about this. In <button type="button" className="link" onClick={() => select({ title: 'Already asked, still not paid', note: 'Overdue posts where the writer had already raised the money. Read by one AI.', ids: p.asked_ids })}>{p.asked_ids.length} of them</button>, the person had already asked and still wasn’t paid. {p.unknown}
        </p>
        <a href="#/opportunities" className="btn btn--secondary mt-6">See why we chose it <ArrowRight size={18} aria-hidden /></a>
        <p className="mt-5 text-[14px] text-ink-2">Drafted by AI from the evidence. {p.decided_by === 'researcher' ? 'The researcher read it and approved it.' : 'The researcher still needs to approve it.'}</p>
      </div>
    </section>
  );
}

export default function Home() {
  const ix = useIndex();
  const select = useSelect();
  const d = ix.detective;
  const { late, opportunities, tagging } = ix.meta;
  const ids = (l: Post[]) => l.map((p) => p.id);
  // Apple's "most helpful" list is picked by votes, so it says nothing about how happy people are overall.
  const ours = ix.posts.filter((p) => (p.platform === 'splitwise' && p.feed !== 'mosthelpful') || p.platform === 'splitwise_android');
  const iphone = ours.filter((p) => p.platform === 'splitwise' && p.rating != null);
  const android = ours.filter((p) => p.platform === 'splitwise_android' && p.rating != null);
  const byStar = [5, 4, 3, 2, 1].map((n) => ({ n, fill: STAR_FILL[n], list: android.filter((p) => p.rating === n) }));
  const moods = [
    { name: 'Unhappy', stars: '1 or 2 stars', Icon: Frown, fill: 'bg-owe', ink: 'text-bad', list: iphone.filter((p) => p.rating! <= 2) },
    { name: 'Mixed', stars: '3 stars', Icon: Meh, fill: 'bg-mid', ink: 'text-muted', list: iphone.filter((p) => p.rating === 3) },
    { name: 'Happy', stars: '4 or 5 stars', Icon: Smile, fill: 'bg-brand', ink: 'text-good', list: iphone.filter((p) => p.rating! >= 4) },
  ];
  const share = (n: number, of: number) => (of ? Math.round((100 * n) / of) : 0);
  const likes = d ? Object.entries(d.likes).map(([key, list]) => ({ key, list })).sort((a, b) => b.list.length - a.list.length).slice(0, 5) : [];
  const named = d ? new Set(Object.values(d.likes).flat()).size : 0;
  if (ix.meta.status !== 'tagged') return <div className="wrap py-16"><h1 className="display h2 mb-8">What do people in India say about splitting bills?</h1><NotTagged what="The findings page" /></div>;

  const reasons = opportunities.scores.filter((r) => r.posts >= 5).sort((a, b) => b.overdue_ids.length - a.overdue_ids.length || b.posts - a.posts);
  const mostPosts = Math.max(...reasons.map((r) => r.posts));
  const withReason = new Set(reasons.flatMap((r) => r.ids)).size;
  const lateIds = new Set(late.overdue_ids);
  const steps = d ? STEPS.map((step) => { const list = d.steps[step.key] ?? []; return { step, list, late: list.filter((i) => lateIds.has(i)).length }; }) : [];
  const withStep = steps.reduce((n, x) => n + x.list.length, 0);
  const need = ix.meta.app_use?.need ?? {};
  const appNeeds = APP_STEPS.map(([key, label]) => ({ label, ids: need[key] ?? [] })).filter((x) => x.ids.length);
  const appTotal = appNeeds.reduce((n, x) => n + x.ids.length, 0);
  const t = topicsOf(ix.posts);
  const paidBack = t.about.find((x) => x.label === 'Paying each other back')!.n;
  const read = [...new Set(ix.posts.map((p) => p.platform))].map((p) => ({ p, list: ix.posts.filter((x) => x.platform === p) })).sort((a, b) => b.list.length - a.list.length);
  const facts: { pic: string; n: number; text: string; title?: string; ids?: string[] }[] = [
    { pic: 'post', n: ix.meta.collection.collected, text: 'public posts collected' },
    { pic: 'add', n: tagging.tagged, text: 'reviews and comments read by AI' },
    { pic: 'price', n: t.all.length, text: 'of those are Splitwise reviews', title: 'Splitwise reviews', ids: t.all },
    { pic: 'pay', n: tagging.relevant, text: 'are about paying each other back', title: 'Posts about paying each other back', ids: ix.posts.filter((p) => p.tags.relevance === 'settling_or_sharing').map((p) => p.id) },
  ];

  return (
    <>
      <section className="facets">
        <div className="wrap grid items-center gap-x-16 gap-y-10 py-10 sm:py-14 lg:min-h-[540px] lg:grid-cols-[minmax(0,1fr)_440px]">
          <div className="text-white">
            <h1 className="display h1 max-w-[20ch]">What do people in India say about splitting bills?</h1>
            <p className="lead mt-4 max-w-[52ch]">We read real reviews and comments to find out what people like, what annoys them, and why shared money comes back late.</p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button type="button" data-guide="replay" className="btn btn--brand" onClick={startGuide}>Show me around</button>
              <a href="#/tour/1" className="btn btn--dark">Read the story in 8 steps <ArrowRight size={18} aria-hidden /></a>
            </div>
            <p className="mt-6 text-[15px] text-inv-muted">A research project. Not made by Splitwise.</p>
          </div>
          <div data-guide="numbers" className="overflow-hidden rounded-lg bg-bg shadow-2xl">
            <h2 className="bg-brand px-5 py-4 font-display text-[18px] font-bold">What we read</h2>
            <dl className="divide-y divide-line">
            {facts.map((f) => (
              <div key={f.text} className="flex items-center gap-4 px-5 py-5">
                <Tile of={f.pic} />
                <dt className="flex-1 text-[17px] leading-snug">{f.text}</dt>
                <dd className="text-[28px] font-bold leading-none text-accent">
                  {f.ids ? <button type="button" className="cursor-pointer underline decoration-2 underline-offset-4" onClick={() => select({ title: f.title!, note: 'Sorted by AI', ids: f.ids! })} aria-label={`${fmt(f.n)} ${f.text}. Read them.`}>{fmt(f.n)}</button> : fmt(f.n)}
                </dd>
              </div>
            ))}
            </dl>
          </div>
        </div>
      </section>

      <section id="read" className="wrap py-14 sm:py-20">
        <h2 className="display h2">Where the posts came from</h2>
        <p className="lead mt-3 max-w-[62ch] text-ink-2">
          We gathered public posts from {ix.meta.collection.sources.length} places. We left out repeats, very short posts, posts from outside India, and posts that show nothing about sharing money. AI read the rest.
        </p>
        <div className="mt-8">
          <div className="card p-5 sm:p-6">
            <div className="grid gap-x-10 gap-y-1 md:grid-cols-2">
              {read.map((x) => <Row key={x.p} title={platformPlural(x.p)} n={x.list.length} of={read[0].list.length} fill="bg-brand" unit="read"
                onClick={() => select({ title: platformPlural(x.p), note: 'Every post the AI read from here', ids: ids(x.list) })} />)}
            </div>
          </div>
        </div>
      </section>

      <section id="ratings" className="border-y border-line bg-surface py-14 sm:py-20">
        <div className="wrap">
          <h2 className="display h2">How do people rate Splitwise?</h2>
          <p className="lead mt-3 max-w-[60ch] text-ink-2">People are split: about half are unhappy, and nearly as many are happy.</p>
        <div className="card mt-8 p-6 sm:p-8">
          <h3 className="display h3">Stars from iPhone users</h3>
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
            <p className="mt-4 px-2 text-[14px] text-muted">{fmt(android.length)} Play Store reviews in total. They also count in the topics below.</p>
          </div>
        </div>
        </div>
      </section>

      <section id="topics" className="py-14 sm:py-20">
        <div className="wrap">
          <h2 className="display h2">What do Splitwise reviews talk about?</h2>
          <p className="lead mt-3 max-w-[62ch] text-ink-2">
            We sorted all {fmt(t.all.length)} Splitwise reviews by their main topic. Price, ads and limits come up most. Only {paidBack} are about people paying each other back.
          </p>
          <div data-guide="topics" className="card mt-8 p-5 sm:p-6">
            <div className="grid gap-x-10 gap-y-2 md:grid-cols-2">
              {t.about.map((x) => <Row key={x.label} title={x.label} n={x.n} of={Math.max(...t.about.map((y) => y.n))} fill="bg-brand" unit="reviews"
                onClick={() => select({ title: x.label, note: 'Splitwise reviews with this main topic, sorted by AI', ids: x.ids! })} />)}
            </div>
          </div>
          <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
            <div id="likes" className="card p-5 sm:p-6">
              <h3 className="display h3 flex items-center gap-2.5"><Smile className="text-good" aria-hidden /> What people like</h3>
              <div className="mt-4 space-y-3">
                {likes.map((x) => <Row key={x.key} title={LIKES[x.key]} n={x.list.length} of={named} fill="bg-brand" unit="reviews"
                  onClick={() => select({ title: LIKES[x.key], note: '4 and 5 star Splitwise reviews', ids: x.list })} />)}
              </div>
              <p className="mt-4 px-2 text-[14px] text-muted">From {fmt(named)} happy reviews that say what they like. One review can name several things.</p>
            </div>
            <div id="annoys" className="card p-5 sm:p-6">
              <h3 className="display h3 flex items-center gap-2.5"><Frown className="text-bad" aria-hidden /> What goes wrong</h3>
              <div className="mt-4 space-y-3">
                {t.annoys.map((x) => <Row key={x.label} title={x.label} n={x.n} of={t.low} fill="bg-owe" unit="reviews"
                  onClick={() => select({ title: x.label, note: '1 and 2 star Splitwise reviews', ids: x.ids! })} />)}
              </div>
              <p className="mt-4 px-2 text-[14px] text-muted">From {fmt(t.low)} reviews with 1 or 2 stars. Rare topics are left out.</p>
            </div>
            <div id="price" className="card p-5 sm:p-6">
              <h3 className="display h3 flex items-center gap-2.5"><Tag className="text-bad" aria-hidden /> A closer look at price, ads and limits</h3>
              <div className="mt-4 space-y-3">
                {t.price.map((x) => <Row key={x.label} title={x.label} n={x.n} of={t.costs} fill="bg-owe" unit="reviews"
                  onClick={() => select({ title: x.label, note: 'Splitwise reviews about price, ads or limits, found by the words they use', ids: x.ids! })} />)}
              </div>
              <p className="mt-4 px-2 text-[14px] text-muted">From {fmt(t.costs)} reviews of any star rating. We grouped them by the words people use, so the counts are approximate. One review can be in several groups.</p>
            </div>
            <div id="wants" className="card p-5 sm:p-6">
              <h3 className="display h3 flex items-center gap-2.5"><Lightbulb className="text-good" aria-hidden /> What people ask for</h3>
              <div className="mt-4 space-y-3">
                {t.wants.map((x) => <Row key={x.label} title={x.label} n={x.n} of={t.asks} fill="bg-brand" unit="reviews"
                  onClick={() => select({ title: x.label, note: 'Splitwise reviews that ask for a feature, found by the words they use', ids: x.ids! })} />)}
              </div>
              <p className="mt-4 px-2 text-[14px] text-muted">From {fmt(t.asks)} reviews that ask for a feature. These are people’s own requests, not our advice. Counts are approximate, and rare requests are left out.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="goal" className="bg-mint py-14 sm:py-20">
        <div className="wrap">
          <h2 className="display h2 max-w-[24ch]">Now the big question: why does the money come back late?</h2>
          <p className="lead mt-3 max-w-[64ch] text-ink-2">
            The goal is for more shared expenses to be fully settled within 7 days. So from here, we look only at the {tagging.relevant} posts about paying each other back, from every source. {late.ids.length} of them describe money that isn’t settled yet.
          </p>
        </div>
      </section>

      {steps.length > 0 && <section id="steps" className="py-14 sm:py-20">
        <div className="wrap">
          <h2 className="display h2 max-w-[26ch]">Where does it go wrong?</h2>
          <p className="lead mt-3 max-w-[62ch] text-ink-2">
            These are the steps from adding an expense to closing it. {withStep} of the {tagging.relevant} posts have a problem or a request at one of them. Select a step to read the posts.
          </p>
          <div data-guide="steps">
          <div className="strip mt-8 flex justify-between rounded-t-lg"><span>Step</span><span>Posts</span></div>
          <ol className="rows rounded-t-none">{steps.map((x, i) => <Step key={x.step.key} i={i + 1} {...x} most={Math.max(...steps.map((y) => y.list.length))} />)}</ol>
          </div>
          <p className="mt-4 max-w-[80ch] text-[15px] text-muted">
            The other {tagging.relevant - withStep} posts don’t point to one step, or the two AIs disagreed. A long bar means many posts, not that the step makes people pay late.
          </p>
          {appNeeds.length > 0 && <div className="card mt-8 p-5 sm:p-8">
            <h3 className="display h3">What app reviews add</h3>
            <p className="mt-2 max-w-[68ch] text-[17px] text-ink-2">
              {fmt(appTotal)} more reviews and comments name a problem or make a request about using an app for shared costs. They don’t describe people paying each other back, so they are not part of the {tagging.relevant}.
            </p>
            <div className="mt-5 grid gap-x-8 gap-y-1 md:grid-cols-2">{appNeeds.map((x) => <Fact key={x.label} label={x.label} ids={x.ids} of={Math.max(...appNeeds.map((y) => y.ids.length))} note="Reviews and comments about the apps. Two AIs agreed." />)}</div>
            <p className="mt-4 px-2 text-[14px] text-muted">Complaints that are only about price, ads or daily limits are not included.</p>
          </div>}
        </div>
      </section>}

      <div className="border-t border-line bg-surface"><Unsettled /></div>

      <section className="py-14 sm:py-20">
        <div className="wrap">
          <h2 className="display h2 max-w-[26ch]">Which problems come with overdue money?</h2>
          <p className="lead mt-3 max-w-[62ch] text-ink-2">
            The goal is to settle expenses within 7 days, so this checks which problems come with overdue money. Only {withReason} posts name one of these problems. Orange is overdue or refused money. Yellow is money that isn’t settled for another or unclear reason, such as an app fault.
          </p>
          <ol className="rows mt-8">{reasons.map((r) => <Reason key={r.blocker} r={r} most={mostPosts} />)}</ol>
          <p className="mt-4 max-w-[80ch] text-[15px] text-muted">
            “A friend avoids paying” describes what happened. It doesn’t tell us why, so we still need to ask. One post can give several reasons. Reasons with fewer than five posts are left out. “Linked” means at least three posts about overdue or refused money from two or more sources. It shows the two
            appear together, not that one causes the other. The opportunities page groups similar reasons, so its counts can be a little higher.
          </p>
          <a href="#/opportunities" className="btn btn--primary mt-6">Compare the opportunities <ArrowRight size={18} aria-hidden /></a>
        </div>
      </section>

      {ix.meta.survey && <section id="survey" className="border-t border-line bg-surface py-14 sm:py-20">
        <div className="wrap">
          <h2 className="display h2">Then we asked people directly</h2>
          <Survey />
        </div>
      </section>}

      <div className="pt-14 sm:pt-20"><MainProblem /></div>

      <section id="ask-next" className="wrap py-14 sm:py-20">
        <h2 className="display h2 max-w-[26ch]">What we need to ask people next</h2>
        <p className="lead mt-3 max-w-[62ch] text-ink-2">
          {late.written_by_ower === 0 ? 'None' : `Only ${late.written_by_ower}`} of the {late.ids.length} posts about unsettled money {late.written_by_ower > 1 ? 'were' : 'was'} written by the person who owes the money.{' '}We need their side to know why people wait.
        </p>
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          {[
            ['The person who is owed', '“I paid for everyone, and I can’t bring it up without looking cheap.”', 'Seen in a few posts, mostly from Reddit.', 'When a friend owes you money, what do you do?'],
            ['The person who owes', '“I’m not sure this amount is right, so I’ll leave it for later.”', 'This is our guess. No post shows it yet.', 'Think of the last time you owed a friend. What happened before you paid?'],
          ].map(([who, belief, basis, ask]) => (
            <article key={who} className="card p-6 sm:p-8">
              <h3 className="display h3">{who}</h3>
              <p className="mt-4 text-[18px] leading-relaxed">{belief}</p>
              <p className="mt-2 text-[15px] text-muted">Our words, not a real quote. {basis}</p>
              <p className="mt-5 border-t border-line pt-4 text-[16px] text-ink-2"><b className="text-ink">We’ll ask:</b> {ask}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-inv py-12 text-inv-ink">
        <div className="wrap">
          <h2 className="display h2">How sure are we?</h2>
          <ul className="mt-4 max-w-[75ch] list-disc space-y-3 pl-5 text-[17px]">
            <li>The reviews are real, and you can read them here.</li>
            <li>AI sorted them. A second AI checked the posts about paying back, and the researcher read {ix.meta.human_check?.main ?? 0} of the {late.ids.length} unsettled ones. Most labels haven’t been checked by a person.</li>
            <li>“Not settled” doesn’t always mean late. Only {late.overdue_ids.length} of the {late.ids.length} posts describe overdue or refused money, and an app fault is not proof that anyone paid late.</li>
            <li>Only {late.over_7_ids.length} posts clearly passed 7 days.</li>
            <li>{late.no_speed} of the {tagging.relevant} posts about paying back don’t say how long it took, and only {late.fast_ids.length} describe paying quickly. Treat these findings as leads, not proof.</li>
          </ul>
        </div>
      </section>


      <section className="wrap flex flex-wrap gap-3 pt-14">
        <a href="#/opportunities" className="btn btn--primary">Compare the opportunities <ArrowRight size={18} aria-hidden /></a>
        <a href="#/questions" className="btn btn--secondary">See the nine questions <ArrowRight size={18} aria-hidden /></a>
        <a href="#/method" className="btn btn--secondary">How it works, and the AI evidence log</a>
      </section>
    </>
  );
}
