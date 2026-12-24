import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { asList, fmt, useIndex } from '../data';
import { NotTagged } from '../components/Bits';
import { PostCard, platformName } from '../components/PostCard';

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
  const fieldDef = ix.field(field);
  const platforms = useMemo(() => [...new Set(ix.posts.map((p) => p.platform))], [ix.posts]);

  const results = useMemo(() => {
    const t = text.trim().toLowerCase();
    return ix.posts.filter((p) =>
      (rel === 'all' || p.tags.relevance === rel) &&
      (!platform || p.platform === platform) &&
      (!field || !value || asList(p.tags[field]).includes(value)) &&
      (!verified || p.quote_ok === true) &&
      (!t || p.text.toLowerCase().includes(t) || String(p.tags.unmet_need ?? '').toLowerCase().includes(t)));
  }, [ix.posts, rel, platform, field, value, verified, text]);

  if (ix.meta.status !== 'tagged') {
    return <div className="wrap py-16"><h1 className="display h2 mb-8">Every tagged post, with its source</h1><NotTagged what="Browsing the tagged posts" /></div>;
  }

  const clear = () => { setRel('settling_or_sharing'); setPlatform(''); setField(''); setValue(''); setText(''); setVerified(false); };

  return (
    <div className="wrap pb-10 pt-12">
      <h1 className="display h1 max-w-[24ch]">Read the reviews</h1>
      <p className="lead mt-5 max-w-[64ch] text-ink-2">
        These are the real posts, in people’s own words. Search for a word, or pick a topic. The labels under each post were added by an AI.
      </p>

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
              {RELEVANCE.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="f-platform" className="label mb-1.5 block">Source</label>
            <select id="f-platform" className={selectCls} value={platform} onChange={(e) => setPlatform(e.target.value)}>
              <option value="">Every source</option>
              {platforms.map((p) => <option key={p} value={p}>{platformName(p)}s</option>)}
            </select>
          </div>
          <details open={!!field || verified} className="space-y-5">
            <summary className="cursor-pointer py-2 text-[15px] font-bold">More filters</summary>
          <div>
            <label htmlFor="f-field" className="label mb-1.5 block">Label</label>
            <select id="f-field" className={selectCls} value={field} onChange={(e) => { setField(e.target.value); setValue(''); }}>
              <option value="">Any label</option>
              {filterable.map((f) => <option key={f.name} value={f.name}>{f.label}</option>)}
            </select>
          </div>
          {fieldDef && (
            <div>
              <label htmlFor="f-value" className="label mb-1.5 block">{fieldDef.label}</label>
              <select id="f-value" className={selectCls} value={value} onChange={(e) => setValue(e.target.value)}>
                <option value="">Any value</option>
                {fieldDef.values.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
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
  );
}
