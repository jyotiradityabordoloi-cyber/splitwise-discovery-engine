import { ArrowRight } from 'lucide-react';
import { fmt, useIndex, useSelect } from '../data';
import { NotTagged } from '../components/Bits';
import { Unsettled } from '../components/Unsettled';

// The front page, kept short: the goal, the problem we found, the evidence, and how sure we are. Every number opens its posts.

/** The conclusion first: what we think the problem is, marked as proposed until the researcher approves it. */
function MainProblem() {
  const { meta } = useIndex();
  const select = useSelect();
  const p = meta.compare?.problem;
  if (!p) return null;
  return (
    <section className="wrap pb-14 sm:pb-20">
      <div className="card p-6 sm:p-10">
        <h2 className="text-[17px] font-bold text-accent">The problem that matters most</h2>
        <p className="display h3 mt-3 max-w-[34ch] sm:text-[30px]">{p.statement}</p>
        <p className="mt-5 max-w-[68ch] text-[17px] text-ink-2">
          <button type="button" className="link" onClick={() => select({ title: 'The problem that matters most', note: 'Overdue or refused money, where a friend doesn’t pay or it’s hard to ask.', ids: p.overdue_ids })}>{p.overdue_ids.length} of the {meta.compare!.overdue} overdue posts</button> are about this. {p.unknown}
        </p>
        <a href="#/opportunities" className="btn btn--primary mt-6">See why we chose it <ArrowRight size={18} aria-hidden /></a>
        <p className="mt-5 text-[14px] text-muted">Drafted by AI from the evidence. {p.decided_by === 'researcher' ? 'The researcher read it and approved it.' : 'The researcher still needs to approve it.'}</p>
      </div>
    </section>
  );
}

export default function Home() {
  const { meta } = useIndex();
  const select = useSelect();
  const { late, tagging } = meta;
  if (meta.status !== 'tagged') return <div className="wrap py-16"><h1 className="display h2 mb-8">Why do friends pay each other back late?</h1><NotTagged what="The findings page" /></div>;
  const facts = [
    { n: tagging.tagged, text: 'reviews and comments read by AI' },
    { n: tagging.relevant, text: 'are about paying each other back' },
    { n: late.ids.length, text: 'describe money that is not settled yet', open: () => select({ title: 'Posts about unsettled money', note: 'Both AIs agreed on each one', ids: late.ids }) },
  ];
  return (
    <>
      <section className="wrap pb-14 pt-10 sm:pb-20 sm:pt-16">
        <h1 className="display h1 max-w-[20ch]">Why do friends pay each other back late?</h1>
        <p className="lead mt-5 max-w-[60ch] text-ink-2">
          Splitwise wants more shared expenses fully settled within 7 days. We read public reviews and comments from India to find what gets in the way.
        </p>
        <dl className="mt-10 grid gap-x-10 gap-y-6 sm:grid-cols-3">
          {facts.map((f) => (
            <div key={f.text} className="flex flex-col-reverse justify-end">
              <dt className="mt-1 text-[16px] text-ink-2">{f.text}</dt>
              <dd className="text-[36px] font-bold leading-none sm:text-[44px]">
                {f.open ? <button type="button" className="link text-accent" onClick={f.open} aria-label={`${f.n} posts ${f.text}. Read them.`}>{fmt(f.n)}</button> : fmt(f.n)}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <MainProblem />
      <Unsettled />

      <section className="bg-inv py-12 text-inv-ink">
        <div className="wrap">
          <h2 className="display h2">How sure are we?</h2>
          <ul className="mt-4 max-w-[75ch] list-disc space-y-3 pl-5 text-[17px]">
            <li>The reviews are real, and you can read them here. AI sorted them, and a person has checked only a few.</li>
            <li>The numbers are small. Only {late.overdue_ids.length} posts describe overdue or refused money, and {late.over_7_ids.length} clearly passed 7 days.</li>
            <li>People who settle quickly rarely post: only {late.fast_ids.length} posts describe it. Treat these findings as leads, not proof.</li>
          </ul>
        </div>
      </section>

      <section className="wrap flex flex-wrap gap-3 pt-14">
        <a href="#/questions" className="btn btn--primary">See the nine questions <ArrowRight size={18} aria-hidden /></a>
        <a href="#/opportunities" className="btn btn--secondary">Compare the opportunities</a>
      </section>
    </>
  );
}
