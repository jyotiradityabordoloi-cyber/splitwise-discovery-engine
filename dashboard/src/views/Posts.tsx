import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { asList, fmt, SILENT, useIndex, type Post } from '../data';
import { PageTop } from '../components/Shell';
import { NotTagged } from '../components/Bits';
import { PostCard, platformPlural } from '../components/PostCard';

const PAGE = 24;
const RELEVANCE = [
  { value: 'settling_or_sharing', label: 'Paying each other back' },
  { value: 'sharing_app_other', label: 'Everything else about the apps' },
  { value: 'not_relevant', label: 'Not about splitting money' },
  { value: 'all', label: 'All posts' },
];

const selectCls = 'h-11 w-full rounded-md border border-line-strong bg-card px-3 text-[15px] text-ink';

export default function Posts({ query }: { query: URLSearchParams }) {
  const ix = useIndex();
  const [rel, setRel] = useState(query.get('rel') ?? 'settling_or_sharing');
  const [platform, setPlatform] = useState(query.get('platform') ?? '');
  const [field, setField] = useState(query.get('field') ?? '');
  const [value, setValue] = useState(query.get('value') ?? '');
  const [text, setText] = useState(query.get('q') ?? '');
  const [verified, setVerified] = useState(query.get('verified') === '1');
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    const q = new URLSearchParams();
    if (rel !== 'settling_or_sharing') q.set('rel', rel);
    if (platform) q.set('platform', platform);
    if (field) q.set('field', field);
    if (field && value) q.set('value', value);
    if (text) q.set('q', text);
    if (verified) q.set('verified', '1');
    const s = q.toString();
    history.replaceState(null, '', `#/posts${s ? `?${s}` : ''}`);
    setShown(PAGE);
  }, [rel, platform, field, value, text, verified]);

  const filterable = ix.meta.codebook.fields.filter((f) => f.name !== 'relevance');
  const { collection, tagging } = ix.meta;
  const fieldDef = ix.field(field);

  // Each list counts the posts left by every OTHER filter, so a choice that leads to no posts is never offered.
  const { results, topics, platforms, fields, values } = useMemo(() => {
    const t = text.trim().toLowerCase();
    const tests: Record<string, (p: Post) => boolean> = {
      topic: (p) => rel === 'all' || p.tags.relevance === rel,
      platform: (p) => !platform || p.platform === platform,
      label: (p) => !field || !value || asList(p.tags[field]).includes(value),
      quote: (p) => !verified || p.quote_ok === true,
      words: (p) => !t || p.text.toLowerCase().includes(t) || String(p.tags.unmet_need ?? '').toLowerCase().includes(t),
    };
    const passing = (skip?: string) => ix.posts.filter((p) => Object.entries(tests).every(([k, test]) => k === skip || test(p)));
    const count = (list: Post[], get: (p: Post) => string[]) => {
      const n = new Map<string, number>();
      for (const p of list) for (const v of new Set(get(p))) n.set(v, (n.get(v) ?? 0) + 1);
      return n;
    };
    const unlabelled = passing('label');
    return {
      results: passing(),
      topics: count(passing('topic'), (p) => [String(p.tags.relevance), 'all']),
      platforms: count(passing('platform'), (p) => [p.platform]),
      fields: new Set(ix.meta.codebook.fields.map((f) => f.name).filter((n) => unlabelled.some((p) => asList(p.tags[n]).some((v) => !SILENT.has(v))))),
      values: count(unlabelled, (p) => (field ? asList(p.tags[field]) : [])),
    };
  }, [ix, rel, platform, field, value, verified, text]);
  const sources = [...new Set([...platforms.keys(), ...(platform ? [platform] : [])])].sort((a, b) => (platforms.get(b) ?? 0) - (platforms.get(a) ?? 0));

  if (ix.meta.status !== 'tagged') {
    return <div className="wrap py-16"><h1 className="display h2 mb-8">Every tagged post, with its source</h1><NotTagged what="Browsing the tagged posts" /></div>;
  }

  const clear = () => { setRel('settling_or_sharing'); setPlatform(''); setField(''); setValue(''); setText(''); setVerified(false); };

  return (
    <>
    <PageTop>
      <h1 className="display h1 max-w-[24ch]">Read the reviews</h1>
      <p className="lead mt-4 max-w-[64ch]">
        These are the real posts, in people’s own words. Search for a word, or pick a topic. The labels under each post were added by an AI.
      </p>
    </PageTop>
    <div className="wrap pb-10">
      <details className="mt-5 max-w-[64ch] text-[16px] text-ink-2">
        <summary className="cursor-pointer py-2 font-bold text-ink">Why {fmt(tagging.tagged)} posts, when we collected {fmt(collection.collected)}?</summary>
        <p className="mt-2">The rest were left out before the full read:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {([
            [collection.left_out.dropped, 'show nothing about sharing money, by keyword and by a quick AI check'],
            [collection.left_out.not_india, 'come from a source outside India, such as a foreign video. A post doesn’t have to say “India” to count'],
            [collection.left_out.too_short, 'have fewer than four words'],
            [collection.collected - collection.after_cleaning, 'are repeats or empty'],
          ] as const).map(([n, why]) => <li key={why}><b className="text-ink">{fmt(n)}</b> {why}</li>)}
        </ul>
        <p className="mt-2">Google Pay, PhonePe and Paytm reviews almost never mention splitting a bill, so very few of them appear here.</p>
      </details>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[300px_minmax(0,1fr)]">
        <form role="search" aria-label="Filter the posts" onSubmit={(e) => e.preventDefault()}
          className="space-y-5 lg:sticky lg:top-[calc(var(--nav)+24px)] lg:self-start">
          <div>
            <label htmlFor="f-text" className="label mb-1.5 block">Words in the post</label>
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
              <input id="f-text" type="search" value={text} onChange={(e) => setText(e.target.value)}
                placeholder="e.g. trip, flatmate, UPI" className={`${selectCls} pl-9`} />
            </div>
          </div>
          <div>
            <label htmlFor="f-rel" className="label mb-1.5 block">Topic</label>
            <select id="f-rel" className={selectCls} value={rel} onChange={(e) => setRel(e.target.value)}>
              {RELEVANCE.filter((r) => topics.has(r.value) || r.value === rel).map((r) => <option key={r.value} value={r.value}>{r.label} ({fmt(topics.get(r.value) ?? 0)})</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="f-platform" className="label mb-1.5 block">Source</label>
            <select id="f-platform" className={selectCls} value={platform} onChange={(e) => setPlatform(e.target.value)}>
              <option value="">Every source</option>
              {sources.map((p) => <option key={p} value={p}>{platformPlural(p)} ({fmt(platforms.get(p) ?? 0)})</option>)}
            </select>
          </div>
          <details open={!!field || verified} className="space-y-5">
            <summary className="cursor-pointer py-2 text-[15px] font-bold">More filters</summary>
          <div>
            <label htmlFor="f-field" className="label mb-1.5 block">Label</label>
            <select id="f-field" className={selectCls} value={field} onChange={(e) => { setField(e.target.value); setValue(''); }}>
              <option value="">Any label</option>
              {filterable.filter((f) => fields.has(f.name) || f.name === field).map((f) => <option key={f.name} value={f.name}>{f.label}</option>)}
            </select>
          </div>
          {fieldDef && (
            <div>
              <label htmlFor="f-value" className="label mb-1.5 block">{fieldDef.label}</label>
              <select id="f-value" className={selectCls} value={value} onChange={(e) => setValue(e.target.value)}>
                <option value="">Any value</option>
                {fieldDef.values.filter((v) => (values.has(v.value) && !SILENT.has(v.value)) || v.value === value)
                  .map((v) => <option key={v.value} value={v.value}>{v.label} ({fmt(values.get(v.value) ?? 0)})</option>)}
              </select>
              {value && <p className="mt-2 text-[13px] leading-snug text-muted">{ix.definition(field, value)}</p>}
            </div>
          )}
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
            <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} className="h-4 w-4 accent-[var(--color-accent)]" />
            Only posts whose quote was checked
          </label>
          </details>
          <button type="button" className="btn btn--secondary btn--small" onClick={clear}>Clear the filters</button>
        </form>

        <section aria-live="polite" aria-label="Matching posts" className="min-w-0">
          <p className="mb-5 text-[15px] text-ink-2"><span className="num font-medium text-ink">{fmt(results.length)}</span> posts match</p>
          <div className="space-y-4">
            {results.slice(0, shown).map((p) => <PostCard key={p.id} post={p} />)}
          </div>
          {results.length > shown && (
            <button type="button" className="btn btn--secondary mt-6 w-full" onClick={() => setShown(shown + PAGE)}>
              Show {Math.min(PAGE, results.length - shown)} more of {fmt(results.length - shown)}
            </button>
          )}
          {!results.length && <p className="card p-6 text-ink-2">No post matches these filters.</p>}
        </section>
      </div>
    </div>
    </>
  );
}
