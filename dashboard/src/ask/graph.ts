import type { Area, Meta, Post } from '../data';
import type { Answer, Req } from './answers';

// Graphs a visitor asks for: one subject, split one way. Everything is counted from the posts on the site.
// Each bar shows its own total ("8 of 11"), because some groups are very small, and splits that wouldn't be fair are refused.

export type By = 'stars' | 'source' | 'group' | 'year' | 'unknown';
type Side = { key: string; label: string; test: (p: Post) => boolean };
const FEW = 30;

const SOURCES: Side[] = [
  { key: 'reddit', label: 'Reddit', test: (p) => p.platform === 'reddit' }, { key: 'youtube', label: 'YouTube', test: (p) => p.platform === 'youtube' },
  { key: 'iphone', label: 'Splitwise on iPhone', test: (p) => p.platform === 'splitwise' }, { key: 'android', label: 'Splitwise on Android', test: (p) => p.platform === 'splitwise_android' },
  { key: 'others', label: 'Other bill apps', test: (p) => ['other_split_apps', 'splitkaro'].includes(p.platform) },
];
const inGroup = (...k: string[]) => (p: Post) => k.includes(String(p.tags.group_type));
const GROUPS: Side[] = [
  { key: 'friends', label: 'Friends', test: inGroup('friends_general') }, { key: 'trips', label: 'Trips', test: inGroup('trip') }, { key: 'flatmates', label: 'Flatmates', test: inGroup('flatmates') },
  { key: 'couples', label: 'Couples', test: inGroup('couple') }, { key: 'colleagues', label: 'Colleagues', test: inGroup('colleagues') },
];
export const SIDE_KEYS = [...SOURCES, ...GROUPS].map((s) => s.key);

/** Review topics a graph can show, next to the problem ids. */
const TOPICS: Record<string, [string, string]> = {
  costs: ['Price, ads and daily limits', 'paywall_pricing'], bugs: ['A slow or broken app', 'bugs_sync'], design: ['How it looks and feels', 'ui_design'], features: ['Features people want', 'feature_request_other'], praise: ['Praise, such as “great app”', 'praise_general'],
};
export const TOPIC_KEYS = [...Object.keys(TOPICS), 'back'];

const backs = (posts: Post[]) => posts.filter((p) => p.tags.relevance === 'settling_or_sharing');
const next = (l: [string, Req][]) => l.map(([label, req]) => ({ label, req }));

export function graph(m: Meta, posts: Post[], req: Req): Answer {
  const by = req.by ?? 'unknown';
  const area = m.compare!.areas.find((a) => a.id === req.of);
  const topic = TOPICS[req.of ?? ''];
  const name = area?.title ?? topic?.[0] ?? 'Paying each other back';
  const of = req.of ?? 'back';
  const ways = ([['stars', 'Split it by star rating'], ['year', 'Split it by year'], ['source', 'Split it by source'], ['group', 'Split it by group']] as [By, string][])
    .filter(([k]) => k !== by && !(k === 'group' && (topic || of === 'back')) && !(k === 'source' && topic)).slice(0, 3).map(([k, label]) => [label, { kind: 'graph', of, by: k }] as [string, Req]);
  const no = (why: string): Answer => ({ title: 'We can’t draw that graph', text: [why], next: next(ways) });
  if (by === 'unknown') return no('Posts don’t say things like a person’s age, gender, income or city, so we can’t split by them.');
  if (topic && by === 'group') return no('Reviews about this topic rarely say what kind of group the person was in.');
  if (topic && by === 'source') return no('This wouldn’t be fair. We copied the Android reviews by hand for each star rating, so they aren’t a normal mix. The iPhone reviews are.');
  if (of === 'back' && by === 'group') return no('This would only show which groups we happened to read about, and many posts don’t name one.');

  const has = (p: Post) => (area ? area.ids.includes(p.id) : topic ? p.tags.relevance === 'sharing_app_other' && p.tags.other_topic === topic[1] : p.tags.relevance === 'settling_or_sharing');
  const iphone = posts.filter((p) => p.platform === 'splitwise' && p.feed !== 'mosthelpful' && p.rating != null);
  // The posts each bar is a share of. Star ratings are only fair for the iPhone reviews.
  const base = by === 'stars' || (by === 'year' && !area) ? (by === 'stars' ? iphone : iphone.filter((p) => p.date)) : by === 'source' && !area ? posts.filter((p) => p.tags.relevance !== 'not_relevant') : backs(posts);
  const baseName = by === 'stars' || (by === 'year' && !area) ? 'iPhone reviews of Splitwise' : by === 'source' && !area ? 'posts we kept from each source' : 'posts about paying back';
  const sides: Side[] = by === 'stars' ? [5, 4, 3, 2, 1].map((n) => ({ key: String(n), label: `${n} star${n > 1 ? 's' : ''}`, test: (p) => p.rating === n }))
    : by === 'source' ? SOURCES : by === 'group' ? GROUPS
      : [...new Set(base.map((p) => p.date.slice(0, 4)).filter(Boolean))].sort().slice(-6).map((y) => ({ key: y, label: y, test: (p) => p.date.startsWith(y) }));
  const rows = sides.map((s) => { const all = base.filter(s.test), hit = all.filter(has); return { label: s.label, all: all.length, ids: hit.map((p) => p.id), share: Math.round((100 * hit.length) / Math.max(1, all.length)) }; }).filter((r) => r.all);
  const n = rows.reduce((t, r) => t + r.ids.length, 0);
  if (!n) return { ...no(`None of the ${baseName} mention “${name}”, so there is nothing to draw this way.`) };
  const thin = rows.filter((r) => r.all < FEW).map((r) => r.label);
  const sure = rows.filter((r) => r.all >= FEW).sort((a, b) => b.share - a.share);
  const how = by === 'stars' ? 'star rating' : by;
  return {
    title: `${name}, by ${how}`,
    text: [n < 10 ? `Only ${n} ${n === 1 ? 'post is' : 'posts are'} in this graph, so please don’t read a pattern into it.`
      : sure.length > 1 && sure[0].share > sure[sure.length - 1].share ? `It comes up most in “${sure[0].label}”: ${sure[0].ids.length} of ${sure[0].all}, or ${sure[0].share}%. It comes up least in “${sure[sure.length - 1].label}”, with ${sure[sure.length - 1].share}%.`
        : 'There are too few posts to say where it comes up most.'],
    chart: { title: `Share of ${baseName}${by === 'stars' ? ' with each rating' : ''} that are about this`, rows: rows.map((r) => ({ label: r.label, n: r.share, show: `${r.ids.length} of ${r.all.toLocaleString('en-IN')} (${r.share}%)`, ids: r.ids })) },
    unknown: [thin.length ? `${thin.join(', ')} ${thin.length === 1 ? 'has' : 'have'} fewer than ${FEW} posts, so treat ${thin.length === 1 ? 'it' : 'them'} as examples.` : '', by === 'stars' ? 'We use only iPhone reviews here, because we picked the Android ones by star rating ourselves.' : by === 'source' ? 'Each source attracts different people, so this shows where a topic is talked about, not who has the problem.' : by === 'year' && !area ? 'Apple only shows its newest reviews, so the first year may be only part of a year.' : ''].filter(Boolean).join(' ') || undefined,
    next: next(ways),
  };
}

/** Two or three sources, or kinds of group, side by side: which problems come up in each. */
export function sides(m: Meta, posts: Post[], req: Req): Answer {
  const all = [...SOURCES, ...GROUPS];
  const picked = (req.sides ?? []).map((k) => all.find((s) => s.key === k)).filter(Boolean) as Side[];
  const kind = picked[0] && SOURCES.includes(picked[0]) ? SOURCES : GROUPS;
  const list = picked.filter((s) => kind.includes(s)).slice(0, 3);
  if (list.length === 1) list.push(...kind.filter((s) => s !== list[0]).slice(0, 1));
  const about = backs(posts);
  const cols = list.map((s) => ({ ...s, ids: about.filter(s.test).map((p) => p.id) }));
  const rows = m.compare!.areas.map((a: Area) => ({ a, n: cols.map((c) => c.ids.filter((i) => a.ids.includes(i)).length) })).filter((r) => r.n.some(Boolean)).sort((x, y) => Math.max(...y.n) - Math.max(...x.n));
  const firsts = cols.map((c, i) => ({ c, top: [...rows].sort((x, y) => y.n[i] - x.n[i])[0], i })).filter((x) => x.top && x.top.n[x.i]);
  const thin = cols.filter((c) => c.ids.length < FEW);
  return {
    title: `${cols.map((c) => c.label).join(' and ')}, side by side`, ids: cols.flatMap((c) => c.ids),
    text: [firsts.map(({ c, top, i }) => `In “${c.label}”, the problem that comes up most is “${top.a.title}”, in ${top.n[i]} of ${c.ids.length} posts.`).join(' ')],
    chart: { title: 'Posts about paying back', rows: cols.map((c) => ({ label: c.label, n: c.ids.length, ids: c.ids })) },
    table: { head: ['Problem', ...cols.map((c) => c.label)], rows: rows.map((r) => [r.a.title, ...r.n.map((n, i) => `${n} of ${cols[i].ids.length}`)]) },
    unknown: `${thin.length ? `${thin.map((c) => c.label).join(' and ')} ${thin.length === 1 ? 'has' : 'have'} very few posts, so treat ${thin.length === 1 ? 'it' : 'them'} as examples. ` : ''}${kind === SOURCES ? 'Each source attracts different people, so this doesn’t show who has the problem.' : 'Very few posts say how long it took, so we can’t tell which group pays back faster.'}`,
    next: next([['Show the top 3 problems', { kind: 'top', n: 3 }], ['Compare all the problems', { kind: 'compare', areas: ['all'] }]]),
  };
}

// ---------------------------------------------------------------- reading a typed question

const SIDE_WORDS: [string, RegExp][] = [['reddit', /reddit/], ['youtube', /youtube/], ['iphone', /iphone|\bios\b|app store/], ['android', /android|play store/], ['others', /other (bill |splitting )?apps/],
  ['trips', /\btrips?\b|travel/], ['flatmates', /flatmate|roommate|room mate/], ['couples', /couple|partner/], ['colleagues', /colleague|cowork|office/], ['friends', /\bfriends\b/]];
const BY_WORDS: [By, RegExp][] = [['stars', /\bstars?\b|rating/], ['year', /\byears?\b|over time|trend|month|20\d\d/], ['source', /source|platform|website|reddit|youtube/], ['group', /group|trip|flatmate|couple/], ['unknown', /\bage\b|gender|\bmen\b|women|\bcity\b|cities|income|\bstate\b|location/]];
const TOPIC_WORDS: [string, RegExp][] = [['costs', /pric|\bads?\b|advert|subscri|limit|premium|paywall|cost/], ['bugs', /bug|crash|slow|broken/], ['design', /design|look|hard to use/], ['features', /feature|request/], ['praise', /prais|love|good review|happy/]];

export function askedGraph(q: string, areas: string[]): Req | null {
  const named = SIDE_WORDS.filter(([, r]) => r.test(q)).map(([k]) => k);
  const kindOf = (k: string) => (SOURCES.some((s) => s.key === k) ? 'source' : 'group');
  const versus = /compar|versus|\bvs\b|differ|side by side|\bor\b|than/.test(q);
  const src = named.filter((k) => kindOf(k) === 'source'), grp = named.filter((k) => kindOf(k) === 'group' && !(k === 'friends' && !versus));
  if (versus && src.length > 1 && !(src.length === 2 && src.includes('iphone') && src.includes('android'))) return { kind: 'sides', sides: src };
  if (versus && grp.length > 1 && !/fast|quick|slow|late|long|time|soon/.test(q)) return { kind: 'sides', sides: grp };
  const drawn = /graph|chart|plot|\bdraw\b|visuali[sz]e|break ?down|trend|over (time|the years)|(grow|grew|chang|increas|ris).* years?/.test(q);
  const split = q.match(/\b(?:by|per|across|for each|over|split by)\s+(?:the |each |different )?(.*)$/)?.[1] ?? (drawn ? q : '');
  const by = BY_WORDS.find(([, r]) => r.test(split) || (drawn && r.test(q)))?.[0];
  if (!by || (!drawn && !/\b(by|per|across|for each|over)\b/.test(q))) return null;
  const topic = TOPIC_WORDS.find(([, r]) => r.test(q))?.[0];
  const of = (topic && by !== 'group' && by !== 'source' ? topic : areas[0] ?? topic) ?? 'back';
  return { kind: 'graph', of, by };
}
