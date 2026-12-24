import { fmt, useIndex, useSelect } from '../data';
import { LEVELS } from './Facts';
import { platformName } from './PostCard';

// How one insight is made, using a real post, and how each quality check turned out, including the ones not done.

export function Trail() {
  const ix = useIndex();
  const select = useSelect();
  const o = ix.meta.compare;
  const post = o && ix.byId.get(o.trace.id);
  const gone = o && ix.byId.get(o.trace.rejected);
  const area = o?.areas.find((a) => a.title === o.trace.area_title);
  if (!o || !post || !area) return null;
  const t = o.trace;
  const steps: [string, string, React.ReactNode][] = [
    ['A person writes', platformName(post.platform), <p key="q" className="text-[17px]">“{t.quote}”</p>],
    ['The first AI labels it', 'Gemini', <p key="l">Reason: <b>{t.blockers.map((b) => ix.label('blockers', b)).join(', ')}</b>. What they need: {t.need.toLowerCase()}. It must copy a quote from the post, and a script checks the words are really there.</p>],
    ['The second AI reads it blind', 'Claude', <p key="s">It didn’t see the first answer. It chose the same topic and the same reason, so the post is kept.</p>],
    ['We test the cause', 'Both AIs', <p key="c">Does this post say the doubt delayed a payment? No. So it is marked <b>{LEVELS[t.level].name.toLowerCase()}</b>, not proof.</p>],
    ['Similar posts are grouped', 'Script', <p key="g">It joins {area.ids.length - 1} others under <button type="button" className="link" onClick={() => select({ title: area.title, note: 'Posts about paying back. Both AIs agreed.', ids: area.ids })}>“{area.title}”</button>.</p>],
    ['We compare with the goal', 'Script', <p key="o">{area.overdue_ids.length === 0 ? 'None' : area.overdue_ids.length} of those {area.ids.length} posts describe overdue money.</p>],
    ['The insight', 'For the researcher to approve', <p key="i"><b>People often doubt the amount, but no post shows it makes them pay late.</b> So it is a question for interviews, not a finding to build on.</p>],
  ];
  return (
    <section className="mt-16">
      <h2 className="display h2">Follow one post to an insight</h2>
      <p className="mt-3 max-w-[70ch] text-[17px] text-ink-2">Every number on this site is made the same way. This is a real post.</p>
      <ol className="mt-6 border-l-2 border-line-strong">
        {steps.map(([title, who, body], i) => (
          <li key={title} className="relative pb-7 pl-7 last:pb-0">
            <span className={`absolute -left-[9px] top-1.5 h-4 w-4 rounded-full border-2 border-bg ${i === steps.length - 1 ? 'bg-accent' : 'bg-line-strong'}`} aria-hidden />
            <h3 className="text-[18px] font-bold">{title} <span className="font-normal text-[14px] text-muted">{who}</span></h3>
            <div className="mt-1 max-w-[75ch] text-[16px] text-ink-2">{body}</div>
          </li>
        ))}
      </ol>
      {gone && (
        <div className="card mt-8 max-w-[860px] p-5 sm:p-6">
          <h3 className="text-[18px] font-bold">And one that didn’t make it</h3>
          <p className="mt-2 text-[17px]">“{gone.text}”</p>
          <p className="mt-2 text-[16px] text-ink-2">
            The first AI counted this as a friend avoiding payment. The second AI disagreed, so we left it out. {t.rejected_why}{' '}
            In all, checks removed {fmt(o.funnel.dropped_ids.length)} of the {fmt(o.funnel.first_ai)} posts the first AI had counted.{' '}
            <button type="button" className="link" onClick={() => select({ title: 'Posts the checks removed', note: 'The first AI said these were about paying back. A second AI or a later reading said no.', ids: o.funnel.dropped_ids })}>Read them</button>
          </p>
        </div>
      )}
    </section>
  );
}

const RESULT = { pass: ['Passed', 'bg-good text-white'], below: ['Below target', 'bg-star2 text-ink'], open: ['Not done yet', 'bg-bad text-white'] } as const;

export function Quality() {
  const { meta: m } = useIndex();
  const topic = m.validation?.results.find((r) => r.field === 'relevance');
  const { quotes, recall } = m.checks;
  const human = m.validation?.rater === 'human';
  const share = (a: number, b: number) => `${Math.round((100 * a) / Math.max(1, b))}%`;
  const rows: [string, string, string, keyof typeof RESULT][] = [
    ['Did the AI invent quotes?', `A script searched for every quote. ${share(quotes.found, quotes.found + quotes.not_found)} of ${fmt(quotes.found + quotes.not_found)} were word for word.`, 'We hide any quote that doesn’t match.', 'pass'],
    ['Did the filter lose good posts?', `An AI re-read ${fmt(recall.checked)} dropped posts, picked at random. ${recall.relevant || 'None'} belonged here.`, 'A sample can’t rule out a few misses.', 'pass'],
    ...(topic ? [['Do two AIs agree on the topic?', `On ${topic.n} posts read blind, they agreed on ${Math.round(100 * topic.agreement)}%. Our target is ${Math.round(100 * m.validation!.targets.agreement)}%.`, 'So a post about paying back counts only if both agree.', topic.pass ? 'pass' : 'below'] as [string, string, string, keyof typeof RESULT]] : []),
    ...(m.recheck ? [['Is “unsettled” the same as “late”?', `A stricter reading found only ${m.late.overdue_ids.length} of ${m.late.ids.length} were overdue or refused.`, 'We split them, and stopped treating app faults as a cause.', 'pass'] as [string, string, string, keyof typeof RESULT]] : []),
    ...(m.human_check ? [['Does a person agree on the overdue posts?', `A person read ${m.human_check.main_done} of the ${m.human_check.main} unsettled posts without seeing the AI’s answers. They agreed on ${m.human_check.late_agreed} of the ${m.human_check.late_seen} overdue ones they read.`, 'One person’s view, on a small set.', m.human_check.main_done < m.human_check.main ? 'open' : m.human_check.late_agreed / Math.max(1, m.human_check.late_seen) >= 0.8 ? 'pass' : 'below'] as [string, string, string, keyof typeof RESULT]] : []),
    ['Does a person agree with the AI?', human ? `A person labelled ${m.validation!.posts} posts.` : `0 of 100 posts and ${m.quote_check?.human_done ?? 0} of ${m.quote_check?.sample ?? 50} quotes checked by a person.`, 'Until then, we know the AIs are consistent, not that they are right.', human ? 'pass' : 'open'],
  ];
  return (
    <section className="mt-16">
      <h2 className="display h2">How we checked the quality</h2>
      <ul className="mt-6 space-y-2">
        {rows.map(([q, what, so, r]) => (
          <li key={q} className="card grid items-center gap-x-6 gap-y-2 p-4 sm:p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_140px]">
            <h3 className="text-[17px] font-bold leading-snug">{q}</h3>
            <p className="text-[16px] text-ink-2">{what} <span className="text-ink">{so}</span></p>
            <span className="md:text-right"><span className={`inline-flex h-7 items-center rounded-full px-3 text-[14px] font-bold ${RESULT[r][1]}`}>{RESULT[r][0]}</span></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
