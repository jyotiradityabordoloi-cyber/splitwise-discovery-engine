import type { Area, Detective, Meta, Post } from '../data';
import { askedGraph, graph, sides, type By } from './graph.js';
import { topicsOf } from './topics.js';

// The analyses the question box can show. Every chart and table is counted from the exported data, so the AI never supplies a number.
// Runs in the browser and on the server, so it must not import React. It covers problems only, never solutions.

export const KINDS = ['main', 'top', 'graph', 'sides', 'rank', 'compare', 'area', 'why', 'pmtest', 'rice', 'whys', 'needs', 'metric', 'influence', 'measure', 'differs', 'steps', 'brief', 'bias', 'quality', 'data', 'gaps', 'survey', 'who', 'against', 'overdue', 'size', 'leave', 'phones', 'method', 'ratings', 'topics', 'annoys', 'price', 'wants', 'likes', 'solution', 'posts', 'none'] as const;
export type Kind = (typeof KINDS)[number];
export interface Req { kind: Kind; areas?: string[]; q?: string; n?: number; of?: string; by?: By; sides?: string[] }
export interface Row { label: string; n: number; red?: number; ids?: string[]; show?: string }
export interface Answer {
  title: string; text: string[]; unknown?: string;
  /** The posts behind the answer, when they are not the ones counted in the chart. */
  ids?: string[];
  chart?: { title: string; rows: Row[]; red?: string };
  table?: { head: string[]; rows: string[][] };
  /** One card for each problem, with a real quote. */
  cards?: { title: string; count: string; need: string; quote?: string; ids: string[] }[];
  link?: { route: string; at: string; label: string };
  next: { label: string; req: Req }[];
}

const pct = ([n, of]: [number, number]) => `${Math.round((100 * n) / Math.max(1, of))}%`;
const LINK = { linked: 'Yes, linked', hint: 'Only a hint', none: 'Not shown' };
const ASK: Record<string, { label: string; req: Req }> = {
  main: { label: 'What is the main problem?', req: { kind: 'main' } },
  top: { label: 'What are the top 3 problems?', req: { kind: 'top', n: 3 } },
  all: { label: 'Compare all the problems', req: { kind: 'compare', areas: ['all'] } },
  graph: { label: 'Graph price complaints by star rating', req: { kind: 'graph', of: 'costs', by: 'stars' } },
  rank: { label: 'How many problems are there?', req: { kind: 'rank' } },
  compare: { label: 'Compare the top problems', req: { kind: 'compare', areas: ['avoid', 'trust', 'ask'] } },
  why: { label: 'Why work on this problem?', req: { kind: 'why' } },
  pmtest: { label: 'Which problems are urgent and widespread?', req: { kind: 'pmtest' } },
  whys: { label: 'Ask “why” until the evidence stops', req: { kind: 'whys' } },
  needs: { label: 'What do people need?', req: { kind: 'needs' } },
  metric: { label: 'Why the 7-day goal?', req: { kind: 'metric' } },
  influence: { label: 'What can the app influence?', req: { kind: 'influence' } },
  measure: { label: 'How would you measure each part?', req: { kind: 'measure' } },
  differs: { label: 'Do groups behave differently?', req: { kind: 'differs' } },
  steps: { label: 'Where do people get stuck?', req: { kind: 'steps' } },
  bias: { label: 'Are complaints misleading us?', req: { kind: 'bias' } },
  quality: { label: 'Can I trust this?', req: { kind: 'quality' } },
  gaps: { label: 'What don’t we know yet?', req: { kind: 'gaps' } },
  late: { label: 'Why do friends pay back late?', req: { kind: 'whys' } },
  likes: { label: 'What do people like?', req: { kind: 'likes' } },
  annoys: { label: 'What annoys people most?', req: { kind: 'annoys' } },
  wants: { label: 'What do people ask for?', req: { kind: 'wants' } },
  price: { label: 'What do people say about ads and price?', req: { kind: 'price' } },
  ratings: { label: 'How do people rate Splitwise?', req: { kind: 'ratings' } },
  who: { label: 'Who has this problem?', req: { kind: 'who' } },
  against: { label: 'What goes against it?', req: { kind: 'against' } },
  overdue: { label: 'Show the overdue posts', req: { kind: 'overdue' } },
  leave: { label: 'Why do people leave Splitwise?', req: { kind: 'leave' } },
  survey: { label: 'What did people say in the survey?', req: { kind: 'survey' } },
  topics: { label: 'What do reviews talk about?', req: { kind: 'topics' } },
  trust: { label: 'Do people trust the amount?', req: { kind: 'area', areas: ['trust'] } },
};
/** Everyday questions for the start of the question box, open ones first. */
export const STARTERS = ['top', 'compare', 'graph', 'likes', 'annoys', 'wants', 'late', 'main', 'pmtest', 'quality'].map((k) => ASK[k]);
const next = (...k: string[]) => k.map((x) => ASK[x]);

const STEPS: Record<string, string> = {
  add: 'Adding the expense', split: 'Agreeing on the split', check_amount: 'Checking the amount', who_to_pay: 'Knowing who to pay', ask: 'Asking for the money', pay: 'Sending the money', mark_paid: 'Marking it as paid',
};
/** What to ask about each step. People remember one real expense better than what they “usually” do. */
const STEP_ASK: Record<string, string> = {
  add: 'How long after paying did you add it?', split: 'Did anyone question how it was split?', check_amount: 'Did you check the amount? Did it look right?', who_to_pay: 'Was it clear who to pay, and how much?',
  ask: 'Did anyone bring up the money? After how long?', pay: 'When did you pay, and how: the app, UPI or cash?', mark_paid: 'Did anyone mark it as paid? When?',
};
/** Who holds the key to each problem. This is our own reading, and the answer says so. */
const SIDES: { label: string; ids: string[] }[] = [
  { label: 'Mostly the app', ids: ['trust', 'close', 'add', 'app', 'who', 'price'] }, { label: 'Mostly the people', ids: ['avoid', 'ask', 'split', 'final'] }, { label: 'Fixed by how payments work', ids: ['pay'] },
];
const LIKES: Record<string, string> = {
  tracks: 'Keeps track of who owes what', easy: 'Easy to use', trips: 'Great for trips', does_maths: 'Does the maths for you', home: 'Good for flatmates and couples', settles: 'Helps people settle up', less_awkward: 'Avoids awkward money talks',
};

const areaRow = (a: Area): Row => ({ label: a.title, n: a.ids.length, red: a.overdue_ids.length, ids: a.ids });
/** The problems most tied to the 7-day goal come first, then the ones with the most posts. */
const byGoal = (l: Area[]) => [...l].sort((a, b) => b.overdue_ids.length - a.overdue_ids.length || b.ids.length - a.ids.length);
/** A short real quote whose own words are about the problem, from an overdue post first. No quote is better than one that doesn't fit. */
function quoteFor(a: Area, posts: Post[]) {
  const fits = AREA_WORDS.find(([id]) => id === a.id)![1];
  const list = posts.filter((p) => a.ids.includes(p.id) && p.quote_ok && !p.english && p.lang === 'english' && fits.test(String(p.tags.evidence_quote).toLowerCase()) && String(p.tags.evidence_quote ?? '').length > 35 && String(p.tags.evidence_quote).length < 170);
  return String((list.find((p) => a.overdue_ids.includes(p.id)) ?? list[0])?.tags.evidence_quote ?? '') || undefined;
}
const RED = 'Orange: posts about overdue money';

export function build(m: Meta, d: Detective | null, req: Req, posts: Post[]): Answer {
  const o = m.compare!;
  const p = o.problem;
  const by = (id: string) => o.areas.find((a) => a.id === id);
  const picked = [...new Set(req.areas ?? [])].map(by).filter(Boolean) as Area[];
  const total = m.tagging.relevant;

  switch (req.kind) {
    case 'main': return {
      title: 'The main problem',
      text: [p.statement, `${p.overdue_ids.length} of the ${o.overdue} posts about overdue money are about this.`],
      chart: { title: 'Posts about overdue money, by problem', rows: o.areas.filter((a) => a.overdue_ids.length).map((a) => ({ label: a.title, n: a.overdue_ids.length, ids: a.overdue_ids })) },
      unknown: p.unknown, link: { route: 'opportunities', at: '[data-guide="answer"]', label: 'Show me our full answer' }, next: next('why', 'whys', 'compare'),
    };
    case 'graph': return graph(m, posts, req);
    case 'sides': return sides(m, posts, req);
    case 'top': {
      const n = Math.min(o.areas.length, Math.max(2, Math.round(req.n ?? 3)));
      const late = byGoal(o.areas).slice(0, n), loud = [...o.areas].sort((a, b) => b.ids.length - a.ids.length).slice(0, n);
      const none = late.filter((a) => !a.overdue_ids.length).length, one = late.filter((a) => a.overdue_ids.length === 1);
      return {
        title: `The top ${n} problems`,
        text: [`We put the ones most tied to late money first, because the goal is settling within 7 days. “${late[0].title}” leads, with ${late[0].overdue_ids.length} of the ${o.overdue} overdue posts.`,
          ...(loud[0].id === late[0].id ? [] : [`The most talked about is a different one: “${loud[0].title}”, with ${loud[0].ids.length} posts and ${loud[0].overdue_ids.length || 'none'} about overdue money.`])],
        chart: { title: 'Posts about each one', rows: late.map(areaRow), red: RED },
        cards: late.map((a) => ({ title: a.title, count: `${a.overdue_ids.length} overdue, ${a.ids.length} posts in all`, need: a.need, quote: quoteFor(a, posts), ids: a.ids })),
        table: { head: ['Place', 'Most tied to late money', 'Most talked about'], rows: late.map((a, i) => [String(i + 1), `${a.title} (${a.overdue_ids.length})`, `${loud[i].title} (${loud[i].ids.length})`]) },
        unknown: [one.length ? `“${one[0].title}” is there because of just 1 overdue post, so its place isn’t certain.` : '', none ? `Problems after the first ${n - none} have no overdue posts, so we order them by number of posts.` : ''].filter(Boolean).join(' ') || undefined,
        link: { route: 'opportunities', at: '[data-guide="problems"]', label: 'Show me all the problems' },
        next: [{ label: 'Compare these side by side', req: { kind: 'compare', areas: late.slice(0, 4).map((a) => a.id) } }, ASK.all, { label: 'Graph the first one by source', req: { kind: 'graph', of: late[0].id, by: 'source' } }],
      };
    }
    case 'rank': {
      const list = [...o.areas].sort((a, b) => b.ids.length - a.ids.length);
      const late = [...o.areas].sort((a, b) => b.overdue_ids.length - a.overdue_ids.length)[0];
      return {
        title: `The ${list.length} problems we found`,
        text: [`“${list[0].title}” has the most posts, with ${list[0].ids.length}. But “${late.title}” has the most about overdue money, with ${late.overdue_ids.length}. Our goal is about late money, so that matters more.`],
        chart: { title: `Posts about each problem, out of ${total}`, rows: list.map(areaRow), red: RED },
        link: { route: 'opportunities', at: '[data-guide="problems"]', label: 'Show me all the problems' }, next: next('pmtest', 'compare', 'bias'),
      };
    }
    case 'compare': {
      if (req.areas?.includes('all')) {
        const every = byGoal(o.areas), loudest = [...o.areas].sort((a, b) => b.ids.length - a.ids.length)[0];
        return {
          title: `All ${every.length} problems, side by side`,
          text: [`“${every[0].title}” is most tied to late money, with ${every[0].overdue_ids.length} of the ${o.overdue} overdue posts. “${loudest.title}” has the most posts, with ${loudest.ids.length}. Only ${every.filter((a) => a.overdue_ids.length).length} of the ${every.length} problems have any overdue posts.`],
          chart: { title: `Posts about each problem, out of ${total}`, rows: every.map(areaRow), red: RED },
          table: { head: ['Problem', 'In complaints', 'In other posts', 'Pain, 0 to 3', 'Tied to late money'], rows: every.map((a) => [a.title, pct(a.in_complaints), pct(a.in_others), a.pain.toFixed(1), LINK[a.link]]) },
          unknown: 'Which of these causes late payment. Coming up together isn’t proof, and many of these have very few posts.',
          link: { route: 'opportunities', at: '[data-guide="problems"]', label: 'Show me the full comparison' }, next: next('top', 'why', 'bias'),
        };
      }
      const list = (picked.length > 1 ? picked : [...new Set([...picked, by('avoid')!, by('trust')!, by('ask')!])]).slice(0, 4);
      const most = [...list].sort((a, b) => b.ids.length - a.ids.length)[0];
      const late = [...list].sort((a, b) => b.overdue_ids.length - a.overdue_ids.length)[0];
      const first = most.id === late.id
        ? `“${most.title}” has the most posts, with ${most.ids.length}${late.overdue_ids.length ? `, and the most about overdue money, with ${late.overdue_ids.length}` : ''}.`
        : `“${most.title}” has more posts, with ${most.ids.length}. But “${late.title}” matters more for our goal: ${late.overdue_ids.length} of its ${late.ids.length} posts are about overdue money.`;
      const careful = list.filter((a) => a.caution);
      return {
        title: 'Side by side',
        text: [first, ...(late.overdue_ids.length ? [] : ['None of these problems has a post about overdue money, so we can’t say which one makes people pay late.'])],
        chart: { title: 'Posts about each problem', rows: list.map(areaRow), red: RED },
        table: { head: ['', ...list.map((a) => a.title)], rows: [
          ['Linked to overdue money', ...list.map((a) => LINK[a.link])],
          ['Complaints that mention it', ...list.map((a) => pct(a.in_complaints))],
          ['Other posts that mention it', ...list.map((a) => pct(a.in_others))],
          ['Separate places', ...list.map((a) => String(a.threads))],
          ['Pain, 0 to 3', ...list.map((a) => a.pain.toFixed(1))],
        ] },
        unknown: careful.length ? `Read “${careful[0].title}” with care. ${careful[0].caution}` : undefined,
        link: { route: 'opportunities', at: '[data-guide="problems"]', label: 'Show me the full comparison' }, next: next('why', 'pmtest', 'bias'),
      };
    }
    case 'area': {
      const a = picked[0] ?? by('avoid')!;
      return {
        title: a.title,
        text: [a.need, `${a.ids.length} of the ${total} posts about paying back mention this. ${a.overdue_ids.length ? `${a.overdue_ids.length} of them are about overdue money.` : 'None of them is about overdue money.'} The pain score is ${a.pain.toFixed(1)} out of 3, judged by one AI.`],
        chart: { title: 'Does it come up only in complaints?', rows: [
          { label: 'Complaints that mention it', n: Math.round((100 * a.in_complaints[0]) / a.in_complaints[1]), show: pct(a.in_complaints) },
          { label: 'Other posts that mention it', n: Math.round((100 * a.in_others[0]) / a.in_others[1]), show: pct(a.in_others) }] },
        unknown: a.caution, link: { route: 'opportunities', at: `#area-${a.id}`, label: 'Show me the evidence' },
        next: [{ label: 'Graph it by source', req: { kind: 'graph', of: a.id, by: 'source' } }, { label: 'Compare it with others', req: { kind: 'compare', areas: [a.id, ...['avoid', 'trust', 'ask'].filter((x) => x !== a.id)].slice(0, 3) } }, ...next('top', 'gaps')],
      };
    }
    case 'why': {
      const [avoid, trust] = [by('avoid')!, by('trust')!];
      return {
        title: 'Why this problem?',
        text: [`Because it is the one most tied to our goal, getting expenses settled within 7 days. ${p.overdue_ids.length} of the ${o.overdue} posts about overdue money are about it.`,
          `“${trust.title}” has more posts, but ${trust.overdue_ids.length || 'none'} of its ${trust.ids.length} are about overdue money.`],
        table: { head: ['A PM would ask', 'What we found'], rows: [
          ['Is it tied to the goal?', `Yes. The link between “${avoid.title}” and overdue money holds whichever source we remove.`],
          ['Is it widespread?', `Partly. It comes up in ${p.ids.length} of ${total} posts. We can’t say how many users that is.`],
          ['Is it painful?', `“${avoid.title}” scores ${avoid.pain.toFixed(1)} out of 3. One AI judged this.`],
          ['Do we know the cause?', `No. ${p.unknown}`],
        ] },
        unknown: `What would change our mind: ${p.change_mind}`,
        link: { route: 'opportunities', at: '[data-guide="answer"]', label: 'Show me the full reasoning' }, next: next('whys', 'compare', 'gaps'),
      };
    }
    case 'pmtest': {
      const list = picked.length ? picked.slice(0, 5) : ['avoid', 'ask', 'trust', 'split', 'close'].map((x) => by(x)!);
      return {
        title: 'Urgent, widespread, worth paying for?',
        text: ['Product managers often test a problem with these three questions. Our posts can help with the first two.',
          `${(() => { const l = list.filter((a) => a.link === 'linked').map((a) => `“${a.title}”`); return l.length ? `Only ${l.join(' and ')} ${l.length > 1 ? 'are' : 'is'} clearly linked to overdue money.` : 'None of these is clearly linked to overdue money.'; })()} No post tells us if anyone would pay to have a problem solved.`],
        table: { head: ['Problem', 'Urgent for the goal?', 'Widespread?', 'Would people pay?'], rows: list.map((a) => [a.title, LINK[a.link], `${a.ids.length} posts, ${a.threads} ${a.threads === 1 ? 'place' : 'places'}`, 'Not known']) },
        unknown: 'If people would pay. We need to ask them.', link: { route: 'opportunities', at: '[data-guide="problems"]', label: 'Show me the problems' }, next: next('why', 'needs', 'gaps'),
      };
    }
    case 'rice': return {
      title: 'Can we give each problem a RICE score?',
      text: ['Not honestly. RICE combines reach, impact, confidence and effort, and our posts can’t give us most of those numbers. So we compare the problems on what we can count.'],
      table: { head: ['RICE needs', 'What we have'], rows: [
        ['Reach: how many users', 'Posts, not users. Only Splitwise’s own data can show this.'],
        ['Impact: how much it moves the goal', 'Not known. We can only see which problems come up with overdue money.'],
        ['Confidence: how sure we are', 'Yes, partly. We show how strong the evidence is for each problem.'],
        ['Effort: how hard it is to build', 'Not yet. It needs a solution first, and this part stops at problems.'],
      ] },
      link: { route: 'opportunities', at: '[data-guide="problems"]', label: 'Show me how we compare them' }, next: next('pmtest', 'compare', 'rank'),
    };
    case 'whys': {
      const [avoid, ask] = [by('avoid')!, by('ask')!];
      return {
        title: 'Why friends pay back late',
        ids: m.late.overdue_ids,
        text: ['Mostly because one friend hasn’t paid, and asking for the money can feel awkward. We don’t yet know why the other person waits. Here is how far the posts take us when we keep asking “why”.'],
        table: { head: ['Why?', 'What the posts say'], rows: [
          ['1. Why is the expense still open?', `Mostly because a friend hasn’t paid. That’s in ${avoid.overdue_ids.length} of the ${o.overdue} posts about overdue money.`],
          ['2. Why hasn’t it been sorted out?', `Asking can feel awkward, which comes up in ${ask.overdue_ids.length} of them. But in ${p.asked_ids.length}, the person had already asked and still wasn’t paid.`],
          ['3. Why does the other person wait?', `We don’t know. Only ${m.late.written_by_ower} of the ${m.late.ids.length} posts about unsettled money ${m.late.written_by_ower === 1 ? 'was' : 'were'} written by someone who owes.`],
        ] },
        unknown: `Our guess, with no post to show it yet: ${p.guess}`, link: { route: 'opportunities', at: '[data-guide="answer"]', label: 'Show me our full answer' }, next: next('gaps', 'why', 'steps'),
      };
    }
    case 'needs': {
      const list = picked.length ? picked.slice(0, 5) : ['avoid', 'ask', 'trust', 'split', 'close'].map((x) => by(x)!);
      return {
        title: 'What people need',
        text: ['These are the needs behind the biggest problems. AI wrote them from the posts.'],
        table: { head: ['Problem', 'The need behind it'], rows: list.map((a) => [a.title, a.need]) },
        unknown: 'Whether meeting any of these needs would make people pay sooner.', link: { route: 'questions', at: '#b9', label: 'Show me the needs people mention' }, next: next('pmtest', 'steps', 'gaps'),
      };
    }
    case 'metric': return {
      title: 'The 7-day goal',
      text: ['The brief sets the goal: more shared expenses fully settled within 7 days of being added. An expense counts only when everyone has paid.',
        `Posts can show what gets in the way, but not the percentage itself. Only Splitwise’s own data can.`],
      chart: { title: `What the ${total} posts about paying back say`, rows: [
        { label: 'Money isn’t settled yet', n: m.late.ids.length, ids: m.late.ids }, { label: 'Money is overdue or refused', n: m.late.overdue_ids.length, ids: m.late.overdue_ids },
        { label: 'Clearly past 7 days', n: m.late.over_7_ids.length, ids: m.late.over_7_ids }, { label: 'Paid within about a week', n: m.late.fast_ids.length, ids: m.late.fast_ids }] },
      unknown: 'What share of expenses is settled within 7 days today.', link: { route: 'tour/1', at: 'h1', label: 'Show me the goal' }, next: next('influence', 'measure', 'differs'),
    };
    case 'influence': {
      const rows = SIDES.map((s) => { const l = s.ids.map((x) => by(x)!); return { ...s, l, ids: [...new Set(l.flatMap((a) => a.ids))], red: [...new Set(l.flatMap((a) => a.overdue_ids))].length }; });
      const [app, people] = rows;
      return {
        title: 'What the app can influence, and what people decide',
        text: [`The app controls the record: adding the expense, showing the right amount, saying who owes whom, and marking it as paid. The people decide the rest: agreeing on the split, asking for the money, and actually paying.`,
          `Late money sits mostly on the people’s side. ${people.red} overdue posts are about their problems, and ${app.red} ${app.red === 1 ? 'is' : 'are'} about the app’s. So the app can make paying easier, but it can’t decide when someone pays.`],
        chart: { title: 'Posts about each side’s problems', rows: rows.map((r) => ({ label: r.label, n: r.ids.length, red: r.red, ids: r.ids })), red: RED },
        table: { head: ['Problem', 'Who holds the key', 'Overdue posts'], rows: rows.flatMap((r) => r.l.map((a) => [a.title, r.label, `${a.overdue_ids.length} of ${a.ids.length}`])) },
        unknown: 'We sorted the problems into these sides ourselves. Some sit in between: a clear, trusted amount is the app’s job, but it may also make asking easier. The gap in overdue posts is also partly by definition, because a friend not paying is what makes money late.',
        link: { route: 'opportunities', at: '[data-guide="problems"]', label: 'Show me all the problems' }, next: next('measure', 'differs', 'steps'),
      };
    }
    case 'measure': return {
      title: 'How to measure each part',
      text: ['Ask people about the last cost they really shared, not what they usually do. The two dates that matter most are when it was added and when the last person paid.',
        `Public posts help in a different way. They show where people get stuck, but they rarely give dates: only ${m.late.over_7_ids.length} clearly passed 7 days, and ${m.late.fast_ids.length} describe paying within about a week.`],
      table: { head: ['Part', 'Ask a user', 'Posts about it'], rows: Object.entries(STEPS).map(([k, label]) => [label, STEP_ASK[k], String(d?.steps[k]?.length ?? 0)]) },
      ids: [...new Set(Object.keys(STEPS).flatMap((k) => d?.steps[k] ?? []))],
      unknown: 'The real percentage. A few people’s answers can show reasons and rough timing, and only Splitwise’s own data can show how many expenses settle within 7 days. We wrote these questions ourselves, so try them on a few people first.',
      link: { route: 'home', at: '#steps', label: 'Show me each step' }, next: next('influence', 'differs', 'gaps'),
    };
    case 'differs': {
      const about = posts.filter((x) => x.tags.relevance === 'settling_or_sharing');
      const named: [string, string][] = [['Friends', 'friends_general'], ['Trips', 'trip'], ['Flatmates', 'flatmates'], ['Couples', 'couple'], ['Colleagues', 'colleagues']];
      const rows = named.map(([label, k]) => { const l = about.filter((x) => x.tags.group_type === k); const n = (ids: string[]) => l.filter((x) => ids.includes(x.id)).length; return { label, l, open: n(m.late.ids), late: n(m.late.overdue_ids), fast: n(m.late.fast_ids) }; });
      const says = (k: string) => about.filter((x) => !['unknown', 'na', '', 'undefined'].includes(String(x.tags[k]))).length;
      return {
        title: 'Do groups and expenses behave differently?',
        text: ['We can’t tell yet. Unsettled money comes up with several kinds of group, but there are too few posts to say who pays back faster.',
          `For the expense itself we know even less. Only ${says('amount')} of the ${total} posts about paying back give a sense of the amount, and ${says('group_size')} give the group’s size.`],
        chart: { title: 'Posts about paying back that name the group', rows: rows.map((r) => ({ label: r.label, n: r.l.length, red: r.late, ids: r.l.map((x) => x.id) })), red: RED },
        table: { head: ['Group', 'Not settled yet', 'Overdue', 'Paid within about a week'], rows: rows.map((r) => [r.label, `${r.open} of ${r.l.length}`, `${r.late} of ${r.l.length}`, `${r.fast} of ${r.l.length}`]) },
        unknown: 'Whether trips, flatmates, small bills or big bills settle faster. More posts about friends only means more people wrote about friends.',
        link: { route: 'questions', at: '#b8', label: 'Show me this question' }, next: [{ label: 'Compare trips and flatmates', req: { kind: 'sides', sides: ['trips', 'flatmates'] } }, ...next('measure', 'influence')],
      };
    }
    case 'steps': {
      const rows = Object.entries(STEPS).map(([k, label]) => ({ label, n: d?.steps[k]?.length ?? 0, ids: d?.steps[k] ?? [] })).sort((a, b) => b.n - a.n);
      return {
        title: 'Where people get stuck',
        text: [`Most posts are about “${rows[0].label.toLowerCase()}”, with ${rows[0].n}. Next is “${rows[1].label.toLowerCase()}”, with ${rows[1].n}.`],
        chart: { title: 'Posts about each step', rows }, unknown: 'How long each step takes. Posts rarely give dates.',
        link: { route: 'home', at: '#steps', label: 'Show me each step' }, next: next('whys', 'rank', 'needs'),
      };
    }
    case 'brief': {
      const q = m.brief.find((x) => x.id === req.q) ?? m.brief[0];
      return {
        title: q.question, text: [q.answer, `We have ${q.strength} evidence for this.`],
        chart: { title: 'Posts that mention it', rows: q.facts.map((f) => ({ label: f.label, n: f.ids.length, ids: f.ids })) },
        unknown: q.unknown, link: { route: 'questions', at: `#${q.id}`, label: 'Show me this question' }, next: next('main', 'gaps', 'quality'),
      };
    }
    case 'bias': {
      const list = ['trust', 'avoid', 'ask', 'split'].map((x) => by(x)!);
      const t = list[0];
      return {
        title: 'Are complaints misleading us?',
        text: [`They could, so we checked. “${t.title}” comes up in ${pct(t.in_complaints)} of complaints but only ${pct(t.in_others)} of other posts. It may look bigger online than it is.`,
          `People who settle quietly are mostly missing. Only ${m.late.fast_ids.length} posts describe paying within about a week.`],
        table: { head: ['Problem', 'In complaints', 'In other posts'], rows: list.map((a) => [a.title, pct(a.in_complaints), pct(a.in_others)]) },
        link: { route: 'opportunities', at: '[data-guide="bias"]', label: 'Show me this check' }, next: next('quality', 'gaps', 'main'),
      };
    }
    case 'quality': {
      const v = m.validation?.results.find((r) => r.field === 'relevance');
      const h = m.human_check;
      const q = m.checks.quotes;
      return {
        title: 'Can you trust it?',
        text: ['Trust the main direction, not the exact counts. The posts are real, but there are few about overdue money, and people have checked only some of the labels.'],
        table: { head: ['Check', 'Result'], rows: [
          ...(v ? [['Two AIs agree on the topic', `${Math.round(100 * v.agreement)}% of ${v.n} posts. The target was ${Math.round(100 * m.validation!.targets.agreement)}%, so we count a post only when both agree.`]] : []),
          ['Quotes match the post', `${pct([q.found, q.found + q.not_found])}. We hide the rest.`],
          ...(m.quote_check?.human_done ? [['A person checks quotes against the full post', `${m.quote_check.human_right} of ${m.quote_check.human_done} fairly show what the writer means, and the label fits ${m.quote_check.label_right ?? 0}.`]] : []),
          ...(h ? [['A person agrees money is overdue', `They agreed on ${h.late_agreed} of the ${h.late_seen} overdue posts they read.`], ['A person spots posts the AIs rejected', `${h.off_topic_caught} of ${h.off_topic_seen}. They would have counted ${h.off_topic_caught === 0 ? 'all of them' : 'the others'}.`]] : []),
        ] },
        unknown: 'If other people would label the posts the same way. Only one person has checked so far.',
        link: { route: 'method', at: '[data-guide="quality"]', label: 'Show me every check' }, next: next('bias', 'gaps', 'main'),
      };
    }
    case 'data': return {
      title: 'What we read',
      text: [`We collected ${m.collection.collected.toLocaleString('en-IN')} public posts. AI read ${m.tagging.tagged.toLocaleString('en-IN')} of them, and ${total} are about sharing costs or paying back.`],
      chart: { title: 'Posts about paying back, by source', rows: m.collection.sources.filter((s) => s.about_settling).map((s) => ({ label: s.platform === 'splitwise' ? `${s.name} on iPhone` : s.name, n: s.about_settling })).sort((a, b) => b.n - a.n) },
      table: { head: ['Source', 'All posts collected'], rows: [...m.collection.sources].sort((a, b) => b.collected - a.collected).map((s) => [s.platform === 'splitwise' ? `${s.name} on iPhone` : s.name, s.collected.toLocaleString('en-IN')]) },
      unknown: 'Where every writer lives. We choose sources from India, but some sites don’t say.', link: { route: 'tour/2', at: 'h1', label: 'Show me the sources' }, next: next('quality', 'bias', 'main'),
    };
    case 'gaps': return {
      title: 'What we don’t know yet',
      text: ['These are the gaps that matter most. Public posts can’t fill them, so the next step is to talk to people.'],
      table: { head: ['We don’t know', 'Why not'], rows: [
        ['Why the person who owes waits', `Only ${m.late.written_by_ower} of the ${m.late.ids.length} posts about unsettled money ${m.late.written_by_ower === 1 ? 'was' : 'were'} written by them.`],
        ['What groups who settle fast do differently', `Only ${m.late.fast_ids.length} posts describe it.`],
        ['How often expenses pass 7 days', 'Only Splitwise’s own data can show this.'],
        ['If trips, flatmates and colleagues differ', 'Very few posts say both the group and how long it took.'],
      ] },
      link: { route: 'home', at: '#ask-next', label: 'Show me what we would ask' }, next: next('whys', 'quality', 'main'),
    };
    case 'survey': {
      const s = m.survey;
      if (!s) return { title: 'The survey has no answers yet', text: ['Nothing to show yet.'], next: next('gaps', 'main') };
      return {
        title: 'Our user survey',
        text: [`This is extra data, and none of our findings use it. ${s.answered} people answered, and ${s.shared} of them had shared a cost.`],
        chart: { title: `How long it took until everyone paid, out of ${s.shared} people`, rows: s.questions.find((x) => x.key === 'time')!.options.map((r) => ({ label: r.label, n: r.n })) },
        unknown: 'They are people the researcher knows, so their answers may be alike and can’t stand for all Splitwise users.',
        link: { route: 'people', at: '#survey-all', label: 'Show me the survey' }, next: next('late', 'main', 'gaps'),
      };
    }
    case 'who': {
      const mine = posts.filter((x) => p.ids.includes(x.id));
      const GROUPS: [string, string[]][] = [['Friends', ['friends_general']], ['Trips', ['trip']], ['Flatmates', ['flatmates']], ['Colleagues', ['colleagues']], ['Couples or family', ['couple', 'family']], ['Doesn’t say', ['unknown', 'multiple', 'event']]];
      const rows = GROUPS.map(([label, k]) => { const l = mine.filter((x) => k.includes(String(x.tags.group_type))); return { label, n: l.length, ids: l.map((x) => x.id) }; }).filter((x) => x.n);
      const paid = mine.filter((x) => x.tags.speaker_role === 'paid_first_is_owed').length;
      return {
        title: 'Who has this problem', ids: p.ids,
        text: [`Mostly the person who paid first and is waiting for the money. They wrote ${paid} of the ${mine.length} posts about the main problem.`, 'It comes up with friends, on trips and between flatmates. There are too few posts to say which group has it worst.'],
        chart: { title: `The ${mine.length} posts about the main problem, by group`, rows },
        unknown: 'We mostly hear from the person who is owed. The person who owes rarely posts.', link: { route: 'people', at: 'h1', label: 'Show me who says what' }, next: next('against', 'gaps', 'main'),
      };
    }
    case 'against': {
      const [avoid, ask, trust] = [by('avoid')!, by('ask')!, by('trust')!];
      return {
        title: 'What goes against our main problem', ids: [...new Set([...p.asked_ids, ...avoid.against_ids, ...ask.against_ids])],
        text: ['Some evidence does, and it matters. Our main problem is a strong lead, not a proven cause.'],
        table: { head: ['What we found', 'Why it matters'], rows: [
          [`In ${p.asked_ids.length} of the ${o.overdue} overdue posts, the person had already asked and still wasn’t paid.`, 'So finding it hard to ask can’t be the whole story.'],
          [`${avoid.against_ids.length + ask.against_ids.length} posts go against one of its two parts: a friend not paying, or asking feeling awkward.`, 'It isn’t true for everyone.'],
          [`“${trust.title}” has ${trust.ids.length} posts, more than the ${p.ids.length} about our main problem.`, `But ${trust.overdue_ids.length === 0 ? 'none' : trust.overdue_ids.length} of them ${trust.overdue_ids.length === 1 ? 'is' : 'are'} about overdue money.`],
          [`${avoid.overdue_ids.length} of the ${avoid.ids.length} posts about a friend not paying are about overdue money.`, 'That is partly by definition: not paying is what makes money late. It shows that it happens, not why.'],
        ] },
        unknown: `What would change our mind: ${p.change_mind}`, link: { route: 'opportunities', at: '[data-guide="answer"]', label: 'Show me our full answer' }, next: next('gaps', 'bias', 'quality'),
      };
    }
    case 'overdue': {
      const n = m.late.overdue_ids.length;
      const src = [...new Set(posts.filter((x) => m.late.overdue_ids.includes(x.id)).map((x) => x.platform))].length;
      return {
        title: 'Posts about overdue money', ids: m.late.overdue_ids,
        text: [`${n} posts say the money is late or someone refuses to pay. They come from ${src} kinds of sources, and both AIs agreed on each one. Only ${m.late.over_7_ids.length} clearly passed 7 days.`],
        chart: { title: 'Which problem they are about', rows: o.areas.filter((a) => a.overdue_ids.length).map((a) => ({ label: a.title, n: a.overdue_ids.length, ids: a.overdue_ids })) },
        unknown: 'How often this happens. One post can be about more than one problem.', link: { route: 'home', at: '#answer', label: 'Show me what they point to' }, next: next('whys', 'who', 'against'),
      };
    }
    case 'size': return {
      title: 'How many people have this problem?',
      text: ['We can’t tell. Posts show that a problem exists and what it feels like, not how many users have it. Only Splitwise’s own data can show that.', `What we can count is posts: ${p.ids.length} of the ${total} about paying back are about our main problem.`],
      chart: { title: 'What we can count', rows: [{ label: 'Posts about paying back', n: total }, { label: 'About the main problem', n: p.ids.length, ids: p.ids }, { label: 'About the main problem, and overdue', n: p.overdue_ids.length, ids: p.overdue_ids }] },
      unknown: 'The share of Splitwise users who wait more than 7 days for their money.', link: { route: 'home', at: '#ask-next', label: 'Show me what we would ask' }, next: next('gaps', 'metric', 'main'),
    };
    case 'leave': {
      const t = topicsOf(posts);
      const l = t.price.find((x) => x.label.startsWith('Leaving'))!;
      return {
        title: 'Why people talk about leaving Splitwise', ids: l.ids,
        text: [`We can only answer part of this. ${l.n} of the ${t.costs} reviews about price, ads and limits also mention leaving or looking for another app.`],
        chart: { title: `What the ${t.costs} reviews mention`, rows: t.price },
        unknown: 'We looked for this only in reviews about price, so we can’t say price is the main reason. A review also doesn’t show that someone really left.',
        link: { route: 'home', at: '#price', label: 'Show me the breakdown' }, next: next('price', 'annoys', 'likes'),
      };
    }
    case 'method': return {
      title: 'How this goes beyond reading reviews',
      text: ['Reading reviews tells you what people complain about most. We asked a different question: which problems come up when money is actually late?'],
      table: { head: ['What we do', 'What it gives you'], rows: [
        [`A second AI re-reads every post about paying back. ${total} were kept.`, 'One AI’s mistakes are less likely to get through.'],
        [`We compare ${o.areas.length} problems against the 7-day goal.`, 'The loudest complaint doesn’t win by default.'],
        ['We compare complaints with other posts.', 'You can see which problems only look big online.'],
        ['Every count opens the posts behind it.', 'You can check us.'],
      ] },
      unknown: 'Whether the AI’s labels are right. A person has checked only a few of them.', link: { route: 'method', at: '#log', label: 'Show me the AI evidence log' }, next: next('quality', 'bias', 'main'),
    };
    case 'phones': {
      const n = (k: string) => posts.filter((x) => x.platform === k && x.tags.relevance !== 'not_relevant').length;
      return {
        title: 'Android and iPhone', text: [`We can’t compare them fairly. We have ${n('splitwise')} iPhone reviews and ${n('splitwise_android')} Android ones, but the Android reviews were copied by hand for each star rating. So their stars don’t show how happy Android users are.`],
        unknown: 'Whether Android and iPhone users have different problems.', link: { route: 'tour/2', at: 'h1', label: 'Show me the sources' }, next: next('ratings', 'annoys', 'bias'),
      };
    }
    case 'ratings': {
      const t = topicsOf(posts);
      const share = (i: number) => pct([t.moods[i].n, t.rated]);
      return {
        title: 'How people rate Splitwise', text: [`People are split. ${share(0)} gave 4 or 5 stars, and ${share(2)} gave 1 or 2.`],
        chart: { title: `${t.rated.toLocaleString('en-IN')} iPhone reviews from India`, rows: t.moods },
        unknown: 'Unhappy people often write more reviews, so all users together may be happier than this. We leave out Play Store stars here, because we picked those reviews by star rating ourselves.',
        link: { route: 'home', at: '#ratings', label: 'Show me the ratings' }, next: next('likes', 'annoys', 'topics'),
      };
    }
    case 'topics': {
      const t = topicsOf(posts);
      return {
        title: 'What Splitwise reviews talk about', text: [`The biggest topic is “${t.about[0].label.toLowerCase()}”, with ${t.about[0].n} reviews. Paying each other back comes up in ${t.about.find((r) => r.label === 'Paying each other back')!.n}.`],
        chart: { title: `Main topic of ${t.all.length.toLocaleString('en-IN')} Splitwise reviews`, rows: t.about },
        unknown: 'AI chose one main topic for each review. Some reviews mention more than one thing.',
        link: { route: 'home', at: '#topics', label: 'Show me every topic' }, next: next('price', 'likes', 'wants'),
      };
    }
    case 'annoys': {
      const t = topicsOf(posts);
      return {
        title: 'What annoys people most', text: [`Mostly money: ${pct([t.annoys[0].n, t.low])} of bad reviews are about “${t.annoys[0].label.toLowerCase()}”. Next is “${t.annoys[1].label.toLowerCase()}”, with ${t.annoys[1].n} reviews.`],
        chart: { title: `${t.low.toLocaleString('en-IN')} Splitwise reviews with 1 or 2 stars`, rows: t.annoys },
        unknown: 'This is what annoys people about the app. It doesn’t show what makes friends pay late.',
        link: { route: 'home', at: '#annoys', label: 'Show me what goes wrong' }, next: next('price', 'likes', 'late'),
      };
    }
    case 'price': {
      const t = topicsOf(posts);
      return {
        title: 'Price, ads and daily limits', text: [`${t.costs} Splitwise reviews are mainly about this, more than any other topic. People most often mention “${t.price[0].label.toLowerCase()}”, in ${t.price[0].n}, and “${t.price[1].label.toLowerCase()}”, in ${t.price[1].n}.`],
        chart: { title: `What the ${t.costs} reviews mention`, rows: t.price },
        unknown: 'We found these groups by the words people use, so the counts are approximate. These reviews are about the app, so they don’t show that a limit makes friends pay late.',
        link: { route: 'home', at: '#price', label: 'Show me the breakdown' }, next: next('annoys', 'wants', 'late'),
      };
    }
    case 'wants': {
      const t = topicsOf(posts);
      return {
        title: 'What people ask for', text: [`${t.asks} Splitwise reviews mainly ask for a feature. The most common request is “${t.wants[0].label.toLowerCase()}”, in ${t.wants[0].n} reviews.`],
        chart: { title: `What the ${t.asks} reviews ask for`, rows: t.wants },
        unknown: 'These are people’s own requests, not our advice. We found the groups by the words people use, so the counts are approximate, and rare requests are left out.',
        link: { route: 'home', at: '#wants', label: 'Show me the requests' }, next: next('annoys', 'needs', 'price'),
      };
    }
    case 'likes': {
      const rows = Object.entries(LIKES).map(([k, label]) => ({ label, n: d?.likes[k]?.length ?? 0, ids: d?.likes[k] ?? [] })).sort((a, b) => b.n - a.n);
      return {
        title: 'What people like about Splitwise', text: [`Happy reviews mostly say it “${rows[0].label.toLowerCase()}”, with ${rows[0].n} posts. Only ${rows.find((r) => r.label === LIKES.settles)!.n} say it helps people settle up.`],
        chart: { title: 'What happy reviews mention', rows }, link: { route: 'home', at: '#likes', label: 'Show me what people say' }, next: next('steps', 'needs', 'main'),
      };
    }
    case 'solution': return {
      title: 'We stop at the problem here',
      text: ['This part of the project finds and compares problems. It doesn’t suggest what to build, because we don’t yet know why the other person waits.', `The problem to work on is: ${p.statement}`],
      unknown: p.unknown, next: next('why', 'gaps', 'needs'),
    };
    case 'posts': return { title: 'What people say', text: ['These posts are the closest to your question. We haven’t counted this topic.'], next: next('main', 'rank', 'needs') };
    default: return { title: 'We don’t have an answer for that', text: ['We can only answer from posts about sharing costs and paying friends back in India. Try one of these.'], next: next('topics', 'likes', 'annoys', 'late') };
  }
}

// ---------------------------------------------------------------- finding the right analysis without AI

const AREA_WORDS: [string, RegExp][] = [
  ['avoid', /(not|n[’']?t|never|refus\w*|avoid\w*|without) (pay|paying|paid)|friends? (who )?(avoid|refuse)|unpaid|pay(ing)? (me )?back/],
  ['ask', /awkward|asking|remind \w+|embarrass|shy|hard to ask|\brude\b/], ['trust', /(amount|balance|number|total|sum|calculation|maths?)s?\b.*(wrong|incorrect|doubt|trust|off)|(wrong|incorrect|doubt\w*) (amount|balance|number|total|sum|calculation)|trust (in )?(the |their |splitwise[’']?s? )?(amount|balance|number|total|sum|calculation|maths?)/],
  ['split', /disagree|unfair|\bsplit(ting)?\b(?!wise)|equal(ly)?\b/], ['close', /mark\w* .*paid|clos\w+ (a |the )?bill|one bill/], ['add', /(adding|add|edit|fixing) (an? |the )?(expense|entry|bill)/],
  ['app', /crash|bug|breaks?\b|los\w+ data|slow app/], ['who', /who (should )?pays? (whom|who)|who owes whom/], ['pay', /sending (the )?money|\bupi\b|hassle/], ['final', /all the bills|end of (the )?trip|last bill/], ['price', /price|pricing|paywall|premium|subscription|\bads?\b|adverts?|daily limit|\blimits?\b/],
];
// Hindi questions written in English letters or in Hindi script, for the few things people ask most.
const HINDI: [Kind, RegExp][] = [
  ['likes', /(pasand|accha|achha|acha) .*(kya|hai)|kya .*(pasand|accha|achha)/], ['annoys', /(dikkat|pareshan\w*|problem) (kya|kyu|kyun|kyon)|kya .*(dikkat|problem|kharab)|(kharab|bura) .*kya|kya (dikkat|pareshan\w*)/],
  ['whys', /(kyu|kyun|kyon|kyo)\b.*(late|der|nahi|nhi|wapas|vapas|paise|paisa)|(late|der|wapas|vapas|paise|paisa|udhar)\b.*(kyu|kyun|kyon|kyo)\b|क्यों|क्यूँ/],
];
const RULES: [Kind, RegExp][] = [
  ['metric', /north star/],
  ['method', /(different|better) (from|than) .*(reading|review|chatgpt|summar)|beyond (reading|summar)|(which|what) (ai|model|llm|tools?)\b|tech stack|just (a )?summar|how (does|do|did) (it|this|the engine|the ai|you) (work|build|do this)|how it works/],
  ['size', /how (many|common|often)\b.*(people|users|friends|customers|affect|have this|face|happen|problem is)|how (common|big|widespread) is|market size|percent\w* of (expenses|bills|costs|money)|what (share|percent\w*) of (users|people)/],
  ['against', /against|(you|this|it|we|conclusion|finding)( are| is|[’']re|[’']s)? wrong|weakest|weakness|criticism|contradict|disprove|prove .*wrong|change your mind|what if you.*wrong|could .*be wrong|counter/],
  ['overdue', /(posts?|reviews?|comments?|stories|examples?|show|which|read|mention).*\b(overdue|late money|late payments?|unpaid)|overdue (posts?|money)/],
  ['leave', /apps? .*instead|\breplac(e|ed|ing) splitwise|other apps? (do|are)|(stop|quit)\w* using|\bleav(e|ing)\b|\bchurn|uninstall|switch(ing)? (to|from|away)|delete the app|alternatives?/],
  ['phones', /android .*(iphone|ios|apple)|(iphone|ios|apple) .*android/],
  ['who', /who (has|have|faces?|feels?|suffers?|is affected|are affected|gets? affected)|(which|what) (kind of |type of )?(users?|people|groups?|segments?|personas?|customers?) (have|has|face|feel|suffer|are|is)|target (user|audience)|\bpersona|\bsegment/],
  ['gaps', /(do|happens?|research|step) next|next steps?/],
  ['solution', /solution|solve|what (should|can|could|would) (we|you|i|splitwise) (build|add|make|do|launch)|how (do|can|should|would) (we|you|i|splitwise) (fix|solve|improve)|feature (idea|should)|reminder|cashback|reward/],
  ['survey', /survey|questionnaire|google form|user research/],
  ['wants', /feature requests?|(ask|asking|asked|request\w*|wish\w*) for|what (do|does|are) (people|users|they|everyone) (want|request|wish)|(want|missing|ask\w*) .*features?|features? .*(want|missing|ask)/],
  ['ratings', /\bratings?\b|\brated?\b|\bstars?\b|satisf|happy with/],
  ['likes', /happy (users?|people|reviews?)/],
  ['topics', /talk(ing)? about|what .*(reviews|people|users) say(ing)?( about (the app|splitwise))?\s*\??$|common (topics?|themes?)|\btopics?\b/],
  ['annoys', /annoy|pain points?|\bhate|dislike|worst|frustrat|angry|unhappy|(what|which) .*complain|complain about/],
  ['whys', /five whys|5 whys|root cause|why (do|does|are|don[’']?t|aren[’']?t|is|isn[’']?t|would) .*(late|wait|open|unpaid|settle|pay)/],
  ['rice', /\brice\b|\bice score|\bscor\w+ .*problem|problems?.* scor/],
  ['pmtest', /urgent|pervasive|widespread|willing(ness)? to pay|framework|prioriti[sz]/],
  ['why', /why (should|did|this|work|choose|chose|pick|focus)|(worth|reason).*(problem|working|solving)|(problem|this) .*(worth|matters?)|so what\b|business case/],
  ['gaps', /what .*do next|what[’']?s next|next steps?|don[’']?t (we |you )?know|unknown|gap|missing|next step|research next|interview|limitation/],
  ['bias', /bias|complain|loud|quiet|silent/], ['quality', /trust (you|your|this|it|the (data|result|analysis|finding))|accura|reliab|valid|quality|how sure|confiden|check(ed)?\b/],
  ['likes', /happy (users?|people|reviews?)|\blikes?\b|love|happy|positive|good about/], ['metric', /metric|7[- ]?days?|seven days?|\bgoal\b|\bkpi\b|percentage/],
  ['steps', /stuck|break(s|ing)? down|\bsteps?\b|journey|where .*(wrong|fail)/], ['needs', /needs?\b|jobs? to be done|\bjtbd\b|want/],
  ['data', /source|where .*(data|posts?|reviews?)|how many (posts|reviews|comments)|sample size|how (much|big|recent|old|fresh|new)\b.*(data|sample|reviews?|posts?)|\bindia\b|raw (reviews?|data|posts?)|dataset|collect|reddit|youtube|play store|app store/],
  ['main', /main|what did (you|we) (learn|find|discover)|(key|biggest|top|main) (finding|insight|learning|takeaway)|insights?\b|takeaway|conclusion|summary|summari[sz]e|tl;?dr|biggest|most important|matters? (the )?most|key problem|top problem|core problem/], ['rank', /how many|\blist\b|all (the )?problems|rank|which problems|what problems|problems/],
];
const STOP = new Set('a an and are about as at be by can could did do does for from give has have how i in is it me my of on or our say says should show tell say said saying mention mentions most much many lot any some not anyone everyone really tell than that the their them there these they this to us was we what when where which who whom why will with would you your people person problem problems post posts splitwise app money'.split(' '));
export const words = (s: string) => (s.toLowerCase().match(/[a-z0-9\u0900-\u097f]+/g) ?? []).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w));

export function match(question: string, m: Meta): Req {
  const q = question.toLowerCase();
  // One of the brief's own nine questions, nearly word for word.
  const mine = new Set(words(question));
  const best = m.brief.map((b) => { const w = new Set(words(b.question)); return { id: b.id, hit: [...w].filter((x) => mine.has(x)).length / w.size }; }).sort((a, b) => b.hit - a.hit)[0];
  if (best && best.hit >= 0.6) return { kind: 'brief', q: best.id };
  // Questions that take the 7-day goal apart.
  if (/(product|app|splitwise|we) (can|could|able to )?.*(influence|control|affect|change)|(influence|control)\w*.*(product|app|splitwise|people|group)|depends? on (the )?(people|group|user)|break ?down .*(metric|goal)|(parts?|pieces) of (the|this) (metric|goal)|behaviou?rs?.*(behind|drive|affect|metric|goal)/.test(q)) return { kind: 'influence' };
  if (/how (would|do|can|could|should|will) (you|we|i) (measure|track)|(measure|track) (each|every|this|the)|what (would|should|can) (you|we|i) measure/.test(q)) return { kind: 'measure' };
  if (/(differ\w*|behave|vary|varies|change|same|faster|slower|quicker).*(groups?|expenses?|amounts?|sizes?|bills?)|(groups?|expenses?|amounts?|sizes?|bills?).*(differ|behave|vary|faster|slower|quicker)/.test(q) && !/flatmate|trip|colleague|couple|time|year|star|source/.test(q)) return { kind: 'differs' };
  if (/survey|questionnaire/.test(q)) return { kind: 'survey' };
  if (/break(s|ing)? down/.test(q) && !/app|splitwise/.test(q)) return { kind: 'steps' };
  const hindi = HINDI.find(([, x]) => x.test(q));
  if (hindi) return { kind: hindi[0] };
  // These ask about the evidence itself, so they come before the names of problems.
  const areas = AREA_WORDS.filter(([, r]) => r.test(q)).map(([id]) => id);
  const drawn = askedGraph(q, areas);
  if (drawn) return drawn;
  // “Top 3 problems”, “which opportunities”, “compare every problem”.
  const things = /^\s*(show me )?(the )?top (\d+|two|three|four|five)\s*$|problems?\b|opportunit|issues?\b|pain points/;
  const many = Number(q.match(/\b(\d+)\b/)?.[1]) || { two: 2, three: 3, four: 4, five: 5, six: 6, ten: 10 }[q.match(/\b(two|three|four|five|six|ten)\b/)?.[1] ?? ''];
  const ranked = /\btop\b|biggest|main|most important|\bbest\b/.test(q) && (many || /problems|opportunities|issues/.test(q));
  if (things.test(q) && !areas.length && /which .*(first|start)|(first|start) .*(solve|with)/.test(q)) return { kind: 'why' };
  if (things.test(q) && /compar|side by side|\bvs\b|versus/.test(q) && areas.length < 2) {
    if (ranked) return { kind: 'compare', areas: byGoal(m.compare!.areas).slice(0, Math.min(4, many || 3)).map((a) => a.id) };
    if (/\ball\b|each|every|opportunities|the problems|in detail/.test(q)) return { kind: 'compare', areas: ['all'] };
  }
  if (things.test(q) && !areas.length && (ranked || /opportunit/.test(q))) return { kind: 'top', n: many || 3 };
  const early = RULES.slice(0, 8).find(([, x]) => x.test(q));
  if (early) return { kind: early[0] };
  if (/how (long|fast|quickly|soon).*(settle|pay|paid|take)|(pay|settle)s? .*(quick|fast|sooner|faster|on time)|(quick|fast) .*(pay|settle)/.test(q)) return { kind: 'brief', q: 'b3' };
  if (/how (do|did|does) (people|friends|they|users|everyone) (actually |usually |really )?(pay|settle)|(pay|settl)\w* .*(cash|upi)|(cash|upi).*\bor\b.*(cash|upi)|payment (method|mode)/.test(q)) return { kind: 'brief', q: 'b4' };
  const versus = /compar|versus|\bvs\b|bigger|worse|difference|more (common|important)|better|\bor\b/.test(q);
  if (!areas.length && /trip|flatmate|roommate|couple|colleague|famil/.test(q)) return { kind: 'brief', q: 'b8' };
  if (areas.length > 1 || versus) return { kind: 'compare', areas };
  if (/trip|flatmate|couple|colleague|famil/.test(q)) return { kind: 'brief', q: 'b8' };
  if (areas.length === 1 && areas[0] === 'price') return { kind: 'price' };
  // “What do people say about reminders?” asks for reviews, not for ideas.
  const say = /\bsay(ing)? about|\bmention/.test(q) || question.trim().split(/\s+/).length < 3;
  const rule = RULES.find(([k, r]) => !(k === 'solution' && say) && r.test(q));
  if (rule && !(areas.length && ['rank', 'needs', 'steps', 'main', 'quality', 'wants'].includes(rule[0])) && !(rule[0] === 'whys' && areas.some((a) => a !== 'avoid'))) return { kind: rule[0] };
  if (areas.length) return { kind: 'area', areas };
  return { kind: 'none' };
}

/** The posts closest to a question, by shared words. Rare words count more. */
export function search(posts: Post[], question: string, limit = 10): Post[] {
  const q = [...new Set(words(question))];
  if (!q.length) return [];
  const docs = posts.filter((p) => p.tags.relevance !== 'not_relevant' && p.text.length > 40).map((p) => ({ p, w: new Set(words(`${p.english ?? ''} ${p.text}`)) }));
  const weight = new Map(q.map((w) => [w, Math.log(1 + docs.length / (1 + docs.filter((x) => x.w.has(w)).length))]));
  return docs.map(({ p, w }) => ({ p, s: q.reduce((n, x) => n + (w.has(x) ? weight.get(x)! : 0), 0) * (p.tags.relevance === 'settling_or_sharing' ? 1.3 : 1) / (1 + p.text.length / 2500) }))
    .filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.p);
}

/** Every post that uses the words, best match first. If enough posts use all of the words, only those are kept. */
export function find(posts: Post[], question: string): { list: Post[]; all: boolean } {
  const q = [...new Set(words(question))];
  if (!q.length) return { list: [], all: true };
  const docs = posts.filter((p) => p.tags.relevance !== 'not_relevant').map((p) => {
    const w = [...new Set(words(`${p.english ?? ''} ${p.text}`))];
    return { p, hit: q.map((x) => (x.length > 4 ? w.some((y) => y.startsWith(x)) : w.includes(x))) };
  });
  const weight = q.map((_, i) => Math.log(1 + docs.length / (1 + docs.filter((x) => x.hit[i]).length)));
  const some = docs.filter((x) => x.hit.some(Boolean));
  const every = some.filter((x) => x.hit.every(Boolean));
  const all = q.length === 1 || every.length > 2;
  const score = (x: (typeof docs)[number]) => (x.hit.reduce((n, h, i) => n + (h ? weight[i] : 0), 0) + readable(x.p)) / (1 + x.p.text.length / 2500);
  return { list: (all ? every : some).map((x) => ({ p: x.p, s: score(x) })).sort((a, b) => b.s - a.s).map((x) => x.p), all };
}
/** A small lift for posts long enough to say something and short enough to read quickly. */
export const readable = (p: Post) => (p.text.length > 70 && p.text.length < 600 ? 0.5 : 0);

/** An answer as plain text, for the AI to read and for checking its numbers. */
export const asText = (a: Answer) => [a.title, ...a.text, ...(a.chart?.rows.map((r) => `${r.label}: ${r.show ?? r.n}${r.red ? `, ${r.red} overdue` : ''}`) ?? []), ...(a.cards?.map((c) => `${c.title}: ${c.count}. ${c.need}`) ?? []), ...(a.table?.rows.map((r) => r.map((c, i) => (a.table!.head[i] ? `${a.table!.head[i]}: ${c}` : c)).join('; ')) ?? []), a.unknown ? `Not known: ${a.unknown}` : ''].filter(Boolean).join('\n');
