import { useIndex, type SurveyCount } from '../data';

// Answers from our own survey. They are a different kind of evidence, so they are never added to the counts of posts. Only totals are published.

const SHORT: Record<string, string> = {
  'It felt uncomfortable to ask for the money': 'Asking felt uncomfortable', 'The amount felt too small to bother with': 'The amount felt too small to bother with',
  'Waiting for the trip or month to end, or for all bills to be added': 'Waiting for the trip, the month or the last bill', 'Both: I paid for some things and owed for others': 'Paid for some things and owed for others',
  'I paid first and others owed me': 'Paid first and was owed', 'Someone else paid and I owed them': 'Owed someone else', 'Yes, all of it': 'Yes, all of it', "No, it still showed as owed": 'No, it still showed as owed',
};
const name = (l: string) => (SHORT[l] ?? l).replace(/'/g, '’');

/** Bars split by how long the cost took: orange past 7 days, green within 7 days, grey when we can't tell. */
function Bars({ rows, of, limit }: { rows: SurveyCount[]; of: number; limit?: number }) {
  return (
    <ul className="mt-4 space-y-4">
      {rows.slice(0, limit).map((r) => (
        <li key={r.label}>
          <span className="flex items-baseline justify-between gap-4"><span className="text-[17px] font-bold leading-snug">{name(r.label)}</span><span className="shrink-0 text-[15px] text-ink-2">{r.n} of {of}<span className="sr-only">: {r.late} past 7 days, {r.in_time} within 7 days</span></span></span>
          <span className="mt-2 flex h-3 overflow-hidden rounded-full bg-surface" aria-hidden>
            <span className="bg-owe" style={{ width: `${(100 * r.late) / of}%` }} /><span className="bg-brand" style={{ width: `${(100 * r.in_time) / of}%` }} /><span className="bg-mid" style={{ width: `${(100 * (r.n - r.late - r.in_time)) / of}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Survey({ full = false }: { full?: boolean }) {
  const { meta: m } = useIndex();
  const s = m.survey;
  if (!s) return null;
  const get = (f: 'slow' | 'checked' | 'asked' | 'group' | 'share' | 'marked', l: string) => s[f].find((x) => x.label.startsWith(l)) ?? { label: l, n: 0, late: 0, in_time: 0 };
  const shy = get('slow', 'It felt uncomfortable'), again = get('asked', 'Yes, asked more than once'), check = get('checked', 'Yes, and it delayed'), trip = get('group', 'Friends on a trip'), big = get('share', 'Over'), small = get('slow', 'The amount felt too small'), forgot = get('slow', 'Someone forgot'), short = get('slow', 'Someone was short'), wrong = get('slow', 'The amount looked wrong');
  const trust = m.compare?.areas.find((a) => a.id === 'trust');
  const parts = [
    { n: s.in_time, label: 'Settled within 7 days', fill: 'bg-brand', ink: 'text-good' },
    { n: s.late, label: 'Took longer than 7 days', fill: 'bg-owe', ink: 'text-bad', more: `${s.still_open} still not fully paid` },
    { n: s.unclear, label: 'Can’t tell', fill: 'bg-mid', ink: 'text-muted' },
  ];
  return (
    <>
      <p className="lead mt-3 max-w-[62ch] text-ink-2">
        {s.answered} people answered our survey, and {s.shared} of them had shared a cost in the last three months. We asked about one real cost that was more than 7 days old. These answers are never mixed with the posts.
      </p>
      <div data-guide="survey" className="card mt-8 p-5 sm:p-8">
        <h3 className="display h3">Did everyone pay within 7 days?</h3>
        <div className="mt-5 flex h-10 gap-[2px] overflow-hidden rounded-md" aria-hidden>{parts.map((p) => <div key={p.label} className={p.fill} style={{ width: `${(100 * p.n) / s.shared}%` }} />)}</div>
        <dl className="mt-5 grid gap-4 sm:grid-cols-3">
          {parts.map((p) => <div key={p.label}><dd className={`text-[32px] font-bold leading-none ${p.ink}`}>{p.n}<span className="text-[17px] text-ink-2"> of {s.shared}</span></dd><dt className="mt-2 text-[17px] font-bold">{p.label}</dt>{p.more && <dd className="text-[15px] text-ink-2">{p.more}</dd>}</div>)}
        </dl>
      </div>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <div className="card p-5 sm:p-8">
          <h3 className="display h3">What slowed it down</h3>
          <Bars rows={s.slow.filter((x) => !x.label.startsWith('Nothing'))} of={s.shared} limit={full ? undefined : 5} />
          <p className="mt-5 text-[14px] text-muted">Orange: took longer than 7 days. Green: within 7 days. Grey: can’t tell. People could pick several.</p>
        </div>
        <div className="card p-5 sm:p-8">
          <h3 className="display h3">What this adds to the posts</h3>
          <ul className="mt-4 space-y-5 text-[17px]">
            <li><b className="block">It agrees that asking is hard.</b><span className="text-ink-2">Asking felt uncomfortable in {shy.late} of the {s.late} slow cases. In {again.late} of them, someone had to ask more than once.</span></li>
            <li><b className="block">It raises a new question about the amount.</b><span className="text-ink-2">{trust && !trust.overdue_ids.length ? 'No post linked a wrong amount to overdue money. But ' : ''}{check.n} of {s.shared} people said that checking the amount delayed the payment, including {check.late} slow cases. Only {wrong.n} said the amount looked wrong or wasn’t clear, so we need to ask what they were checking.</span></li>
            <li><b className="block">It gives reasons that posts rarely show.</b><span className="text-ink-2">Being short of money came up {short.n} times, a small amount {small.n} times, and forgetting or putting it off {forgot.n} times.</span></li>
            <li><b className="block">Trips and bigger amounts look slower.</b><span className="text-ink-2">{trip.late} of {trip.n} trip costs and {big.late} of {big.n} shares over ₹5,000 took longer than 7 days. Some are the same cases, and the numbers are very small.</span></li>
          </ul>
        </div>
      </div>
      {full && (
        <div className="mt-4 grid items-start gap-4 md:grid-cols-2">
          {([['Did checking the amount delay it?', s.checked], ['Did anyone have to ask?', s.asked], ['Was it marked as paid afterwards?', s.marked], ['Who was it with?', s.group], ['How big was one share?', s.share], ['What part did they play?', s.part], ['How do they keep track?', s.track]] as const).map(([t, rows]) => (
            <div key={t} className="card p-5 sm:p-8"><h3 className="display h3">{t}</h3><Bars rows={rows} of={s.shared} /></div>
          ))}
        </div>
      )}
      <div className="mt-4 max-w-[80ch] text-[15px] text-muted">
        <p><b>Read this with care.</b> {s.shared} answers are a clue, not proof. The people are contacts of the researcher, not a sample of Splitwise users, and times are from memory. In {s.clash} answers, some choices don’t fit together. We count them as given. Most people both paid and owed, so we can’t tell which side a reason comes from.</p>
      </div>
      {!full && <a href="#/people" className="btn btn--secondary mt-6">See all the survey answers</a>}
    </>
  );
}
