import { ChevronDown } from 'lucide-react';
import { fmt, pct, useIndex } from '../data';
import { SectionHead } from '../components/Bits';

const STEP_NAMES: Record<string, string> = {
  collect_appstore: 'Collect App Store reviews', import_appstore_pages: 'Import saved App Store pages', collect_youtube: 'Collect YouTube comments',
  clean_and_prefilter: 'Clean and pre-filter', tag: 'AI tagging', discover_themes: 'Theme check', analyze: 'Analysis',
  confirm_with_second_ai: 'Second AI confirms settling posts', collect_playstore_by_hand: 'Copy Play Store reviews by hand', make_check_set: 'Pick posts for the accuracy check', validation: 'Accuracy check',
};

function Funnel() {
  const m = useIndex().meta;
  const steps = [
    { label: 'Collected', n: m.collection.collected, note: 'Public reviews and comments' },
    { label: 'After cleaning', n: m.collection.after_cleaning, note: 'Duplicates removed, personal details scrubbed' },
    { label: 'Sent to the AI', n: m.collection.sent_to_ai, note: `Split apps in full, payment apps by keyword, plus a ${m.checks.recall.checked ? `${m.checks.recall.checked}-post` : '5%'} check of the rest` },
    { label: 'Tagged', n: m.tagging.tagged, note: m.tagging.tagged ? `Tag list ${m.codebook.version}` : 'Waiting for a free AI key' },
    { label: 'About settling', n: m.tagging.relevant, note: m.tagging.tagged ? `${pct(m.tagging.relevant, m.tagging.tagged)} of the tagged posts` : 'Known after tagging' },
  ];
  const top = steps[0].n || 1;
  return (
    <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {steps.map((s, i) => (
        <li key={s.label} className="card flex flex-col p-5">
          <span className="num text-[13px] text-muted">Step {i + 1}</span>
          <span className="mt-1 text-[16px] font-medium">{s.label}</span>
          <span className="num mt-4 text-[30px] leading-none">{s.n ? fmt(s.n) : '–'}</span>
          <span className="mt-3 h-1.5 w-full rounded-sm bg-surface"><span className="block h-1.5 rounded-sm bg-bar-1" style={{ width: `${Math.max(1, (100 * s.n) / top)}%` }} /></span>
          <span className="mt-3 text-[14px] leading-snug text-muted">{s.note}</span>
        </li>
      ))}
    </ol>
  );
}

function Accuracy() {
  const m = useIndex().meta;
  const v = m.validation;
  const r = m.checks.recall;
  const q = m.checks.quotes;
  return (
    <div className="space-y-6">
      <div className="card p-5 sm:p-7">
        <h3 className="display text-[20px]">{v?.rater === 'second_ai' ? 'Two AIs compared' : 'AI tags against hand tags'}</h3>
        {v ? (
          <>
            <p className="mt-1 text-[15px] text-muted">
              {v.rater === 'second_ai'
                ? `A second AI (${v.rater_name}) tagged ${v.posts} posts without seeing the first AI’s tags. No person checked them, so this shows whether two AIs agree, not whether they are right.`
                : `${v.posts} posts tagged by hand without seeing the AI’s tags.`} Targets: {Math.round(v.targets.agreement * 100)}% agreement and kappa {v.targets.kappa}.
            </p>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[560px] max-w-[900px] border-collapse text-left text-[15px]">
                <thead><tr className="border-b border-line-strong text-[13px] text-muted">
                  <th className="py-2 pr-4 font-medium">Tag</th><th className="py-2 pr-4 font-medium">Compared</th>
                  <th className="py-2 pr-4 text-right font-medium">Agreement</th><th className="py-2 pr-4 text-right font-medium">Kappa</th><th className="py-2 text-right font-medium">Result</th>
                </tr></thead>
                <tbody>
                  {v.results.map((x, i) => (
                    <tr key={i} className="border-b border-line">
                      <td className="py-2 pr-4">{x.field.replace(/_/g, ' ')}</td>
                      <td className="py-2 pr-4 text-[14px] text-ink-2">{x.left} vs {x.right}</td>
                      <td className="num py-2 pr-4 text-right">{Math.round(x.agreement * 100)}%</td>
                      <td className="num py-2 pr-4 text-right">{x.kappa == null ? (x.measure ?? '–') : x.kappa.toFixed(2)}</td>
                      <td className={`py-2 text-right text-[14px] ${x.pass ? '' : 'font-medium text-accent'}`}>{x.pass ? 'Meets target' : 'Below target'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[13px] text-muted">{v.disagreements} disagreements are listed one by one in outputs/validation_disagreements.csv.</p>
          </>
        ) : (
          <>
            <p className="mt-2 max-w-[56ch] text-ink-2">
              Not run yet. After tagging, 100 posts are picked across sources and tagged by hand, blind to the AI. Agreement and Cohen’s kappa are then
              computed per tag, and every disagreement is listed. Until then, treat every AI count as unchecked.
            </p>
            <pre className="num mt-5 overflow-x-auto rounded-md bg-surface p-4 text-[13px] leading-relaxed text-ink-2">
{`python engine/07_make_check_set.py
# tag data/human/check_set.csv by hand
python engine/08_validate.py`}
            </pre>
          </>
        )}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="card p-5 sm:p-6">
          <h3 className="display text-[20px]">Posts the filter dropped</h3>
          <p className="mt-2 text-ink-2">
            {r.checked
              ? <>Of {r.checked} dropped posts sent to the AI as a check, <span className="num font-medium text-ink">{r.relevant}</span> were about settling. Across all {fmt(r.dropped_total)} dropped posts that suggests roughly {fmt(Math.round((r.relevant / r.checked) * r.dropped_total))} missed, a rough estimate from a small sample.</>
              : <>A fixed 5% of the {fmt(r.dropped_total)} posts the keyword filter dropped are tagged too, to measure what the filter misses. Counted after tagging.</>}
          </p>
        </div>
        <div className="card p-5 sm:p-6">
          <h3 className="display text-[20px]">Quotes checked</h3>
          <p className="mt-2 text-ink-2">
            {q.found + q.not_found
              ? <>The AI must quote the post. <span className="num font-medium text-ink">{q.found}</span> quotes were found word for word; {q.not_found} were not and are marked on their posts.</>
              : <>Every AI tag must carry a quote from the post. Each quote is searched for in the post, and misses are marked. Counted after tagging.</>}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function Method() {
  const ix = useIndex();
  const m = ix.meta;
  return (
    <div className="pb-10 pt-12">
      <div className="wrap">
        <p className="label">Method and quality</p>
        <h1 className="display h2 mt-3 max-w-[26ch]">How the posts were collected, tagged and checked</h1>
        <p className="lead mt-5 max-w-[64ch] text-ink-2">
          A Python pipeline using free tools only: public feeds, a free AI model that returns structured tags, and checks a person can repeat.
          The dashboard reads its output files and computes nothing new.
        </p>
        <div className="mt-12"><Funnel /></div>
      </div>

      <section className="wrap mt-20 border-t border-line pt-14">
        <SectionHead title="Three accuracy checks on the AI">
          Agreement between two AIs, recall of what the filter dropped, and quotes that must appear in the post.
        </SectionHead>
        <Accuracy />
      </section>

      <section className="wrap mt-20 border-t border-line pt-14">
        <SectionHead title="Bias in public posts and the counterweights">
          Public posts are not a random sample of people who split money. These are the known skews and the counterweight for each.
        </SectionHead>
        <ul className="grid gap-x-10 gap-y-6 md:grid-cols-2">
          {[
            ['Complaint bias', 'Unhappy people post more. Each blocker’s share among complaints is shown beside its share among other posts.'],
            ['Quiet settlers', 'People who settle fast and people who paid but never recorded it rarely post. Those hypotheses are flagged as expected to be rare in public posts, and interviews test them.'],
            ['One loud source', 'Frequency is averaged across platforms, so the biggest source cannot outvote the others.'],
            ['iPhone-only reviews', 'App Store reviews skew to iPhone users. Play Store reviews and Reddit threads, both copied by hand, and YouTube comments widen the mix.'],
            ['Writers who are owed', 'Writers are more often the person owed money. The speaker’s role is tagged and shown on the Groups page.'],
            ['The AI’s own reading', 'Every tag links to its post and its quote, and a second AI confirms every post counted as settling. No person has checked them.'],
          ].map(([t, d]) => (
            <li key={t} className="border-t border-line pt-4">
              <h3 className="text-[17px] font-medium">{t}</h3>
              <p className="mt-1 text-ink-2">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap mt-20 border-t border-line pt-14">
        <SectionHead title={`The tag list, version ${m.codebook.version}`}>
          The AI may only use these values. Each field has a question the AI answers and a definition for every value. Values that mean “the post doesn’t say” are counted apart and never shown as findings.
        </SectionHead>
        <div className="divide-y divide-line border-y border-line">
          {m.codebook.fields.map((f) => (
            <details key={f.name} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center gap-4 py-3 [&::-webkit-details-marker]:hidden">
                <span className="text-[17px] font-medium">{f.label}</span>
                <span className="hidden text-[14px] text-muted md:inline">{f.question}</span>
                <span className="chip ml-auto">{f.kind === 'multi' ? 'Several allowed' : 'One value'}</span>
                <ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <dl className="grid gap-x-8 gap-y-3 pb-6 md:grid-cols-[220px_minmax(0,1fr)]">
                {f.values.map((v) => (
                  <div key={v.value} className="contents">
                    <dt className="text-[15px] font-medium">{v.label}</dt>
                    <dd className="text-[15px] text-ink-2">{v.definition}</dd>
                  </div>
                ))}
              </dl>
            </details>
          ))}
        </div>
      </section>

      <section className="wrap mt-20 border-t border-line pt-14">
        <SectionHead title="Decisions and the reasons for them">
          The research log keeps every change of plan with its reason, so a reviewer can see what was tried and dropped.
        </SectionHead>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-[15px]">
            <thead><tr className="border-b border-line-strong text-[13px] text-muted">
              <th className="w-[120px] py-2 pr-4 font-medium">Date</th><th className="py-2 pr-4 font-medium">Decision</th><th className="py-2 font-medium">Why</th>
            </tr></thead>
            <tbody>
              {m.decisions.map((d, i) => (
                <tr key={i} className="border-b border-line align-top">
                  <td className="num py-3 pr-4 text-[13px] text-muted">{d.date}</td>
                  <td className="py-3 pr-4">{d.decision}</td>
                  <td className="py-3 text-[14px] text-ink-2">{d.why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="wrap mt-20 border-t border-line pt-14">
        <SectionHead title="AI evidence log">
          Every run, with its tool and counts. Written by the pipeline itself after each real run. Test runs on fake data are never logged.
        </SectionHead>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-[14px]">
            <thead><tr className="border-b border-line-strong text-[13px] text-muted">
              <th className="py-2 pr-4 font-medium">When</th><th className="py-2 pr-4 font-medium">Step</th><th className="py-2 pr-4 font-medium">Tool or model</th>
              <th className="py-2 pr-4 text-right font-medium">Out</th><th className="py-2 font-medium">Details</th>
            </tr></thead>
            <tbody>
              {m.evidence_log.map((e, i) => (
                <tr key={i} className="border-b border-line align-top">
                  <td className="num py-2.5 pr-4 text-[13px] text-muted">{e.timestamp?.replace('T', ' ')}</td>
                  <td className="py-2.5 pr-4">{STEP_NAMES[e.step] ?? e.step}</td>
                  <td className="py-2.5 pr-4 text-ink-2">{e.tool_or_model}{e.prompt_version ? <span className="num block text-[13px] text-muted">prompt {e.prompt_version}</span> : null}</td>
                  <td className="num py-2.5 pr-4 text-right">{e.output_count}</td>
                  <td className="py-2.5 text-ink-2">{e.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="wrap mt-20 border-t border-line pt-14">
        <SectionHead title="Commands to rebuild every number">
          Python 3 with no extra packages. Keys for the free AI and YouTube go in a local .env file that is never shared.
        </SectionHead>
        <pre className="num overflow-x-auto rounded-md bg-inv p-6 text-[14px] leading-loose text-inv-ink">
{`python engine/00_check_setup.py          # which free keys work
python engine/01_collect_appstore.py     # public App Store reviews
python engine/02_collect_youtube.py      # public YouTube comments
python engine/03_clean.py                # dedupe, scrub, pre-filter
python engine/04_tag.py                  # AI tags against the tag list
python engine/04b_confirm.py              # keep what two AIs agree on
python engine/05_discover_themes.py      # themes the tag list missed
python engine/06_analyze.py              # counts, scores, comparisons
python engine/07_make_check_set.py       # 100 posts for the accuracy check
python engine/08_validate.py             # first AI against a second AI
python engine/09_export_dashboard.py     # the files this site reads`}
        </pre>
      </section>
    </div>
  );
}
