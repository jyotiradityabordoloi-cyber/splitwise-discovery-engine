import { ArrowRight } from 'lucide-react';
import { fmt, fmtDate, pct, useIndex, useSelect, type Hypothesis } from '../data';
import { Layer, NotTagged, SectionHead, Stat } from '../components/Bits';

const BUCKETS = [
  { value: 'A_paid_not_recorded', letter: 'A', title: 'Paid but not recorded', body: 'Money moved on UPI or in cash, but the app still shows it owed.' },
  { value: 'B_not_due_yet', letter: 'B', title: 'Not due yet', body: 'The group means to settle later, at the end of the trip or the month.' },
  { value: 'C_stuck', letter: 'C', title: 'Stuck', body: 'Someone can’t or won’t pay: a dispute, confusion, awkwardness, no money.' },
  { value: 'D_not_meant_to_settle', letter: 'D', title: 'Not meant to settle', body: 'Couples, family or turn-taking groups where nobody expects to square up.' },
];

const STATUS: Record<Hypothesis['status'], string> = {
  untested: 'Not judged yet', supported: 'Supported', challenged: 'Challenged', mixed: 'Mixed',
};

export default function Overview() {
  const ix = useIndex();
  const select = useSelect();
  const m = ix.meta;
  const tagged = m.status === 'tagged';
  const rel = ix.relevant;
  const v = m.validation?.results.filter((r) => r.field === 'relevance');
  const agree = v?.length ? v.reduce((a, r) => a + r.agreement, 0) / v.length : null;
  const sourcesNamed = m.collection.sources.map((s) => s.name);

  return (
    <>
      {/* Hero */}
      <section className="wrap pb-16 pt-12 sm:pt-20">
        <p className="label enter">Product research on Splitwise in India</p>
        <h1 className="display h1 enter mt-4 max-w-[17ch]">Why shared expenses in India stay open past 7 days</h1>
        <p className="lead enter-2 mt-6 max-w-[60ch] text-ink-2">
          {fmt(m.collection.collected)} public reviews and comments, from {sourcesNamed.slice(0, -1).join(', ')} and {sourcesNamed.at(-1)},
          dated {fmtDate(m.collection.dates[0])} to {fmtDate(m.collection.dates[1])}. An AI tags each post against a fixed list,
          and every number opens the posts behind it.
        </p>
        <div className="enter-3 mt-8 flex flex-wrap gap-3">
          <a href="#/questions" className="btn btn--secondary">See the 14 questions</a>
        </div>
        <div className="enter-3 mt-14 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
          <Stat label="Posts collected" value={fmt(m.collection.collected)} note={`${fmt(m.collection.after_cleaning)} after removing duplicates`} />
          <Stat label="Read by the AI" value={<>{fmt(m.tagging.tagged)}<span className="text-muted"> / {fmt(m.tagging.to_tag)}</span></>}
            note={tagged ? `Tag list ${m.codebook.version}, ${m.tagging.models.join(', ')}` : 'Waiting for a free AI key'} />
          <Stat label="About settling money" value={tagged ? fmt(m.tagging.relevant) : '–'} note={tagged ? `${pct(m.tagging.relevant, m.tagging.tagged)} of the posts read` : 'Known after tagging'} />
          <Stat label={m.validation?.rater === 'second_ai' ? 'Two AIs agree on the topic' : 'AI checked against hand tags'} value={agree != null ? `${Math.round(agree * 100)}%` : '–'}
            note={agree != null ? m.validation!.rater === 'second_ai' ? `On ${m.validation!.posts} posts. Not checked by a person` : `On ${m.validation!.posts} hand-tagged posts` : 'Not checked yet'} accent={agree != null && agree >= 0.8} />
        </div>
        <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-5">
          <Layer kind="evidence">Source post: the writer’s own words, linked</Layer>
          <Layer kind="ai">AI reading: tags and counts, checkable</Layer>
          <Layer kind="hypothesis">Our hypothesis: written before the data</Layer>
        </div>
      </section>

      {/* The metric */}
      <section className="border-t border-line bg-card/60 py-20">
        <div className="wrap">
          <SectionHead title="The metric: expenses settled within 7 days." muted="One slow person keeps the whole expense open.">
            Settled means every share is paid, in the app or marked as paid outside it. An expense still open on day 7 falls in one of four buckets, and each needs a different fix.
          </SectionHead>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {BUCKETS.map((b) => {
              const ids = rel.filter((p) => p.tags.metric_bucket === b.value).map((p) => p.id);
              const Card = tagged ? 'button' : 'div';
              return (
                <Card key={b.value} {...(tagged ? { type: 'button' as const, onClick: () => select({ title: `Bucket ${b.letter}: ${b.title}`, note: `${ids.length} posts`, ids }) } : {})}
                  className={`card flex min-h-[220px] flex-col p-6 ${tagged ? 'card--link' : ''}`}>
                  <span className="num text-[13px] text-muted">Bucket {b.letter}</span>
                  <span className="display mt-2 text-[22px] leading-tight">{b.title}</span>
                  <span className="mt-2 text-[15px] leading-normal text-ink-2">{b.body}</span>
                  <span className="mt-auto flex items-baseline gap-2 pt-5">
                    <span className="num text-[28px] leading-none">{tagged ? ids.length : '–'}</span>
                    <span className="label">{tagged ? `posts · ${pct(ids.length, rel.length)}` : 'posts after tagging'}</span>
                  </span>
                </Card>
              );
            })}
          </div>
          <p className="mt-5 max-w-[70ch] text-[14px] text-muted">
            Buckets A and B should be rare in public posts: someone who paid and never recorded it rarely knows, and a group waiting for the trip to end rarely complains. A low count there does not prove a small problem.
          </p>
        </div>
      </section>

      {/* Opportunities */}
      <section className="wrap py-20">
        <SectionHead title="Opportunities ranked by evidence">
          Each blocker is scored by how often it appears, how painful it is, how much the product can change it, and how well a fix fits the brief’s rules. The weights are shown on the scorecard and can be changed there.
        </SectionHead>
        {tagged ? (
          <div className="grid gap-4 md:grid-cols-3">
            {m.opportunities.scores.filter((s) => s.posts > 0).slice(0, 3).map((s, i) => (
              <button key={s.blocker} type="button" className="card card--link flex min-h-[230px] flex-col p-6"
                onClick={() => select({ title: s.label, note: `${s.posts} posts about settling`, ids: s.ids, field: 'blockers', value: s.blocker })}>
                <span className="flex items-center justify-between">
                  <span className="num text-[13px] text-muted">Rank {i + 1} · bucket {s.bucket}</span>
                  <span className="num text-[28px] leading-none text-accent">{s.score_0_100}</span>
                </span>
                <span className="display mt-4 text-[22px] leading-tight">{s.label}</span>
                <span className="mt-2 text-[15px] leading-normal text-ink-2">{s.why}</span>
                <span className="label mt-auto pt-5">{s.posts} posts · pain {s.avg_pain.toFixed(1)} of 3</span>
              </button>
            ))}
          </div>
        ) : <NotTagged what="Ranking the opportunities" />}
        <a href="#/opportunities" className="link mt-6 inline-flex items-center gap-1.5">See the full scorecard <ArrowRight size={16} aria-hidden /></a>
      </section>

      {/* Hypotheses */}
      <section className="border-t border-line bg-card/60 py-20">
        <div className="wrap">
          <SectionHead title="Six hypotheses from the metric breakdown">
            Written before any tagging. The AI counts the posts that bear on each one; the verdict is set by a person after reading those posts.
          </SectionHead>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {m.hypotheses.map((h) => {
              const ids = [...new Set(h.tests.flatMap((t) => t.ids))];
              return (
                <button key={h.id} type="button" disabled={!ids.length}
                  className={`card hypothesis flex min-h-[250px] flex-col p-6 ${ids.length ? 'card--link' : 'cursor-default'}`}
                  onClick={() => ids.length && select({ title: `${h.id}: ${h.title}`, note: `${ids.length} posts bear on it`, ids })}>
                  <span className="flex items-center justify-between gap-3">
                    <Layer kind="hypothesis">{h.id} · bucket {h.bucket}</Layer>
                    <span className="chip">{STATUS[h.status]}</span>
                  </span>
                  <span className="display mt-4 text-[20px] leading-snug">{h.title}</span>
                  <span className="mt-2 text-[15px] leading-normal text-ink-2">{h.statement}</span>
                  <span className="label mt-auto pt-5">
                    {tagged ? `${ids.length} posts bear on it` : 'Evidence counted after tagging'}
                    {h.expect_quiet ? ' · expected to be rare in public posts' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sources */}
      <section className="wrap py-20">
        <SectionHead title="Where the posts come from">
          Every source is public. No logged-in pages, no scraping of the apps, no names kept. Phone numbers, UPI IDs, emails and links are removed before the AI sees a post.
        </SectionHead>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-[15px]">
            <thead>
              <tr className="border-b border-line-strong text-[13px] font-medium text-muted">
                <th className="py-3 pr-4 font-medium">Source</th><th className="py-3 pr-4 font-medium">How we got it</th>
                <th className="py-3 pr-4 text-right font-medium">Collected</th><th className="py-3 pr-4 text-right font-medium">Sent to the AI</th>
                <th className="py-3 pr-4 text-right font-medium">About settling</th><th className="py-3 text-right font-medium">Dates</th>
              </tr>
            </thead>
            <tbody>
              {m.collection.sources.map((s) => (
                <tr key={s.platform} className="border-b border-line">
                  <td className="py-3 pr-4"><span className="font-medium">{s.name}</span><span className="block text-[13px] text-muted">{s.where}</span></td>
                  <td className="py-3 pr-4 text-[14px] text-ink-2">{s.access}</td>
                  <td className="num py-3 pr-4 text-right">{fmt(s.collected)}</td>
                  <td className="num py-3 pr-4 text-right">{fmt(s.sent_to_ai)}</td>
                  <td className="num py-3 pr-4 text-right">{tagged ? fmt(s.about_settling) : '–'}</td>
                  <td className="num py-3 text-right text-[13px] text-muted">{s.date_from ? `${s.date_from.slice(0, 7)} to ${s.date_to.slice(0, 7)}` : 'Not noted'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 className="display h3 mt-14">What this data cannot show</h3>
        <ul className="mt-4 max-w-[75ch] space-y-2 text-ink-2">
          {m.limitations.map((l) => <li key={l} className="flex gap-3"><span className="mt-[11px] h-1 w-3 shrink-0 bg-ink-2" aria-hidden />{l}</li>)}
        </ul>
      </section>
    </>
  );
}
