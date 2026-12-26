import { ChevronDown } from 'lucide-react';
import { useIndex, useSelect, type Area, type Compare, type Stands } from '../data';
import { PageTop } from '../components/Shell';
import { Tile } from '../components/Tile';
import { platformName } from '../components/PostCard';

// The core of the project: every opportunity area against the 7-day goal, measured three ways. It compares problems and never proposes a solution. No single score. The main problem is a stated judgement, shown with its reasons and what would change it.

export const STANDS: Record<Stands, [string, string]> = {
  linked: ['Linked to overdue money', 'bg-bad text-white'], lead: ['Only a hint', 'bg-star2 text-ink'], common: ['Common, link not shown', 'bg-star2 text-ink'],
  narrow: ['Many comments, few places', 'bg-surface text-ink'], small: ['Small, link not shown', 'bg-surface text-ink'], few: ['Too few posts', 'bg-surface text-ink-2'],
};
const LINK = { linked: 'Linked', hint: 'A hint', none: 'Not shown' };
const pct = (n: number) => `${Math.round(100 * n)}%`;

function Cell({ label, children, className = '' }: { label: string; children: React.ReactNode; className?: string }) {
  return <span className={`block text-[15px] ${className}`}><span className="block text-[13px] text-muted lg:hidden">{label}</span>{children}</span>;
}

const GRID = 'lg:grid-cols-[minmax(0,1.6fr)_minmax(0,0.85fr)_minmax(0,1fr)_64px_215px_20px]';

/** What an evaluator should doubt about this area, in plain words. Every line is counted by the engine. */
function Solid({ a }: { a: Area }) {
  const ix = useIndex();
  const known = Object.entries(a.groups).filter(([g]) => !['unknown', 'multiple'].includes(g));
  const silent = a.ids.length - known.reduce((n, [, k]) => n + k, 0);
  const breaks = Object.entries(a.link_without).filter(([, l]) => l !== a.link).map(([p]) => platformName(p).split(',')[0]);
  const rows: [string, string][] = [
    ['Say it held up payment', a.say_delay.length ? `${a.say_delay.length} of ${a.ids.length}. The rest only show the problem.` : `None of the ${a.ids.length}. They only show the problem.`],
    ...(a.ai_agree ? [['Did the second AI agree?', `${a.ai_agree[0]} of ${a.ai_agree[1]} times.${a.ai_agree[0] / Math.max(1, a.ai_agree[1]) < 0.5 ? ' That’s low, so treat this area with care.' : ''}`] as [string, string]] : []),
    ['If we had drawn other posts', `Its share could be ${pct(a.range[0])} to ${pct(a.range[1])}.`],
    ...(a.link !== 'none' ? [['If we remove one source', breaks.length ? `The link to overdue money disappears without the ${breaks.join(' or ')}s.` : 'The link to overdue money still holds, whichever one we remove.'] as [string, string]] : []),
    ['Who it’s about', `${known.length ? `${known.map(([g, k]) => `${ix.label('group_type', g)} ${k}`).join(', ')}. ` : ''}${silent ? `${silent} don’t say.` : ''}`],
    ['Written by someone who owes', a.by_ower ? `${a.by_ower} of ${a.ids.length}.` : `None of the ${a.ids.length}, so we don’t hear that side.`],
  ];
  return (
    <div className="mt-5 border-t border-line pt-4">
      <h3 className="text-[16px] font-bold">How solid is it?</h3>
      <dl className="mt-2 grid gap-x-10 gap-y-3 text-[15px] md:grid-cols-2">{rows.map(([t, d]) => <div key={t}><dt className="text-muted">{t}</dt><dd>{d}</dd></div>)}</dl>
    </div>
  );
}

function MainProblem({ o }: { o: Compare }) {
  const select = useSelect();
  const p = o.problem;
  const rival = o.areas.find((a) => a.id === p.runner_up)!;
  const crowd = o.areas.find((a) => a.id === 'split')!;
  return (
    <section data-guide="answer" className="mt-16">
      <h2 className="display h2">Our answer</h2>
      <div className="mt-6 rounded-lg bg-mint p-6 sm:p-10">
        <p className="display h3 max-w-[36ch] sm:text-[28px]">{p.statement}</p>
        <div className="mt-8 grid gap-x-12 gap-y-7 text-[17px] text-ink-2 md:grid-cols-2">
          <div><h3 className="font-bold text-ink">Why this one</h3>
            <p className="mt-1">Our goal is about money that isn’t paid back in time. <button type="button" className="link" onClick={() => select({ title: 'The problem that matters most', note: 'Overdue or refused money, where a friend doesn’t pay or it’s hard to ask.', ids: p.overdue_ids })}>{p.overdue_ids.length} of the {o.overdue} overdue posts</button> are about this. The link between a friend not paying and overdue money holds whichever source we remove.</p></div>
          <div><h3 className="font-bold text-ink">Why not the others</h3>
            <p className="mt-1">“{rival.title}” is more common, but {rival.overdue_ids.length ? `only ${rival.overdue_ids.length}` : 'none'} of its {rival.ids.length} posts mention overdue money, and {rival.in_complaints[0]} of them are complaints. “{crowd.title}” has the most posts, but from only {crowd.threads} places.</p></div>
          <div><h3 className="font-bold text-ink">What we don’t know</h3><p className="mt-1">{p.unknown} In <button type="button" className="link" onClick={() => select({ title: 'Already asked, still not paid', note: 'Overdue posts where the writer had already raised the money. Read by one AI.', ids: p.asked_ids })}>{p.asked_ids.length} of the {o.overdue} posts</button>, the person had already asked and still wasn’t paid, so asking isn’t the whole story. Our guess: {p.guess.charAt(0).toLowerCase() + p.guess.slice(1)}</p></div>
          <div><h3 className="font-bold text-ink">What would change our mind</h3><p className="mt-1">{p.change_mind}</p></div>
        </div>
        <p className="mt-7 border-t border-line-strong pt-4 text-[15px] text-ink-2">
          Overdue posts are partly about this by definition, so the count shows it matters for our goal, not why it happens.
          {p.decided_by === 'researcher' ? ' AI drafted this from the evidence, and the researcher approved it.' : ' This was proposed by AI, and the researcher still needs to approve it.'}
        </p>
      </div>
    </section>
  );
}

const MAIN = ['trust', 'avoid', 'ask', 'split'];

/** The brief warns that public posts over-represent complaints, so each problem is compared in complaints and in everything else. */
function Complaints({ areas }: { areas: Area[] }) {
  const list = MAIN.map((id) => areas.find((a) => a.id === id)!);
  const share = ([n, of]: [number, number]) => n / Math.max(1, of);
  const top = Math.max(...list.flatMap((a) => [share(a.in_complaints), share(a.in_others)]));
  const [trust] = list;
  return (
    <section data-guide="bias" className="mt-16">
      <h2 className="display h2">Do only unhappy people say it?</h2>
      <p className="mt-3 max-w-[70ch] text-[17px] text-ink-2">
        Unhappy people post more. So we compared the {trust.in_complaints[1]} complaints with the {trust.in_others[1]} other posts about paying back.
        “{trust.title}” comes up in {pct(share(trust.in_complaints))} of complaints but only {pct(share(trust.in_others))} of the rest, so it may look bigger online than it is.
      </p>
      <ul className="card mt-6 divide-y divide-line px-5 sm:px-7">
        {list.map((a) => (
          <li key={a.id} className="grid gap-x-8 gap-y-3 py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:items-center">
            <h3 className="text-[17px] font-bold leading-snug">{a.title}</h3>
            <dl className="space-y-2 text-[15px]">
              {([['Complaints', a.in_complaints, 'bg-star2'], ['Other posts', a.in_others, 'bg-brand']] as const).map(([name, v, fill]) => (
                <div key={name} className="grid grid-cols-[92px_minmax(0,1fr)_92px] items-center gap-3">
                  <dt>{name}</dt>
                  <dd className="contents"><span className="h-3 rounded-full bg-surface" aria-hidden><span className={`block h-3 rounded-full ${fill}`} style={{ width: `${(100 * share([v[0], v[1]])) / top}%` }} /></span>
                    <span className="text-right"><b>{pct(share([v[0], v[1]]))}</b>, {v[0]} {v[0] === 1 ? 'post' : 'posts'}</span></dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      <p className="mt-4 max-w-[80ch] text-[15px] text-muted">An AI decided which posts are complaints. This compares posts with posts. It can’t show us people who settle quietly and never post.</p>
    </section>
  );
}

function AreaRow({ a, most }: { a: Area; most: number }) {
  const select = useSelect();
  const [text, look] = STANDS[a.stands];
  const open = (ids: string[], note: string) => () => select({ title: a.title, note, ids });
  return (
    <li>
      <details id={`area-${a.id}`} className="row group/area">
        <summary className={`grid cursor-pointer list-none grid-cols-2 items-center gap-x-5 gap-y-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden ${GRID}`}>
          <span className="col-span-2 flex items-center gap-4 text-[18px] font-bold leading-snug lg:col-span-1"><Tile of={a.id} />{a.title}</span>
          <Cell label="How common"><b>{a.ids.length}</b> posts, {pct(a.equal_share)}
            <span className="mt-1.5 block h-2 rounded-full bg-surface" aria-hidden><span className="block h-2 rounded-full bg-brand" style={{ width: `${(100 * a.equal_share) / most}%` }} /></span>
          </Cell>
          <Cell label="Overdue money">{a.overdue_ids.length ? <><b className="text-bad">{a.overdue_ids.length}</b> of {a.ids.length}. </> : null}{LINK[a.link]}</Cell>
          <Cell label="Pain, 0 to 3">{a.pain.toFixed(1)}</Cell>
          <span><span className={`inline-flex min-h-7 items-center rounded-md px-2.5 py-0.5 text-[14px] font-bold leading-snug lg:whitespace-nowrap ${look}`}>{text}</span></span>
          <ChevronDown size={20} className="justify-self-end transition-transform group-open/area:rotate-180" aria-hidden />
        </summary>
        <div className="border-t border-line p-4 sm:p-6">
          <p className="max-w-[75ch] text-[17px]">{a.need}</p>
          {a.caution && <p className="mt-4 max-w-[80ch] rounded-lg bg-surface p-4 text-[16px]"><b>Read this with care.</b> {a.caution}</p>}
          <dl className="mt-5 grid gap-x-10 gap-y-5 text-[16px] md:grid-cols-2">
            <div><dt className="font-bold">How it could move the 7-day number</dt><dd className="text-ink-2">{a.path}</dd></div>
            <div><dt className="font-bold">What would prove it</dt><dd className="text-ink-2">{a.proof}</dd></div>
          </dl>
          <p className="mt-5 text-[14px] text-muted">These two are our reasoning, not something the posts show.</p>
          <div className="mt-5 border-t border-line pt-4">
            <h3 className="text-[16px] font-bold">The evidence</h3>
            <p className="mt-1 text-[15px] text-ink-2">
              {pct(a.share)} of all posts about paying back, from {a.threads} separate {a.threads === 1 ? 'place' : 'places'} and {a.sources.length} {a.sources.length === 1 ? 'source' : 'sources'}.
              {' '}A video or thread counts as one place, and so does a review.
              {a.top_place > 5 && ` ${a.top_place} come from one place.`}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn btn--secondary btn--small" onClick={open(a.ids, 'Posts about paying back. Both AIs agreed.')}>Read the {a.ids.length} posts</button>
              {a.overdue_ids.length > 0 && <button type="button" className="btn btn--secondary btn--small" onClick={open(a.overdue_ids, 'Posts that also describe overdue or refused money.')}>{a.overdue_ids.length} about overdue money</button>}
              {a.against_ids.length > 0 && <button type="button" className="btn btn--secondary btn--small" onClick={open(a.against_ids, 'These suggest it didn’t hold up paying.')}>{a.against_ids.length} that {a.against_ids.length === 1 ? 'speaks' : 'speak'} against it</button>}
              {a.app_need_ids.length > 0 && <button type="button" className="btn btn--secondary btn--small" onClick={open(a.app_need_ids, 'App reviews, counted apart. Two AIs agreed.')}>{a.app_need_ids.length} app reviews with a problem or request here</button>}
              {a.app_like_ids.length > 0 && <button type="button" className="btn btn--secondary btn--small" onClick={open(a.app_like_ids, 'App reviews from people who say this part works. Two AIs agreed.')}>{a.app_like_ids.length} app {a.app_like_ids.length === 1 ? 'review says' : 'reviews say'} this part works</button>}
            </div>
          </div>
          <Solid a={a} />
        </div>
      </details>
    </li>
  );
}

export default function Opportunities() {
  const { meta: m } = useIndex();
  const o = m.compare;
  if (!o) return <div className="wrap py-16"><h1 className="display h2 mb-8">Opportunities</h1><div className="card p-6 sm:p-8">
    <p className="max-w-[60ch] text-[17px]">This tab is showing older data. Refresh the page to see the comparison.</p>
    <button type="button" className="btn btn--primary mt-5" onClick={() => window.location.reload()}>Refresh</button>
  </div></div>;
  const most = Math.max(...o.areas.map((a) => a.equal_share));
  const find = (id: string) => o.areas.find((a) => a.id === id)!;
  const [trust, avoid, split] = [find('trust'), find('avoid'), find('split')];
  const wins = (a: Area) => o.lenses.filter((l) => l.top.includes(a.title)).length;
  const often = [...o.areas].map((a) => ({ a, n: wins(a) })).filter((x) => x.n).sort((x, y) => y.n - x.n);
  return (
    <>
    <PageTop>
      <h1 className="display h1 max-w-[22ch]">Which problem matters most?</h1>
      <p className="lead mt-4 max-w-[64ch]">
        The goal is more expenses fully settled within 7 days. We found {o.areas.length} problems that could get in the way, and compared them. This page looks at problems only, not solutions.
      </p>
    </PageTop>
    <div className="wrap pb-10">

      <section data-guide="problems" className="mt-12">
        <h2 className="display h2">The {o.areas.length} problems, side by side</h2>
        <p className="mt-3 max-w-[72ch] text-[17px] text-ink-2">Select a problem to see its evidence. The percentage gives every source an equal say, so one loud source can’t win.</p>
        <div className={`strip mt-6 hidden gap-x-5 rounded-t-lg lg:grid ${GRID}`} aria-hidden>
          <span>Problem</span><span>How common</span><span>Overdue money</span><span>Pain, 0–3</span><span>Where it stands</span><span />
        </div>
        <ol className="rows mt-4 lg:mt-0 lg:rounded-t-none">{o.areas.map((a) => <AreaRow key={a.id} a={a} most={most} />)}</ol>
        <p className="mt-4 max-w-[85ch] text-[15px] text-muted">
          “Linked” needs {o.bars.linked_posts} posts about overdue money from {o.bars.linked_sources} sources, and “a hint” needs {o.bars.hint_posts}. “Not shown” means no pattern in these posts. It doesn’t mean there is no link.
          One post can count for several problems. The first AI judged the pain.
        </p>
      </section>

      <MainProblem o={o} />
      <Complaints areas={o.areas} />

      <section className="mt-16">
        <h2 className="display h2">Does the order change if we count differently?</h2>
        <p className="mt-3 max-w-[70ch] text-[17px] text-ink-2">Yes, so counting alone can’t choose. We chose the main problem by its link to overdue money, because that is our goal.</p>
        <div className="card mt-6 overflow-x-auto p-2 sm:p-4">
          <table className="w-full min-w-[720px] text-left text-[15px]">
            <thead><tr className="border-b border-line-strong text-[14px] text-muted"><th className="px-3 py-2 font-medium">If you value</th><th className="px-3 py-2 font-medium">First</th><th className="px-3 py-2 font-medium">Second</th><th className="px-3 py-2 font-medium">Third</th></tr></thead>
            <tbody>{o.lenses.map((l) => (
              <tr key={l.name} className="border-b border-line align-top last:border-0"><th scope="row" className="px-3 py-3 font-bold">{l.name}</th>{[0, 1, 2].map((i) => <td key={i} className="px-3 py-3 text-ink-2">{l.top[i] ?? 'No other area has enough'}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
        <p className="mt-4 max-w-[75ch] text-[17px] text-ink-2">
          Most often in the top three: {often.filter((x) => x.n === often[0].n).map((x) => `“${x.a.title}”`).join(' and ')}, in {often[0].n} of {o.lenses.length} views.
          Counting posts alone would have picked “{o.lenses[0].top[0]}”, but {split.ids.length} posts there come from only {split.threads} places.
        </p>
        <p className="mt-4 max-w-[75ch] text-[17px] text-ink-2">
          We also redrew the posts 2,000 times, giving every source an equal say. “{trust.title}” was the most common in {pct(o.first_share.trust ?? 0)} of the draws, and “{avoid.title}” in {pct(o.first_share.avoid ?? 0)}.
          This shows how thin the data is. It can’t tell us how common these problems are among all Splitwise users.
        </p>
      </section>

      <p className="mt-8 max-w-[80ch] text-[15px] text-muted">
        We can’t say how many percentage points any problem costs. That needs Splitwise’s own data. The researcher approved the main problem. The list of {o.areas.length} and the reasoning were proposed by AI and still need the researcher’s approval.
        {' '}<a href="#/causes" className="link">See the evidence for each possible cause</a>.
      </p>
    </div>
    </>
  );
}
