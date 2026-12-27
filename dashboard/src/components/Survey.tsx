import { useState } from 'react';
import { useIndex, type Survey as Totals, type SurveyCount } from '../data';

// Answers from our own survey, kept as background data. They are never added to the counts of posts, and no finding uses them. Only totals are published.

const SHORT: Record<string, string> = {
  'It felt uncomfortable to ask for the money': 'Asking felt uncomfortable', 'The amount felt too small to bother with': 'The amount felt too small to bother with',
  'Waiting for the trip or month to end, or for all bills to be added': 'Waiting for the trip, the month or the last bill', 'Both: I paid for some things and owed for others': 'Paid for some things and owed for others',
  'I paid first and others owed me': 'Paid first and was owed', 'Someone else paid and I owed them': 'Owed someone else', 'Yes, all of it': 'Yes, all of it', "No, it still showed as owed": 'No, it still showed as owed',
};
const name = (l: string) => (SHORT[l] ?? l).replace(/'/g, '’');

/** Bars split by how long the cost took: orange past 7 days, green within 7 days, grey when we can't tell. */
function Bars({ rows, of, plain }: { rows: SurveyCount[]; of: number; plain?: boolean }) {
  return (
    <ul className="mt-4 space-y-4">
      {rows.map((r) => (
        <li key={r.label}>
          <span className="flex items-baseline justify-between gap-4"><span className="text-[17px] font-bold leading-snug">{name(r.label)}</span><span className="shrink-0 text-[15px] text-ink-2">{r.n} of {of}{!plain && <span className="sr-only">: {r.late} past 7 days, {r.in_time} within 7 days</span>}</span></span>
          <span className="mt-2 flex h-3 overflow-hidden rounded-full bg-surface" aria-hidden>
            <span className="bg-owe" style={{ width: `${(100 * r.late) / of}%` }} /><span className="bg-brand" style={{ width: `${(100 * r.in_time) / of}%` }} /><span className={plain ? 'bg-accent' : 'bg-mid'} style={{ width: `${(100 * (r.n - r.late - r.in_time)) / of}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The other page loads first, so wait for its survey section and then go to it. */
function toAll() {
  let tries = 0;
  const wait = setInterval(() => { const el = document.getElementById('survey-all'); if (el || ++tries > 40) { clearInterval(wait); el?.scrollIntoView({ block: 'start' }); } }, 100);
}

type Asked = Totals['questions'][number];
const KEY = 'Orange: took longer than 7 days. Green: within 7 days. Grey: can’t tell.';

/** One question from the form, with every answer, and the choices nobody picked. */
function Answers({ q, no }: { q: Asked; no: number }) {
  return (
    <>
      <p className="text-[14px] text-muted">Question {no}</p>
      <h3 className="display h3 mt-1">{q.question.replace(/'/g, '’')}</h3>
      <Bars rows={q.options} of={q.of} plain={q.key === 'shared'} />
      {q.none.length > 0 && <p className="mt-5 text-[15px] text-ink-2"><b className="text-ink">Nobody picked:</b> {q.none.map((x) => name(x)).join('; ')}.</p>}
      {q.many && <p className="mt-3 text-[14px] text-muted">People could pick several.</p>}
    </>
  );
}

const LABEL: Record<string, string> = { shared: 'Did they share a cost?', track: 'Which app or method?', group: 'Who was it with?', part: 'Who paid, who owed?', share: 'How much was it?', time: 'How long did it take?', slow: 'What slowed it down?', checked: 'Did anyone check the amount?', asked: 'Did anyone have to ask?', marked: 'Was it marked as paid?' };

/** Every question in one card: pick one to see its answers. */
function Explorer({ questions }: { questions: Asked[] }) {
  const [key, setKey] = useState('track');
  const at = Math.max(0, questions.findIndex((q) => q.key === key));
  return (
    <div className="card mt-4 grid lg:grid-cols-[300px_minmax(0,1fr)]">
      <div className="border-b border-line p-5 lg:border-b-0 lg:border-r lg:p-4">
        <label htmlFor="survey-q" className="text-[15px] font-bold lg:hidden">Pick a question</label>
        <select id="survey-q" className="mt-2 h-12 w-full rounded-md border border-line-strong bg-bg px-3 text-[16px] lg:hidden" value={key} onChange={(e) => setKey(e.target.value)}>
          {questions.map((q, i) => <option key={q.key} value={q.key}>{i + 1}. {LABEL[q.key]}</option>)}
        </select>
        <p className="hidden px-3 pb-2 pt-1 text-[15px] font-bold lg:block">Pick a question</p>
        <ul className="hidden lg:block">
          {questions.map((q, i) => (
            <li key={q.key}><button type="button" aria-pressed={q.key === key} onClick={() => setKey(q.key)}
              className={`flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left text-[16px] ${q.key === key ? 'bg-brand font-bold text-ink' : 'text-ink-2 hover:bg-surface'}`}><span className="w-5 shrink-0 text-right">{i + 1}</span>{LABEL[q.key]}</button></li>
          ))}
        </ul>
      </div>
      <div className="p-5 sm:p-8 lg:min-h-[540px]" aria-live="polite">
        <Answers q={questions[at]} no={at + 1} />
        {key !== 'shared' && <p className="mt-3 text-[14px] text-muted">{KEY}</p>}
      </div>
    </div>
  );
}

/** Background data only: no conclusion on the site uses it. */
export function Survey() {
  const { meta: m } = useIndex();
  const s = m.survey;
  if (!s) return null;
  return (
    <>
      <p className="mt-4 max-w-[70ch] text-[17px] text-ink-2">
        This is extra data, and none of our findings use it. {s.answered} people answered, and {s.shared} of them had shared a cost in the last three months. They are people the researcher knows, so their answers may be alike and can’t stand for all Splitwise users.
      </p>
      <Explorer questions={s.questions} />
      <p className="mt-4 max-w-[80ch] text-[14px] text-muted">Answers are from memory and counted as given. In {s.clash} of them, some choices don’t fit together. Only totals are shown.</p>
    </>
  );
}

/** One quiet line on the home page. */
export function SurveyLink() {
  const s = useIndex().meta.survey;
  if (!s) return null;
  return (
    <p className="text-[16px] text-ink-2"><b className="text-ink">Extra data:</b> we also ran a small survey of {s.answered} people. Our findings don’t use it. <a href="#/people" onClick={toAll} className="link">See the user survey</a></p>
  );
}
