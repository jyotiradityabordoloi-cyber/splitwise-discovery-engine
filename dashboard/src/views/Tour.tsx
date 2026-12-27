import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { fmt, useIndex, useSelect, type Area } from '../data';
import { StrengthTag } from '../components/Facts';
import { platformName } from '../components/PostCard';

// A guided walk through Part 1. Each step answers one line of the brief, shown at the top. Counts come from the exported data. Problems only, no solutions.

type Call = 'late' | 'counts' | 'out';
const CALLS: [Call, string][] = [['late', 'It counts: money is overdue'], ['counts', 'It counts, but nothing is overdue'], ['out', 'Leave it out']];
/** Real posts, with what each AI said (data/tagged/tags_gemini.jsonl and tags_confirmed.jsonl). */
const JUDGE: { id: string; call: Call; first: string; second: string; so: string }[] = [
  { id: 'mn_37eab2b98c', call: 'late', first: 'Money is overdue, and asking feels awkward.', second: 'The same.', so: 'Both agree, so it counts.' },
  { id: 'as_splitwise_aaea6868d2', call: 'counts', first: 'The amount looks wrong.', second: 'The same. Nobody is described as late.', so: 'Both agree, so it counts as a problem with the amount, not as overdue money.' },
  { id: 'as_google_pay_2b2b24f19e', call: 'out', first: 'A friend is avoiding payment.', second: 'This is about borrowing money, not sharing a cost.', so: 'They disagree, so it’s left out.' },
  { id: 'as_splitwise_80c1d3a18a', call: 'out', first: 'Money isn’t settled, and asking feels awkward.', second: 'This is about the app, not about paying a friend back.', so: 'They disagree, so it’s left out.' },
];
const pct = (n: number, d: number) => Math.round((100 * n) / Math.max(1, d));

function Bar({ label, value, width, fill = 'bg-brand' }: { label: string; value: string; width: number; fill?: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 text-[16px]"><span>{label}</span><b className="shrink-0">{value}</b></div>
      <div className="mt-1.5 h-3 rounded-full bg-surface" aria-hidden><div className={`h-3 rounded-full ${fill}`} style={{ width: `${Math.max(width, 0.6)}%` }} /></div>
    </div>
  );
}

function Goal() {
  return (
    <>
      <p className="lead max-w-[62ch] text-ink-2">Friends come back from a trip. One paid for the stay, another for the cab. Everyone can see who owes what, but some of the money still takes weeks or months to come back.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="card p-6"><h2 className="display h3">What “fully settled” means</h2><p className="mt-2 text-[17px] text-ink-2">Everyone has paid their share, inside the app or outside it and then recorded. If one person hasn’t paid, the expense is still open.</p></div>
        <div className="card p-6"><h2 className="display h3">What we had to find</h2><p className="mt-2 text-[17px] text-ink-2">The brief doesn’t say what the user problem is. So we built an AI engine to look for it in public posts. This tour shows how it works and what it found.</p></div>
      </div>
    </>
  );
}

function Gather() {
  const { meta: m } = useIndex();
  const c = m.collection;
  const all = c.collected;
  return (
    <div className="grid gap-x-14 gap-y-10 lg:grid-cols-2">
      <div>
        <h2 className="display h3">From every post to the ones that matter</h2>
        <div className="mt-5 space-y-5">
          <Bar label="Collected" value={fmt(all)} width={100} />
          <Bar label="Left after cleaning" value={fmt(c.after_cleaning)} width={pct(c.after_cleaning, all)} />
          <Bar label="Read by AI" value={fmt(m.tagging.tagged)} width={pct(m.tagging.tagged, all)} />
          <Bar label="About sharing costs or paying back" value={fmt(m.tagging.relevant)} width={pct(m.tagging.relevant, all)} />
          <Bar label="Money not settled yet" value={fmt(m.late.ids.length)} width={0} fill="bg-owe" />
        </div>
        <p className="mt-5 text-[16px] text-ink-2">We removed repeats and personal details, and set aside posts from outside India. A post never has to say “India”. We judge by its source.</p>
      </div>
      <div>
        <h2 className="display h3">Where they came from</h2>
        <table className="mt-4 w-full text-left text-[15px]">
          <thead><tr className="border-b border-line-strong text-[14px] text-muted"><th className="py-2 pr-3 font-medium">Source</th><th className="py-2 pr-3 text-right font-medium">Collected</th><th className="py-2 text-right font-medium">About paying back</th></tr></thead>
          <tbody>{c.sources.map((s) => <tr key={s.platform} className="border-b border-line"><th scope="row" className="py-1.5 pr-3 font-normal">{s.name}</th><td className="py-1.5 pr-3 text-right">{fmt(s.collected)}</td><td className="py-1.5 text-right">{s.about_settling}</td></tr>)}</tbody>
        </table>
        <p className="mt-4 text-[16px] text-ink-2">App Store reviews come from Apple’s public feed, and YouTube comments from its official API. Play Store, Reddit and social posts were copied by hand.</p>
      </div>
    </div>
  );
}

function Judge({ picks, onPick }: { picks: Record<string, Call>; onPick: (id: string, c: Call) => void }) {
  const ix = useIndex();
  const [at, setAt] = useState(0);
  const reply = useRef<HTMLDivElement>(null);
  const j = JUDGE[at];
  // On a phone the reply sits below the buttons, so bring it into view.
  const pick = (c: Call) => { onPick(j.id, c); if (innerWidth < 1024) requestAnimationFrame(() => reply.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })); };
  const post = ix.byId.get(j.id);
  const mine = picks[j.id];
  const f = ix.meta.compare?.funnel;
  if (!post) return null;
  return (
    <>
      <p className="lead max-w-[62ch] text-ink-2">One AI finds posts that seem to be about paying a friend back. A second AI reads those without seeing the first answer. Try it yourself before you see what they said.</p>
      <div data-guide="judge" className="card mt-6 p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 text-[15px] text-muted"><span>{platformName(post.platform)}</span><span>Post {at + 1} of {JUDGE.length}</span></div>
        <div className="mt-3 grid gap-x-12 gap-y-6 lg:grid-cols-2">
          <div>
            <blockquote className="text-[20px] leading-relaxed">“{post.text}”</blockquote>
            <h2 className="mt-5 text-[17px] font-bold">Is this about paying a friend back for a shared cost?</h2>
            <div className="mt-3 flex flex-col items-start gap-2">
              {CALLS.map(([c, text]) => <button key={c} type="button" aria-pressed={mine === c} onClick={() => pick(c)} className={`btn btn--secondary px-5 ${mine === c ? 'border-ink bg-surface font-bold' : ''}`}>{text}</button>)}
            </div>
          </div>
          <div ref={reply} aria-live="polite" className="rounded-lg bg-surface p-5 sm:p-6">
            {!mine ? <p className="text-[17px] text-ink-2">Choose an answer to see what the two AIs said.</p> : (
              <div key={j.id} className="enter">
                <p className="text-[18px] font-bold">{mine === j.call ? 'You reached the same decision.' : `Our engine decided: ${CALLS.find(([c]) => c === j.call)![1].toLowerCase()}.`}</p>
                <dl className="mt-3 space-y-3 text-[16px]">
                  <div><dt className="text-[15px] text-muted">First AI (Gemini)</dt><dd>{j.first}</dd></div>
                  <div><dt className="text-[15px] text-muted">Second AI (Claude)</dt><dd>{j.second}</dd></div>
                  <div><dt className="text-[15px] text-muted">Result</dt><dd className="font-bold">{j.so}</dd></div>
                </dl>
                {mine !== j.call && <p className="mt-3 text-[15px] text-ink-2">You could be right. Some posts are hard to call, and the AIs make mistakes too.</p>}
                {at < JUDGE.length - 1 && <button type="button" className="btn btn--primary btn--small mt-4" onClick={() => { setAt(at + 1); if (innerWidth < 1024) document.querySelector('[data-guide="judge"]')?.scrollIntoView({ block: 'start' }); }}>Try the next post</button>}
              </div>
            )}
          </div>
        </div>
        <div className="mt-6 flex gap-2">
          {JUDGE.map((x, i) => <button key={x.id} type="button" aria-label={`Post ${i + 1}`} aria-current={i === at || undefined} onClick={() => setAt(i)} className={`h-11 w-11 rounded-full border text-[15px] font-bold ${i === at ? 'border-ink bg-ink text-white' : picks[x.id] ? 'border-line-strong bg-surface' : 'border-line-strong'}`}>{i + 1}</button>)}
        </div>
      </div>
      <p className="mt-4 max-w-[80ch] text-[16px] text-ink-2">{f && <>The first AI marked {fmt(f.first_ai)} posts. After the checks, {fmt(f.both)} were left. </>}The AI ran earlier, and this site shows its saved answers.</p>
    </>
  );
}

function Themes() {
  const ix = useIndex();
  const select = useSelect();
  const o = ix.meta.compare!;
  const t = o.trace;
  const area = o.areas.find((a) => a.title === t.area_title)!;
  const post = ix.byId.get(t.id);
  const [shown, setShown] = useState(1);
  const steps: [string, ReactNode][] = [
    ['A person writes a review', <>“{t.quote}” <span className="text-muted">{post && platformName(post.platform)}</span></>],
    ['Both AIs give it the same reason', <><b>{t.blockers.map((b) => ix.label('blockers', b)).join(', ')}</b>. A script checks that the quote is really in the post.</>],
    ['Similar posts become a theme', <>It joins {area.ids.length - 1} others under <button type="button" className="link" onClick={() => select({ title: area.title, note: 'Posts about paying back. Both AIs agreed.', ids: area.ids })}>“{area.title}”</button>.</>],
    ['We compare the theme with the goal', <>{area.overdue_ids.length || 'None'} of the {area.ids.length} posts {area.overdue_ids.length === 1 ? 'describes' : 'describe'} overdue money.</>],
    ['That gives us an insight', <b key="i">Many people say the amount looks wrong, but we can’t say it makes anyone pay late.</b>],
  ];
  return (
    <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div>
        <h2 className="display h3">Follow one post to an insight</h2>
        <ol className="mt-5 border-l-2 border-line-strong" aria-live="polite">
          {steps.slice(0, shown).map(([title, body], i) => (
            <li key={title} className="enter relative pb-6 pl-7 last:pb-0">
              <span className={`absolute -left-[9px] top-1.5 h-4 w-4 rounded-full border-2 border-bg ${i === steps.length - 1 ? 'bg-accent' : 'bg-line-strong'}`} aria-hidden />
              <h3 className="text-[18px] font-bold">{title}</h3>
              <p className="mt-1 text-[17px] text-ink-2">{body}</p>
            </li>
          ))}
        </ol>
        {shown < steps.length && <button type="button" className="btn btn--secondary mt-6" onClick={() => setShown(shown + 1)}>What happens next?</button>}
      </div>
      <div className="card self-start p-6">
        <h2 className="display h3">How the themes were found</h2>
        <p className="mt-2 text-[16px] text-ink-2">We started with a list of possible reasons, such as “awkward to ask”. Then the AI looked for themes the list had missed. It suggested {ix.meta.themes.length}:</p>
        <ul className="mt-4 space-y-4">{ix.meta.themes.map((x) => <li key={x.name} className="border-t border-line pt-3"><p className="text-[16px] font-bold leading-snug">{x.name}</p><p className="mt-1 text-[15px] text-ink-2">{x.decision}. {x.why}</p></li>)}</ul>
        <p className="mt-4 text-[14px] text-muted">AI proposed these decisions. {ix.meta.themes.every((x) => x.decided_by === 'researcher') ? 'The researcher read and approved them.' : 'The researcher still needs to approve them.'}</p>
      </div>
    </div>
  );
}

function Nine() {
  const { meta } = useIndex();
  const select = useSelect();
  const [at, setAt] = useState(0);
  const q = meta.brief[at];
  const weak = meta.brief.filter((x) => x.strength === 'weak').length;
  return (
    <>
      <p className="lead max-w-[62ch] text-ink-2">Pick a question. Each answer says how strong the evidence is. On {weak} of the {meta.brief.length}, it’s weak, and we say so.</p>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <ol className="grid grid-cols-5 gap-2 sm:grid-cols-9 lg:grid-cols-1 lg:gap-1">
          {meta.brief.map((x, i) => (
            <li key={x.id}><button type="button" aria-label={`Question ${i + 1}: ${x.question}`} aria-pressed={i === at} onClick={() => setAt(i)}
              className={`min-h-11 w-full rounded-md border px-2 text-center text-[16px] leading-snug transition-colors lg:px-4 lg:py-2 lg:text-left ${i === at ? 'border-ink bg-surface font-bold' : 'border-line hover:bg-surface lg:border-transparent'}`}>{i + 1}<span className="hidden lg:inline">. {x.question}</span></button></li>
          ))}
        </ol>
        <div className="card self-start p-5 sm:p-7" aria-live="polite">
          <h2 className="display h3">{q.question}</h2>
          <div className="mt-3"><StrengthTag level={q.strength} /></div>
          <p className="mt-4 text-[17px]">{q.answer}</p>
          <p className="mt-4 text-[16px] text-ink-2"><b className="text-ink">Still unknown:</b> {q.unknown}</p>
          <p className="mt-4 text-[15px] text-ink-2">What the posts mention: {q.facts.map((f, i) => <span key={f.label}>{i > 0 && ', '}<button type="button" className="link" onClick={() => select({ title: f.label, note: q.question, ids: f.ids })}>{f.label.toLowerCase()} ({f.ids.length})</button></span>)}</p>
        </div>
      </div>
    </>
  );
}

function Missing() {
  const { meta: m } = useIndex();
  const select = useSelect();
  const areas = m.compare!.areas;
  const rest = m.tagging.relevant - m.late.ids.length - m.late.fast_ids.length;
  const two = ['trust', 'avoid'].map((id) => areas.find((a) => a.id === id)!);
  const share = ([n, of]: [number, number]) => pct(n, of);
  const top = Math.max(...two.flatMap((a) => [share(a.in_complaints), share(a.in_others)]));
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="card p-6 sm:p-8">
        <h2 className="display h3">People who complain are too loud</h2>
        <p className="mt-2 text-[16px] text-ink-2">So we check whether a problem also comes up when people aren’t complaining.</p>
        {two.map((a) => (
          <div key={a.id} className="mt-6 space-y-3">
            <h3 className="text-[17px] font-bold">{a.title}</h3>
            <Bar label="In complaints" value={`${share(a.in_complaints)}%`} width={(100 * share(a.in_complaints)) / top} fill="bg-star2" />
            <Bar label="In other posts" value={`${share(a.in_others)}%`} width={(100 * share(a.in_others)) / top} />
          </div>
        ))}
        <p className="mt-6 text-[16px]">“{two[0].title}” mostly comes from complaints, so it may look bigger online than it is.</p>
        <p className="mt-2 text-[16px] text-ink-2">We also give every source an equal say, so one busy source can’t decide the result.</p>
      </div>
      <div className="card p-6 sm:p-8">
        <h2 className="display h3">People who settle quietly are missing</h2>
        <p className="mt-2 text-[16px] text-ink-2">Here is what the {m.tagging.relevant} posts about paying back say about timing.</p>
        <div className="mt-6 space-y-5">
          <Bar label="Don’t say how long it took" value={fmt(rest)} width={pct(rest, m.tagging.relevant)} fill="bg-line-strong" />
          <Bar label="Money isn’t settled yet" value={fmt(m.late.ids.length)} width={pct(m.late.ids.length, m.tagging.relevant)} fill="bg-owe" />
          <Bar label="Paid within about a week" value={fmt(m.late.fast_ids.length)} width={pct(m.late.fast_ids.length, m.tagging.relevant)} />
        </div>
        <p className="mt-6 text-[16px]">Only <button type="button" className="link" onClick={() => select({ title: 'Paid within about a week', note: 'Both AIs agreed.', ids: m.late.fast_ids })}>{m.late.fast_ids.length} posts</button> describe paying quickly. That doesn’t mean it’s rare. People don’t post when it goes well.</p>
        <p className="mt-2 text-[16px] text-ink-2">So we never say what percentage of expenses is late. {m.survey ? `Our survey reached quick payers too: ${m.survey.in_time} of ${m.survey.shared} said everyone paid within 7 days. That group is too small to stand for all users.` : 'Our survey asks quick payers too, but it has no answers to show yet.'}</p>
      </div>
    </div>
  );
}

function Problems() {
  const { meta: m } = useIndex();
  const select = useSelect();
  const [by, setBy] = useState<'posts' | 'late'>('posts');
  const areas = [...m.compare!.areas].sort((a, b) => (by === 'late' ? b.overdue_ids.length - a.overdue_ids.length : 0) || b.ids.length - a.ids.length);
  const most = Math.max(...areas.map((a) => a.ids.length));
  const loud = [...areas].sort((a, b) => b.ids.length - a.ids.length)[0];
  const linked = [...areas].sort((a, b) => b.overdue_ids.length - a.overdue_ids.length)[0];
  return (
    <>
      <p className="lead max-w-[66ch] text-ink-2">We found {areas.length} problems. Sort them both ways, and the top one changes. The orange part is posts about overdue money.</p>
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Sort the problems">
        {([['posts', 'Most posts'], ['late', 'Most about overdue money']] as const).map(([k, text]) => <button key={k} type="button" aria-pressed={by === k} onClick={() => setBy(k)} className={`btn ${by === k ? 'btn--primary' : 'btn--secondary'}`}>{text}</button>)}
      </div>
      <ol className="mt-5 grid gap-x-12 gap-y-1 lg:grid-flow-col lg:grid-cols-2 lg:grid-rows-6">
        {areas.map((a: Area, i) => (
          <li key={a.id}>
            <button type="button" onClick={() => select({ title: a.title, note: 'Posts about paying back. Both AIs agreed. Overdue posts come first.', ids: a.ids })} className="block min-h-11 w-full rounded-md p-2 text-left transition-colors hover:bg-surface">
              <span className="flex items-baseline justify-between gap-4"><span className="text-[17px] font-bold leading-snug">{i + 1}. {a.title}</span><span className="shrink-0 text-[15px] text-ink-2">{a.ids.length} {a.ids.length === 1 ? 'post' : 'posts'}{a.overdue_ids.length > 0 && <b className="text-ink">, {a.overdue_ids.length} overdue</b>}</span></span>
              <span className="mt-1.5 block h-3 rounded-full bg-surface" aria-hidden><span className="flex h-3 overflow-hidden rounded-full bg-line-strong" style={{ width: `${(100 * a.ids.length) / most}%` }}><span className="block h-3 bg-owe" style={{ width: `${(100 * a.overdue_ids.length) / a.ids.length}%` }} /></span></span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-5 max-w-[80ch] text-[17px]"><b>What this shows:</b> “{loud.title}” has the most posts, but {loud.overdue_ids.length || 'none'} of them {loud.overdue_ids.length === 1 ? 'is' : 'are'} about overdue money. “{linked.title}” has fewer posts, but {linked.overdue_ids.length} of its {linked.ids.length} are.</p>
      <p className="mt-2 max-w-[80ch] text-[15px] text-muted">One post can count for several problems. This shows which problems appear with overdue money, not which ones cause it.</p>
    </>
  );
}

function Answer() {
  const { meta: m } = useIndex();
  const select = useSelect();
  const o = m.compare!;
  const p = o.problem;
  const h = m.human_check;
  const topic = m.validation?.results.find((r) => r.field === 'relevance');
  const { quotes } = m.checks;
  return (
    <>
      <div className="rounded-lg bg-mint p-6 sm:p-10">
        <p className="display max-w-[34ch] text-[24px] leading-tight sm:text-[32px]">{p.statement}</p>
        <p className="mt-4 max-w-[70ch] text-[17px] text-ink-2"><button type="button" className="link" onClick={() => select({ title: 'The problem that matters most', note: 'Overdue or refused money, where a friend doesn’t pay or it’s hard to ask.', ids: p.overdue_ids })}>{p.overdue_ids.length} of the {o.overdue} overdue posts</button> are about this. {p.decided_by === 'researcher' ? 'AI drafted this statement, and the researcher approved it.' : 'AI proposed this statement.'}</p>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="card p-6 sm:p-8">
          <h2 className="display h3">How we checked it</h2>
          <ul className="mt-4 space-y-3 text-[16px]">
            {topic && <li><b>Two AIs:</b> on {topic.n} test posts, they agreed on the topic {Math.round(100 * topic.agreement)}% of the time. Our target was {Math.round(100 * m.validation!.targets.agreement)}%, so we only count posts where both agree.</li>}
            <li><b>Quotes:</b> {pct(quotes.found, quotes.found + quotes.not_found)}% of the AI’s quotes matched the post word for word. We hide the rest.</li>
            {h && <li><b>A person:</b> the researcher read {h.late_seen} of the {o.overdue} overdue posts without seeing the AI’s answers, and agreed on {h.late_agreed}. They also counted {h.off_topic_seen - h.off_topic_caught} of the {h.off_topic_seen} posts the AIs had rejected.</li>}
          </ul>
        </div>
        <div className="card p-6 sm:p-8">
          <h2 className="display h3">What we still don’t know</h2>
          <ul className="mt-4 space-y-3 text-[16px]">
            <li><b>Why the other person waits.</b> Only {m.late.written_by_ower} of the {m.late.ids.length} posts about unsettled money {m.late.written_by_ower === 1 ? 'was' : 'were'} written by someone who owes.</li>
            <li><b>If asking helps.</b> In {p.asked_ids.length} of the {o.overdue} overdue posts, the person had already asked and still wasn’t paid.</li>
            <li><b>How often it happens.</b> Posts show what goes wrong, not how common it is. Our survey is a small start, but it can’t show that either.</li>
          </ul>
        </div>
      </div>
    </>
  );
}

const STEPS: { short: string; title: string; brief: string; more?: [string, string] }[] = [
  { short: 'Goal', title: 'Why do some shared expenses stay open?', brief: 'Increase the percentage of shared expenses that are fully settled within 7 days of being added.' },
  { short: 'Gather', title: 'What did we collect?', brief: 'Use only sources you are permitted to access.', more: ['How it works', 'method'] },
  { short: 'Analyse', title: 'You be the judge', brief: 'Demonstrate how your workflow gathers and analyzes data.', more: ['How it works', 'method'] },
  { short: 'Themes', title: 'How does a post become an insight?', brief: 'How themes are identified, how insights are generated.', more: ['How it works', 'method'] },
  { short: 'Questions', title: 'What did the nine questions tell us?', brief: 'Your discovery engine should help answer questions such as…', more: ['The nine questions page', 'questions'] },
  { short: 'Bias', title: 'Who aren’t we hearing?', brief: 'Public posts over-represent people with something to complain about, and expenses that settle quietly leave no trace.', more: ['Whose side are we hearing?', 'people'] },
  { short: 'Compare', title: 'Which problem is tied to late money?', brief: 'Identify, quantify where possible, and compare potential opportunity areas.', more: ['Compare every problem in detail', 'opportunities'] },
  { short: 'Answer', title: 'What did we find, and can you trust it?', brief: 'You are not being given the underlying user problem. Your task is to discover it.', more: ['See every quality check', 'method'] },
];

export default function Tour({ param }: { param: string }) {
  const { meta } = useIndex();
  const n = Math.min(STEPS.length, Math.max(1, Number.parseInt(param, 10) || 1));
  const [picks, setPicks] = useState<Record<string, Call>>({});
  const head = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    head.current?.focus({ preventScroll: true });
  }, [n]);
  if (meta.status !== 'tagged' || !meta.compare) return <div className="wrap py-16"><p className="card p-6 text-[17px]">The tour needs the finished analysis. Refresh the page to try again.</p></div>;
  const s = STEPS[n - 1];
  const body = [<Goal />, <Gather />, <Judge picks={picks} onPick={(id, c) => setPicks({ ...picks, [id]: c })} />, <Themes />, <Nine />, <Missing />, <Problems />, <Answer />][n - 1];
  return (
    <div className="wrap pb-4 pt-6 sm:pt-8">
      <nav aria-label="Tour steps">
        <div className="flex items-center justify-between gap-4 text-[15px] text-muted"><span>Step {n} of {STEPS.length}</span><a className="link" href="#/home">Leave the tour</a></div>
        <ol className="mt-2 flex gap-1.5 sm:gap-2">
          {STEPS.map((x, i) => (
            <li key={x.short} className="flex-1">
              <a href={`#/tour/${i + 1}`} aria-label={`Step ${i + 1}: ${x.short}`} aria-current={i + 1 === n ? 'step' : undefined} className="block py-2">
                <span className={`block h-1.5 rounded-full ${i < n ? 'bg-brand' : 'bg-line'}`} />
                <span className={`mt-1.5 hidden text-[14px] md:block ${i + 1 === n ? 'font-bold text-ink' : 'text-muted'}`}>{x.short}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div key={n} className="enter pb-10 pt-6 sm:pt-8">
        <p className="max-w-[80ch] text-[15px] text-ink-2"><b className="text-accent">The brief says:</b> “{s.brief}”</p>
        <h1 ref={head} tabIndex={-1} className="display h2 mb-6 mt-3 max-w-[26ch] outline-none">{s.title}</h1>
        {body}
        {s.more && <p className="mt-6 text-[16px]"><a className="link" href={`#/${s.more[1]}`}>{s.more[0]}</a></p>}
      </div>
      <div className="sticky bottom-0 z-10 -mx-[var(--gut)] flex items-center justify-between gap-4 border-t border-line bg-bg px-[var(--gut)] py-3">
        {n > 1 ? <a className="btn btn--secondary" href={`#/tour/${n - 1}`}><ArrowLeft size={18} aria-hidden /> Back</a> : <span />}
        {n < STEPS.length ? <a className="btn btn--primary" href={`#/tour/${n + 1}`}><span>Next<span className="hidden sm:inline">: {STEPS[n].short.toLowerCase()}</span></span> <ArrowRight size={18} aria-hidden /></a>
          : <a className="btn btn--primary" href="#/home">Explore the full site <ArrowRight size={18} aria-hidden /></a>}
      </div>
    </div>
  );
}
