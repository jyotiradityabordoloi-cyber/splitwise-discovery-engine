import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { fmt, useIndex, useSelect } from '../data';
import { platformPlural } from '../components/PostCard';
import { Quality, Trail } from '../components/Trail';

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
              ? `A person has checked ${m.quote_check.human_done} of ${m.quote_check.sample} picked at random, and ${m.quote_check.human_right} were right.`
              : `${m.quote_check.sample} picked at random are waiting for a person to check. None has been checked yet.`}
          </p>
        </div>
      )}
    </div>
  );
}

const STATUS = { untested: 'Can\u2019t tell yet', mixed: 'Mixed evidence', supported: 'Backed by the posts', challenged: 'The posts disagree' };
const LEVEL = { linked: 'Linked', hint: 'Hint', unproven: 'Not proven' };

function More({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <details className="group/more border-b border-line">
      <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 py-4 [&::-webkit-details-marker]:hidden">
        <span><span className="block text-[18px] font-bold leading-snug">{title}</span><span className="block text-[15px] text-muted">{note}</span></span>
        <ChevronDown size={20} className="ml-auto shrink-0 transition-transform group-open/more:rotate-180" aria-hidden />
      </summary>
      <div className="pb-8 pt-2">{children}</div>
    </details>
  );
}

const TH = 'py-2 pr-4 font-medium';
const TD = 'py-3 pr-4';

export default function Method() {
  const m = useIndex().meta;
  const select = useSelect();
  const o = m.opportunities;
  const steps = [
    ['Collect', `${fmt(m.collection.collected)} public posts from app stores, YouTube and Reddit.`],
    ['Clean', `Remove repeats and personal details. ${fmt(m.collection.after_cleaning)} are left.`],
    ['Sort with AI', `Gemini reads the ${fmt(m.tagging.tagged)} most relevant posts and labels each one.`],
    ['Check', `A second AI reads every post marked as about paying back. We keep the ${m.tagging.relevant} both agree on.`],
    ...(m.recheck ? [['Check again', `Both AIs re-read the posts with a stricter question. Of the ${m.late.ids.length} about unsettled money, ${m.late.overdue_ids.length} are overdue or refused, ${m.late.app_ids.length} are app or record problems and ${m.late.unclear_ids.length} are unclear. ${m.late.over_7_ids.length} passed 7 days.`]] : []),
    ['Compare', 'Count each problem, then ask whether its posts describe overdue or refused money.'],
    ['Test the causes', 'Two AIs look for evidence for and against each possible cause. Nothing counts as proven until many separate people say it.'],
    ['Compare opportunities', `Group the evidence into ${m.compare?.areas.length ?? ''} areas and measure each one against the 7-day goal. A person decides what to test next.`],
  ];
  return (
    <div className="wrap pb-10 pt-10 sm:pt-16">
      <h1 className="display h1 max-w-[22ch]">How it works</h1>
      <p className="lead mt-5 max-w-[60ch] text-ink-2">An AI discovery engine turns thousands of public posts into a short list of problems worth testing. It runs on free tools.</p>
      <ol className="mt-10 border-t border-line">
        {steps.map(([t, d], i) => (
          <li key={t} className="grid gap-x-6 gap-y-1 border-b border-line py-4 sm:grid-cols-[40px_180px_minmax(0,1fr)] sm:items-baseline">
            <span className="hidden text-[18px] font-bold text-accent sm:block" aria-hidden>{i + 1}</span>
            <span className="text-[19px] font-bold">{t}</span>
            <span className="text-[17px] text-ink-2">{d}</span>
          </li>
        ))}
      </ol>

      <Trail />
      <Quality />

      <h2 className="display h2 mt-16">What could make this wrong</h2>
      <ul className="mt-6 grid gap-x-12 gap-y-6 md:grid-cols-2">
        {[
          ['Unhappy people post more', 'We compare each problem in complaints with the same problem in other posts, and we don’t treat a loud complaint as a cause.'],
          ['People who pay quickly stay silent', `Only ${m.late.fast_ids.length} posts describe paying quickly. We show that gap instead of guessing, and the survey asks about it.`],
          ['One source can drown out the rest', 'Each source gets an equal say. Small sources are grouped together so they still count.'],
          ['The AI can be wrong', 'Every label links to its post. Two AIs agreeing shows they are consistent, not that they are right. A person still needs to check 100 posts.'],
        ].map(([t, d]) => <li key={t}><h3 className="text-[18px] font-bold">{t}</h3><p className="mt-1 text-[16px] text-ink-2">{d}</p></li>)}
      </ul>

      <h2 className="display h2 mt-16">Full details, for anyone checking the work</h2>
      <div className="mt-6 border-t border-line">
        <More title="How the problems are ranked" note="Proof of overdue money comes first, then the score">
          <p className="max-w-[75ch] text-ink-2">Score = how often it comes up × how painful it is × how much the product can change it × how well it fits the brief’s rules. The last two are our own judgement. The score only orders problems with the same level of proof.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-[15px]">
              <thead><tr className="border-b border-line-strong text-[14px] text-muted"><th className={TH}>Problem</th><th className={TH}>Link to overdue money</th><th className={`${TH} text-right`}>Overdue posts</th><th className={`${TH} text-right`}>All posts</th><th className={`${TH} text-right`}>Sources</th><th className={`${TH} text-right`}>Score</th></tr></thead>
              <tbody>{o.scores.filter((s) => s.posts).map((s) => (
                <tr key={s.blocker} className="border-b border-line"><td className={TD}><button type="button" className="link" onClick={() => select({ title: s.label, note: s.why, ids: s.ids })}>{s.label}</button></td>
                  <td className={TD}>{LEVEL[s.evidence]}</td><td className={`${TD} text-right`}>{s.overdue_ids.length}</td><td className={`${TD} text-right`}>{s.posts}</td><td className={`${TD} text-right`}>{s.sources}</td><td className={`${TD} text-right`}>{s.score_0_100}</td></tr>
              ))}</tbody>
            </table>
          </div>
          <h3 className="mt-8 text-[18px] font-bold">Does the order hold up?</h3>
          <p className="mt-1 max-w-[75ch] text-ink-2">No. The top three change when the assumptions change, so we don’t name a winner yet.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-[15px]">
              <thead><tr className="border-b border-line-strong text-[14px] text-muted"><th className={TH}>Assumption</th><th className={TH}>First</th><th className={TH}>Second</th><th className={TH}>Third</th></tr></thead>
              <tbody>{o.checks.map((c) => <tr key={c.check} className="border-b border-line"><td className={TD}>{c.check}</td>{[0, 1, 2].map((i) => <td key={i} className={TD}>{c.top[i] ?? '–'}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </More>
        <More title="What we expected, and what the posts show" note="Six ideas written before the AI read anything">
          <ul className="space-y-5">{m.hypotheses.map((h) => (
            <li key={h.id} className="max-w-[80ch]"><p className="font-bold">{h.title}</p><p className="text-ink-2"><b className="text-ink">{STATUS[h.status]}.</b> {h.status_note}</p></li>
          ))}</ul>
          <p className="mt-5 text-[14px] text-muted">These results were proposed by an AI and still need the researcher’s approval.</p>
        </More>
        <More title="How themes are found" note="A starting list, then a search for what it missed">
          <p className="max-w-[75ch] text-ink-2">We began with a list of possible reasons. After sorting, the AI reread the {m.tagging.relevant} posts about paying back and suggested anything the list had missed.</p>
          <ul className="mt-5 space-y-5">{m.themes.map((t) => (
            <li key={t.name} className="max-w-[80ch]"><p className="font-bold">{t.name}</p><p className="text-ink-2"><b className="text-ink">{t.decision}.</b> {t.why}</p>
              <p className="text-[14px] text-muted">Found by {t.found_by}. {t.ids.length > 0 && <button type="button" className="link" onClick={() => select({ title: t.name, note: t.why, ids: t.ids })}>Read {t.ids.length} posts</button>}</p></li>
          ))}</ul>
          <p className="mt-5 text-[14px] text-muted">These decisions are proposals until the researcher approves them.</p>
        </More>
        <More title="Accuracy checks" note="How often two AIs agree, what the filter missed, and whether quotes are real"><Accuracy /></More>
        <More title="Sources" note="Where the posts came from, and how many were useful">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[15px]">
              <thead><tr className="border-b border-line-strong text-[14px] text-muted"><th className={TH}>Source</th><th className={TH}>How we got them</th><th className={`${TH} text-right`}>Collected</th><th className={`${TH} text-right`}>Read by AI</th><th className={`${TH} text-right`}>About paying back</th></tr></thead>
              <tbody>{m.collection.sources.map((s) => <tr key={s.platform} className="border-b border-line align-top"><td className={TD}>{platformPlural(s.platform)}</td><td className={`${TD} text-ink-2`}>{s.access}</td><td className={`${TD} text-right`}>{fmt(s.collected)}</td><td className={`${TD} text-right`}>{fmt(s.tagged)}</td><td className={`${TD} text-right`}>{s.about_settling}</td></tr>)}</tbody>
            </table>
          </div>
          <ul className="mt-6 max-w-[85ch] list-disc space-y-2 pl-5 text-ink-2">{m.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
        </More>
        <More title="The label list" note={`Every label the AI may use, version ${m.codebook.version}`}>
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
        </More>
        <More title="Decisions" note="What we changed along the way, and why">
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
        </More>
        <More title="AI evidence log" note={`${m.evidence_log.length} runs, recorded by the engine itself`}>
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
        <More title="Run it yourself" note="Python 3, with free AI and YouTube keys">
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
python engine/14_opportunities.py       # compare the opportunity areas
python engine/09_export_dashboard.py     # the files this site reads`}
        </pre>
        </More>
      </div>
    </div>
  );
}
