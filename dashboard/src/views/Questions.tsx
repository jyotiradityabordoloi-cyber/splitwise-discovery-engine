import { useIndex } from '../data';
import { PageTop } from '../components/Shell';
import { NotTagged } from '../components/Bits';
import { Fact, StrengthTag } from '../components/Facts';

export default function Questions() {
  const { meta } = useIndex();
  if (meta.status !== 'tagged') return <div className="wrap py-16"><h1 className="display h2 mb-8">The nine questions</h1><NotTagged what="Answering the questions" /></div>;
  return (
    <>
    <PageTop>
      <h1 className="display h1 max-w-[22ch]">The nine questions, answered simply</h1>
      <p className="lead mt-4 max-w-[60ch]">
        Each answer shows how strong the evidence is and what we still don’t know. Select any bar to read the posts behind it.
      </p>
    </PageTop>
    <div className="wrap pb-10">
      <ol data-guide="questions" className="mt-10 space-y-5">
        {meta.brief.map((q, i) => {
          const most = Math.max(...q.facts.map((f) => f.ids.length));
          return (
            <li key={q.id} id={q.id} className="card grid gap-x-12 gap-y-6 p-5 sm:p-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
              <div>
                <h2 className="display h3">{i + 1}. {q.question}</h2>
                <p className="mt-4 text-[17px] text-ink">{q.answer}</p>
                <p className="mt-4 text-[16px] text-ink-2"><b className="text-ink">Still unknown:</b> {q.unknown}</p>
                {q.id === 'b5' && <a href="#/people" className="link mt-4 inline-block text-[16px]">See who says what</a>}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-2">
                  <StrengthTag level={q.strength} />
                  <span className="text-[14px] text-muted">
                    {q.basis_posts} posts help answer this, {q.two_ais ? 'checked by two AIs' : 'read by one AI'}
                  </span>
                </div>
                <div className="mt-3 space-y-1">
                  {q.facts.map((f) => <Fact key={f.label} label={f.label} ids={f.ids} of={most} note={q.question} />)}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-6 max-w-[80ch] text-[15px] text-muted">
        Good means 30 or more posts from at least three sources, checked by two AIs. Some means 10 or more posts. Weak means fewer than 10, or posts that
        don’t compare the groups. One post can count in several bars. A person has checked only a few of these labels.
      </p>
    </div>
    </>
  );
}
