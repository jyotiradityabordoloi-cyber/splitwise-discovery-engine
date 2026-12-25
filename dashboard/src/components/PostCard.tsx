import { BadgeCheck, CircleAlert, ExternalLink, UserRoundCheck, UserRoundX } from 'lucide-react';
import { LevelTag } from './Facts';
import { asList, fmtDate, SILENT, useIndex, type Post } from '../data';

const PLATFORM: Record<string, string> = {
  splitwise: 'Splitwise review, App Store', splitwise_android: 'Splitwise review, Play Store', splitkaro: 'SplitKaro review, App Store',
  other_split_apps: 'Other split app review, App Store',
  google_pay: 'Google Pay review, App Store', phonepe: 'PhonePe review, App Store', paytm: 'Paytm review, App Store', youtube: 'YouTube comment', reddit: 'Reddit post', social: 'Social post', blog: 'Article',
};
export const platformName = (p: string) => PLATFORM[p] ?? p;
/** For lists, the store comes first: "Splitwise review, Play Store" becomes "Play Store: Splitwise reviews". */
export const platformPlural = (p: string) => {
  const [what, store] = platformName(p).split(', ');
  return store ? `${store}: ${what}s` : `${what}s`;
};

const norm = (s: string) => s.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');

/** The verified quote in ink, the rest of the post quieter: highlight by contrast, never by colour. */
function Highlighted({ text, quote }: { text: string; quote: string }) {
  const q = quote.trim().replace(/[.\s]+$/, '');
  const at = q ? norm(text).indexOf(norm(q)) : -1;
  if (at < 0) return <span className="text-ink-2">{text}</span>;
  return (
    <>
      <span className="text-muted">{text.slice(0, at)}</span>
      <span className="font-bold text-ink">{text.slice(at, at + q.length)}</span>
      <span className="text-muted">{text.slice(at + q.length)}</span>
    </>
  );
}

const SHOW = ['blockers', 'group_type', 'settle_methods', 'workarounds', 'add_reasons'];

export function PostCard({ post, compact = false }: { post: Post; compact?: boolean }) {
  const ix = useIndex();
  const t = post.tags;
  const quote = String(t.evidence_quote ?? '');
  const chips = SHOW.flatMap((f) => asList(t[f]).filter((v) => !SILENT.has(v)).map((v) => ({ f, v })));
  const claims = ix.claims.get(post.id) ?? [];
  return (
    <article className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="layer layer--evidence">{platformName(post.platform)}</span>
        <span className="text-[13px] text-muted">{fmtDate(post.date) || 'Date not known'}</span>
        {post.rating != null && <span className="num text-[13px] text-muted">{post.rating}★</span>}
        {post.url && (
          <a className="link ml-auto inline-flex items-center gap-1 text-[14px]" href={post.url} target="_blank" rel="noreferrer">
            {['app_store', 'play_store'].includes(post.source) ? 'App page' : 'Source'} <ExternalLink size={14} aria-hidden />
          </a>
        )}
      </div>
      {post.context && <div className="mt-3 text-[14px] text-muted">{post.context}</div>}
      <p className={`mt-3 whitespace-pre-line ${compact ? 'text-[16px]' : 'text-[17px]'} leading-relaxed`}>
        <Highlighted text={post.text} quote={quote} />
        {post.truncated && <span className="text-muted"> …</span>}
      </p>
      {post.english && (
        <div className="mt-3 rounded-lg bg-surface p-4">
          <span className="text-[13px] font-bold text-muted">In English, translated from {post.written_in} by AI</span>
          {post.english_title && <p className="mt-1 text-[14px] text-muted">{post.english_title}</p>}
          <p className={`mt-1 whitespace-pre-line leading-relaxed ${compact ? 'text-[16px]' : 'text-[17px]'}`}>{post.english}</p>
        </div>
      )}
      {quote && (
        <div className="mt-3 flex items-center gap-1.5 text-[13px] text-muted">
          {post.quote_ok ? (
            <><BadgeCheck size={15} aria-hidden /> The words in bold are exactly as written</>
          ) : (
            <><CircleAlert size={15} aria-hidden /> The AI copied a quote from this post with a mistake, so we don’t show it</>
          )}
        </div>
      )}
      {!compact && t.relevance === 'settling_or_sharing' && (
        <div className="mt-1.5 flex items-center gap-1.5 text-[13px] text-muted">
          {ix.meta.human_check?.ids.includes(post.id) ? <><UserRoundCheck size={15} aria-hidden /> Two AIs agree this is about paying back, and a person has read it</>
            : <><UserRoundX size={15} aria-hidden /> Two AIs agree this is about paying back. No person has checked it yet</>}
        </div>
      )}
      {!compact && claims.length > 0 && (
        <div className="mt-4 border-t border-line pt-4">
          <span className="layer layer--ai">What two AIs read in this post</span>
          <ul className="mt-3 space-y-3">{claims.map((c) => (
            <li key={c.cause} className="flex flex-wrap items-center gap-x-3 gap-y-1.5"><LevelTag level={c.level} /><span className="text-[15px] font-bold">{c.cause}</span>
              <span className="basis-full text-[15px] text-ink-2">“{c.quote}”</span></li>
          ))}</ul>
        </div>
      )}
      {!compact && chips.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
          <span className="layer layer--ai mr-1">AI labels</span>
          {chips.map(({ f, v }) => <span key={f + v} className="chip" title={`${ix.fieldLabel(f)}: ${ix.definition(f, v)}`}>{ix.label(f, v)}</span>)}
          {t.unmet_need ? <span className="basis-full pt-1 text-[14px] text-ink-2">What they need: {String(t.unmet_need)}</span> : null}
        </div>
      )}
    </article>
  );
}
