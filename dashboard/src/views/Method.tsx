import { ChevronDown } from 'lucide-react';
import { fmt, useIndex, useSelect } from '../data';
import { PageTop } from '../components/Shell';
import { More } from '../components/More';
import { platformPlural } from '../components/PostCard';
import { EvidenceDetails, EvidenceLog } from '../components/EvidenceLog';
import { Quality, Trail } from '../components/Trail';

const STATUS = { untested: 'Can\u2019t tell yet', mixed: 'Mixed evidence', supported: 'Backed by the posts', challenged: 'The posts disagree' };
const LEVEL = { linked: 'Linked', hint: 'Hint', unproven: 'Not proven' };

const TH = 'py-2 pr-4 font-medium';
const TD = 'py-3 pr-4';

export default function Method() {
  const m = useIndex().meta;
  const select = useSelect();
  const o = m.opportunities;
  const steps = [
    ['Collect', `${fmt(m.collection.collected)} public posts from app stores, YouTube, Reddit, social media and articles.`],
    ['Clean', `Remove repeats and personal details. ${fmt(m.collection.after_cleaning)} are left.`],
    ['Sort with AI', `Gemini reads the ${fmt(m.tagging.tagged)} most relevant posts and labels each one.`],
    ['Check', `A second AI reads every post marked as about paying back. We keep the ${m.tagging.relevant} both agree on.`],
    ...(m.recheck ? [['Check again', `Both AIs re-read the posts with a stricter question. Of the ${m.late.ids.length} about unsettled money, ${m.late.overdue_ids.length} are overdue or refused, ${m.late.app_ids.length} are app or record problems and ${m.late.unclear_ids.length} are unclear. ${m.late.over_7_ids.length} passed 7 days.`]] : []),
    ['Compare the problems', `Group the evidence into ${m.compare?.areas.length ?? ''} problems and measure each one against the 7-day goal. A person makes the final choice.`],
  ];
  return (
    <>
    <PageTop>
      <h1 className="display h1 max-w-[22ch]">How it works</h1>
      <p className="lead mt-4 max-w-[60ch]">An AI discovery engine turns thousands of public posts into a short list of problems worth testing. It runs on free tools.</p>
      <button type="button" className="btn btn--primary mt-6" onClick={() => document.getElementById('log')?.scrollIntoView({ block: 'start' })}>See the AI evidence log</button>
    </PageTop>
    <div className="wrap pb-10">
      <ol className="mt-10 border-t border-line">
        {steps.map(([t, d], i) => (
          <li key={t} className="grid gap-x-6 gap-y-1 border-b border-line py-4 sm:grid-cols-[40px_180px_minmax(0,1fr)] sm:items-baseline">
            <span className="hidden text-[18px] font-bold text-accent sm:block" aria-hidden>{i + 1}</span>
            <span className="text-[19px] font-bold">{t}</span>
            <span className="text-[17px] text-ink-2">{d}</span>
          </li>
        ))}
      </ol>

      <EvidenceLog />
      <Quality />
      <Trail />

      <h2 className="display h2 mt-16">What could make this wrong</h2>
      <ul className="mt-6 grid gap-x-12 gap-y-6 md:grid-cols-2">
        {[
          ['Unhappy people post more', 'We compare each problem in complaints with the same problem in other posts. The opportunities page shows the result. We don’t treat a loud complaint as a cause.'],
          ['People who pay quickly stay silent', `Only ${m.late.fast_ids.length} posts describe paying quickly. We show that gap instead of guessing, and our survey reaches some of them${m.survey ? `: ${m.survey.in_time} of ${m.survey.shared} said everyone paid within 7 days` : ''}.`],
          ['One source can drown out the rest', 'Each source gets an equal say. Small sources are grouped together so they still count.'],
          ['The AI can be wrong', 'Every label links to its post. Two AIs agreeing shows they are consistent, not that they are right. A person still needs to check 100 posts.'],
        ].map(([t, d]) => <li key={t}><h3 className="text-[18px] font-bold">{t}</h3><p className="mt-1 text-[16px] text-ink-2">{d}</p></li>)}
      </ul>

      <h2 className="display h2 mt-16">Full details, for anyone checking the work</h2>
      <div className="mt-6 border-t border-line">
        <More title="Reasons and overdue money" note="Every reason the AI looked for, most proof first">
          <p className="max-w-[75ch] text-ink-2">We removed our old score. Two of its four parts were our own guesses, so it looked more exact than it was. <a href="#/opportunities" className="link">The opportunities page</a> keeps each measure separate.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-[15px]">
              <thead><tr className="border-b border-line-strong text-[14px] text-muted"><th className={TH}>Reason</th><th className={TH}>Link to overdue money</th><th className={`${TH} text-right`}>Overdue posts</th><th className={`${TH} text-right`}>All posts</th><th className={`${TH} text-right`}>Sources</th></tr></thead>
              <tbody>{o.scores.filter((s) => s.posts).map((s) => (
                <tr key={s.blocker} className="border-b border-line"><td className={TD}><button type="button" className="link" onClick={() => select({ title: s.label, note: s.why, ids: s.ids })}>{s.label}</button></td>
                  <td className={TD}>{LEVEL[s.evidence]}</td><td className={`${TD} text-right`}>{s.overdue_ids.length}</td><td className={`${TD} text-right`}>{s.posts}</td><td className={`${TD} text-right`}>{s.sources}</td></tr>
              ))}</tbody>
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
          <p className="mt-5 text-[14px] text-muted">AI proposed these decisions. {m.themes.every((t) => t.decided_by === 'researcher') ? 'The researcher read and approved them.' : 'The researcher still needs to approve them.'}</p>
        </More>
        <EvidenceDetails />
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
    </>
  );
}
