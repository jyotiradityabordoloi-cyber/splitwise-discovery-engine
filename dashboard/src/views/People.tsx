import { Survey } from '../components/Survey';
import { useIndex, useSelect, type Post } from '../data';
import { PageTop } from '../components/Shell';
import { NotTagged } from '../components/Bits';
import { platformName } from '../components/PostCard';

// Who is behind the posts, which possible overdue posts the two AIs disagreed on, and what people said in person.

const LOW = 15;
const VOICES: [string, string[]][] = [
  ['The person who is owed', ['paid_first_is_owed']],
  ['The person who owes', ['owes', 'last_to_settle']],
  ['The one who keeps the accounts', ['organiser']],
  ['Someone talking about others', ['observer']],
];
const GROUPS: [string, string[]][] = [
  ['Friends in general', ['friends_general']], ['Flatmates', ['flatmates']], ['Trips', ['trip']], ['Couples', ['couple']], ['Colleagues', ['colleagues']], ['Family', ['family']],
];
const SIDE = { owes: 'The person who owes', owed: 'The person who is owed', other: 'Someone else' };

function Compare({ title, note, field, rows }: { title: string; note: string; field: string; rows: [string, string[]][] }) {
  const ix = useIndex();
  const select = useSelect();
  const late = new Set(ix.meta.late.overdue_ids);
  const data = rows.map(([label, values]) => {
    const posts = ix.relevant.filter((p: Post) => values.includes(String(p.tags[field])));
    return { label, ids: posts.map((p) => p.id), late: posts.filter((p) => late.has(p.id)).length };
  }).filter((r) => r.ids.length);
  const max = Math.max(1, ...data.map((r) => r.ids.length));
  return (
    <div className="card p-5 sm:p-7">
      <h3 className="display h3">{title}</h3>
      <p className="mt-2 text-[15px] text-muted">{note}</p>
      <ul className="mt-5 space-y-2">
        {data.map((r) => (
          <li key={r.label}>
            <button type="button" onClick={() => select({ title: r.label, note: title, ids: r.ids })} className="block min-h-11 w-full rounded-md p-2 text-left transition-colors hover:bg-surface">
              <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span className="text-[16px] font-bold">{r.label}</span>
                <span className="text-[15px] text-ink-2">{r.late} of {r.ids.length} overdue or refused</span>
              </span>
              {r.ids.length < LOW ? <span className="mt-1 block text-[14px] text-muted">Too few posts to compare</span> : (
                <span className="mt-2 block h-2.5 rounded-full bg-surface" aria-hidden>
                  <span className="flex h-2.5 overflow-hidden rounded-full bg-line-strong" style={{ width: `${(100 * r.ids.length) / max}%` }}>
                    <span className="block h-2.5 bg-owe" style={{ width: `${(100 * r.late) / r.ids.length}%` }} />
                  </span>
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function People() {
  const ix = useIndex();
  const select = useSelect();
  const { meta: m } = ix;
  if (m.status !== 'tagged') return <div className="wrap py-16"><h1 className="display h2 mb-8">Who says it</h1><NotTagged what="Comparing people" /></div>;
  const total = ix.relevant.length;
  const count = (f: string, v: string[]) => ix.relevant.filter((p) => v.includes(String(p.tags[f]))).length;
  const cc = m.close_calls;
  const owes = cc.posts.filter((p) => p.side === 'owes').length;
  return (
    <>
    <PageTop>
      <h1 className="display h1 max-w-[22ch]">Whose side are we hearing?</h1>
      <p className="lead mt-4 max-w-[62ch]">
        Mostly people talking about others, and people who are owed money. {m.late.written_by_ower === 0 ? 'None' : `Only ${m.late.written_by_ower}`} of the {m.late.ids.length} posts about unsettled money {m.late.written_by_ower > 1 ? 'were' : 'was'} written by someone who owes.
      </p>
    </PageTop>
    <div className="wrap pb-10">

      <section className="mt-10 grid gap-5 lg:grid-cols-2">
        <Compare title="Who is writing" field="speaker_role" rows={VOICES}
          note={`From ${total} posts about paying back. In ${count('speaker_role', ['unclear'])} it isn’t clear who is writing. One AI chose these labels.`} />
        <Compare title="What kind of group" field="group_type" rows={GROUPS}
          note={`From the same ${total} posts. ${count('group_type', ['unknown'])} don’t say, or the two AIs disagreed.`} />
      </section>
      <p className="mt-4 max-w-[80ch] text-[15px] text-muted">
        The orange part of each bar is overdue or refused money. App faults are not counted in it. These posts were not picked at random, so a longer orange part doesn’t prove that a group pays later.
        Too few posts mention the amount, the size of the group or how people paid, so we don’t compare those.
      </p>

      {cc.reread ? (
        <section className="mt-16">
          <h2 className="display h2">Did we miss any overdue posts?</h2>
          <p className="mt-4 max-w-[70ch] text-[17px] text-ink-2">
            We count a post only when two AIs agree. They disagreed on {cc.disagreed}. In {cc.reread} of those, the first AI saw overdue money, so we had them read a third time, without showing the earlier answers.{' '}
            {cc.posts.length === 0
              ? <><b className="text-ink">None held up.</b> They were jokes, reactions to a video, or personal loans with no shared cost.</>
              : <><b className="text-ink">{cc.posts.length} held up</b>, and {owes === 1 ? '1 was' : `${owes} were`} written by the person who owes. They are not added to our main numbers.</>}
          </p>
          <p className="mt-4 max-w-[70ch] text-[17px] text-ink-2">
            We also re-read 620 other posts we had left out, picked at random, and found no story of overdue money about a shared cost. A sample can’t rule out a few more.
            So the bigger gap is where we looked: public posts rarely tell the story of the person who owes, and we have to ask people.
          </p>
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {cc.posts.map((p) => {
              const post = ix.byId.get(p.id);
              return post && (
                <li key={p.id}>
                  <button type="button" className="card card--link h-full w-full p-5 text-left" onClick={() => select({ title: 'A post we almost missed', note: 'Two AIs disagreed on this one. A third reading kept it.', ids: [p.id] })}>
                    <span className="block text-[14px] text-muted">{platformName(post.platform)} · {SIDE[p.side]}</span>
                    <span className="mt-2 block text-[17px]">“{p.quote}”</span>
                    <span className="mt-2 block text-[15px] text-ink-2">Why it was kept: {p.why}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {m.survey && <section id="survey" className="mt-16">
        <h2 className="display h2">What our survey says</h2>
        <Survey full />
      </section>}

      <section className="mt-16">
        <h2 className="display h2">Interviews</h2>
        <p className="mt-4 max-w-[70ch] text-[17px] text-ink-2">
          Online posts mostly come from people who are annoyed. Conversations let us ask quieter people, and people who owe. They are kept apart from the posts and never added to those counts.
        </p>
        {m.interviews.length === 0 ? (
          <p className="card mt-6 max-w-[75ch] p-5 text-[17px]">Nothing to show yet. We publish someone’s story only after they agree, and never their name.</p>
        ) : (
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {m.interviews.map((r) => (
              <li key={r.code} className="card p-5 sm:p-6">
                <h3 className="text-[18px] font-bold">{r.code}{r.side && `, ${r.side}`}</h3>
                <p className="mt-2 text-[17px]">{r.what_happened}</p>
                {r.their_exact_words && <p className="mt-3 text-[17px]">“{r.their_exact_words}”</p>}
                <p className="mt-3 text-[15px] text-muted">
                  {[r.group, r.amount, r.days_until_everyone_paid && `Time until everyone paid: ${r.days_until_everyone_paid}`, r.main_reason && `Main reason (${r.said_or_guessed || 'not noted'}): ${r.main_reason}`].filter(Boolean).join(' · ')}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
    </>
  );
}
