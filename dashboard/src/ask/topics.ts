import type { Post } from '../data';
import type { Row } from './answers';

// What the Splitwise reviews say beyond paying back. The main topic of each review comes from the AI's label.
// The smaller groups inside a topic are found by the words people use, so they are approximate, and one review can be in several.

const LOW = [
  { key: 'paywall_pricing', title: 'Price, ads and daily limits' }, { key: 'bugs_sync', title: 'Slow or broken app' },
  { key: 'settling', title: 'Trouble paying each other back' }, { key: 'ui_design', title: 'Hard to use' },
];
const PRICE: [string, RegExp][] = [
  ['Cost, or being pushed to pay', /subscri|premium|\bpro\b|\bpric|expensive|\bcost(s|ly)?\b|pay ?wall|\bpaid\b|₹|\brs\b|\bcharg|greed|moneti|requires? payment|asking \d|forcing me to upgrade/i],
  ['A daily limit, or having to wait', /\blimit|per day|a day|\bdaily\b|\bwait|\btimer|cool ?down|\bseconds?\b|\bsecs?\b|(more than|after|only|just) (\d|two|three|four|five)\b/i],
  ['Leaving, or looking for another app', /uninstall|alternativ|\bswitch|\bleaving\b|\bmov(ing|ed) (to|on)|(other|another|different|better) apps?\b|goodbye|splitkaro|tricount|stopp?(ed)? using/i],
  ['Too many ads', /\bads?\b|\badvert|too many adds/i],
];
const WANTS: [string, RegExp][] = [
  ['Clearer totals, charts and reports', /\breports?\b|\bgraphs?\b|\bcharts?\b|\bexport|\bpdf\b|\bexcel\b|\bcsv\b|\bsummary\b|\btotals\b|total (cost|expen|amount|spen|invest|budget)|insight|analytic|amount paid by|individual share|(who|how much) (paid|spent|each)/i],
  ['Paying inside the app, such as by UPI', /\bupi\b|google pay|paytm or|phonepe|payment (gateway|options?|method|settlement)|net banking|pay directly/i],
  ['Search, sort or filter', /\bsearch(ing)?\b|\bfilter|\bsort(ing)?\b(?! of)|\barchive/i],
  ['Better expense categories', /categories|categori[sz]e|category/i],
  ['Tracking my own spending too', /personal (expense|finance)|monthly budget|budget limit|individual expense|own expense/i],
  ['Control over who can edit or delete', /\badmin\b|permission|restrict|delete ap?p?roval/i],
  ['A built-in calculator', /calculator|\bmath/i],
];

export interface Topics { all: string[]; about: Row[]; price: Row[]; wants: Row[]; annoys: Row[]; low: number; moods: Row[]; rated: number; asks: number; costs: number }
let saved: { posts: Post[]; topics: Topics } | undefined;

export function topicsOf(posts: Post[]): Topics {
  if (saved?.posts === posts) return saved.topics;
  const ids = (l: Post[]) => l.map((p) => p.id);
  const row = (label: string, l: Post[]): Row => ({ label, n: l.length, ids: ids(l) });
  const big = (rows: Row[]) => rows.sort((a, b) => b.n - a.n);
  const words = (list: Post[], groups: [string, RegExp][]) => big(groups.map(([label, r]) => row(label, list.filter((p) => r.test(p.text)))));

  const ours = posts.filter((p) => (p.platform === 'splitwise' || p.platform === 'splitwise_android') && p.tags.relevance !== 'not_relevant');
  const back = ours.filter((p) => p.tags.relevance === 'settling_or_sharing');
  const app = ours.filter((p) => p.tags.relevance === 'sharing_app_other');
  const about = (k: string) => app.filter((p) => p.tags.other_topic === k);
  const named = ['paywall_pricing', 'praise_general', 'feature_request_other', 'ui_design', 'bugs_sync'];
  const costs = about('paywall_pricing'), asks = about('feature_request_other');
  // Apple's "most helpful" list is picked by votes, so it can't show how happy people are.
  const fair = ours.filter((p) => p.feed !== 'mosthelpful');
  const low = fair.filter((p) => p.rating != null && p.rating <= 2);
  const iphone = posts.filter((p) => p.platform === 'splitwise' && p.feed !== 'mosthelpful' && p.rating != null); // the same reviews as the home page

  const topics: Topics = {
    all: ids(ours),
    about: [
      ...big([row('Price, ads and daily limits', costs), row('Praise, such as “great app”', about('praise_general')), row('Features people want', asks), row('Paying each other back', back), row('How it looks and feels', about('ui_design')), row('Bugs and errors', about('bugs_sync'))]),
      row('Something else', app.filter((p) => !named.includes(String(p.tags.other_topic)))),
    ],
    price: words(costs, PRICE), wants: words(asks, WANTS), costs: costs.length, asks: asks.length,
    annoys: big(LOW.map((x) => row(x.title, x.key === 'settling' ? low.filter((p) => p.tags.relevance === 'settling_or_sharing') : low.filter((p) => p.tags.relevance === 'sharing_app_other' && p.tags.other_topic === x.key)))),
    low: low.length, rated: iphone.length,
    moods: [row('Happy: 4 or 5 stars', iphone.filter((p) => p.rating! >= 4)), row('Mixed: 3 stars', iphone.filter((p) => p.rating === 3)), row('Unhappy: 1 or 2 stars', iphone.filter((p) => p.rating! <= 2))],
  };
  saved = { posts, topics };
  return topics;
}
