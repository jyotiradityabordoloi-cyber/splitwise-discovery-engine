import { fmt, useIndex } from '../data';
import { More } from './More';

// The AI evidence log the brief asks for, shown on How it works. The rows come from evidence/AI_EVIDENCE_LOG.md, so the page and the file always match.

const STEP_NAMES: Record<string, string> = {
  collect_appstore: 'Collect App Store reviews', import_appstore_pages: 'Import saved App Store pages', collect_youtube: 'Collect YouTube comments',
  clean_and_prefilter: 'Clean and pre-filter', screen_dropped_posts: 'Quick AI check of dropped posts', tag: 'AI tagging', ai_tagging: 'AI tagging', setup_check: 'Check the AI works', theme_discovery: 'Look for missed themes', analysis: 'Analysis',
  detective: 'Find the stuck step', detective_confirm: 'Second AI checks the stuck step',
  recheck_late: 'Re-read posts for overdue money', recheck_app: 'Re-read reviews about the apps', recheck_build: 'Keep what both readings agree on', translate: 'Translate posts into English', check_quotes: 'Check every quote on the site', opportunities: 'Compare the opportunity areas',
  causes: 'Look for evidence for and against each cause', causes_confirm: 'Second AI checks each cause',
  confirm_with_second_ai: 'Second AI confirms settling posts', collect_playstore_by_hand: 'Copy Play Store reviews by hand', make_check_set: 'Pick posts for the accuracy check', validation: 'Accuracy check',
};

function Accuracy() {
  const m = useIndex().meta;
  const v = m.validation;
  const sc = m.checks.screened;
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
            A quick AI check read {fmt(sc.read)} posts the keyword filter had dropped. It sent {fmt(sc.maybe)} back for a full read, and {fmt(sc.found)} of those
            turned out to be about paying back.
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
      {m.quote_check && (
        <div className="card p-5 sm:p-6">
          <h3 className="display text-[20px]">Quotes shown on this site</h3>
          <p className="mt-2 max-w-[75ch] text-ink-2">
            {fmt(m.quote_check.found)} of {fmt(m.quote_check.shown)} quotes match their post word for word. A quote that doesn’t match isn’t shown, so this should always be all of them.{' '}
            {m.quote_check.human_done
              ? `A person has checked ${m.quote_check.human_done} of ${m.quote_check.sample} picked at random, and said ${m.quote_check.human_right} fairly show what the writer means. The label fit ${m.quote_check.label_right ?? 0} of them, and they couldn’t tell for ${m.quote_check.label_unsure ?? 0}. We changed no label because of this.`
              : `${m.quote_check.sample} picked at random are waiting for a person to check. None has been checked yet.`}
          </p>
        </div>
      )}
    </div>
  );
}

function Rows({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <ul className="rows mt-6">
      {rows.map((r) => (
        <li key={r[0]} className="grid gap-x-8 gap-y-2 p-4 sm:p-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,1.5fr)] md:items-baseline">
          <h3 className="text-[17px] font-bold leading-snug">{r[0]}</h3>
          <p className="text-[16px]"><span className="text-muted">{head[0]}: </span><b>{r[1]}</b></p>
          <p className="text-[16px] text-ink-2">{r[2]}</p>
        </li>
      ))}
    </ul>
  );
}

/** The short version: one row for each thing an AI did. */
export function EvidenceLog() {
  const { ai_log: log } = useIndex().meta;
  return (
    <section id="log" data-guide="log" className="mt-16">
      <h2 className="display h2">AI evidence log</h2>
      <p className="mt-3 max-w-[70ch] text-[17px] text-ink-2">What each AI did, how we checked it, and what we changed because of the check.</p>
      <div className="mt-6 hidden gap-x-8 px-5 text-[15px] font-bold lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]" aria-hidden><span>What it did</span><span>How we checked it</span><span>What changed</span></div>
      <ol className="rows mt-3">
        {log.steps.map(([step, tool, given, gave, checked, changed]) => (
          <li key={step} className="grid gap-x-8 gap-y-3 p-4 sm:p-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <h3 className="text-[17px] font-bold leading-snug">{step} <span className="font-normal text-[14px] text-muted">{tool}</span></h3>
              <p className="mt-1 text-[15px] text-ink-2"><span className="sr-only">Went in: </span>{given} <span aria-hidden>→</span><span className="sr-only">. Came out: </span> {gave}</p>
            </div>
            <p className="text-[16px] text-ink-2"><b className="block text-[14px] text-ink lg:sr-only">How we checked it</b>{checked}</p>
            <p className="text-[16px]"><b className="block text-[14px] lg:sr-only">What changed</b>{changed}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** The long version, closed until someone opens it. */
export function EvidenceDetails() {
  const m = useIndex().meta;
  const log = m.ai_log;
  return (
    <>
        <More title="What a person found" note={`The researcher read ${m.human_check?.answered ?? 0} posts without seeing the AI’s answers`}><Rows head={['Same as the AI']} rows={log.person} /><p className="mt-4 text-[15px] text-muted">No label was changed because of this.</p></More>
        <More title="Where the two AIs disagreed" note="How often they gave the same reason. We count only the posts where both agree"><Rows head={['Agreed']} rows={log.disagreed} /></More>
        <More title="What is not done yet" note="Checks and approvals still waiting for a person"><ul className="max-w-[75ch] list-disc space-y-3 pl-5 text-[17px]">{log.not_done.map((l) => <li key={l}>{l}</li>)}</ul></More>
        <More title="Accuracy checks" note="How often two AIs agree, what the filter missed, and whether quotes are real"><Accuracy /></More>
        <More title="Every AI and script run" note={`${m.evidence_log.length} runs, recorded by the engine itself`}>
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
        </More>
    </>
  );
}
