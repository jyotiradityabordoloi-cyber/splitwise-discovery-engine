import { useState } from 'react';
import { useIndex, useSelect, type Post } from '../data';

// Who people were sharing costs with, and what goes wrong in each group. Posts that name no group are left out of the graph.
// YouTube comments are shown apart: many only react to a video, and the group often comes from its title.

const FEW = 15;
const TOP = 4;
const GROUPS: [string, string][] = [['friends_general', 'Friends'], ['trip', 'Trips'], ['flatmates', 'Flatmates'], ['couple', 'Couples']];

const isVideo = (p: Post) => p.platform === 'youtube';
const split = (l: Post[]) => ({ posts: l.filter((p) => !isVideo(p)).length, videos: l.filter(isVideo).length });

function Bar({ list, of }: { list: Post[]; of: number }) {
  const { posts, videos } = split(list);
  return (
    <span className="mt-2 flex h-3 gap-[2px] overflow-hidden rounded-full bg-surface" aria-hidden>
      {posts > 0 && <span className="h-3 bg-brand" style={{ width: `${(100 * posts) / of}%` }} />}
      {videos > 0 && <span className="h-3 bg-mid" style={{ width: `${(100 * videos) / of}%` }} />}
    </span>
  );
}

export function Groups() {
  const ix = useIndex();
  const select = useSelect();
  const [open, setOpen] = useState('');
  const [all, setAll] = useState(false);
  const groups = GROUPS.map(([key, label]) => ({ key, label, list: ix.relevant.filter((p) => p.tags.group_type === key) })).filter((g) => g.list.length);
  if (!groups.length) return null;
  const g = groups.find((x) => x.key === open);
  const most = Math.max(...groups.map((x) => x.list.length));
  const silent = ix.relevant.filter((p) => p.tags.group_type === 'unknown').length;
  const other = ix.relevant.length - silent - groups.reduce((n, x) => n + x.list.length, 0);

  return (
    <section id="groups" className="border-t border-line py-14 sm:py-20">
      <div className="wrap">
        <h2 className="display h2 max-w-[26ch]">Who were they sharing with?</h2>
        <p className="lead mt-3 max-w-[62ch] text-ink-2">Each group has its own problems. Choose one to see what goes wrong.</p>
        <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-ink-2">
          <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-brand" aria-hidden />Reviews and posts</span>
          <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-mid" aria-hidden />YouTube comments</span>
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4" role="group" aria-label="Choose a group">
          {groups.map((x) => {
            const n = split(x.list);
            const on = x.key === open;
            return (
              <button key={x.key} type="button" aria-expanded={on} aria-controls="group-details" onClick={() => { setOpen(on ? '' : x.key); setAll(false); }}
                className={`block w-full cursor-pointer rounded-lg border-2 p-4 text-left transition-colors ${on ? 'border-accent bg-mint' : 'border-line hover:bg-surface'}`}>
                <span className="block sm:flex sm:items-baseline sm:justify-between sm:gap-3">
                  <span className="block text-[18px] font-bold leading-snug">{x.label}</span>
                  <span className="block text-[15px] text-ink-2">{x.list.length} posts</span>
                </span>
                <Bar list={x.list} of={most} />
                <span className="sr-only">{n.posts} reviews and posts, {n.videos} YouTube comments</span>
              </button>
            );
          })}
        </div>
        <div id="group-details" aria-live="polite">{g && <Details label={g.label} list={g.list} all={all} onAll={() => setAll(true)} select={select} />}</div>
        <p className="mt-4 max-w-[80ch] text-[15px] text-muted">
          Not shown: {silent} posts where the group isn’t clear, and {other} about other or mixed groups. A longer bar means more posts, not a bigger group or later payment.
        </p>
      </div>
    </section>
  );
}

function Details({ label, list, all, onAll, select }: { label: string; list: Post[]; all: boolean; onAll: () => void; select: ReturnType<typeof useSelect> }) {
  const { meta } = useIndex();
  const late = new Set(meta.late.overdue_ids);
  const overdue = list.filter((p) => late.has(p.id)).length;
  const problems = (meta.compare?.areas ?? []).map((a) => { const ids = new Set(a.ids); return { title: a.title, list: list.filter((p) => ids.has(p.id)) }; })
    .filter((x) => x.list.length).sort((a, b) => b.list.length - a.list.length);
  const perVideo = new Map<string, number>();
  for (const p of list) if (isVideo(p) && p.context) perVideo.set(p.context, (perVideo.get(p.context) ?? 0) + 1);
  const topTwo = [...perVideo.values()].sort((a, b) => b - a).slice(0, 2).reduce((n, x) => n + x, 0);
  const show = (title: string, note: string, posts: Post[]) => select({ title, note, ids: posts.map((p) => p.id) });
  const more = problems.length - TOP;
  return (
    <div className="card mt-3 p-4 sm:p-5">
      <p className="px-2 text-[16px] text-ink-2">
        <b className="text-ink">{label}:</b> <b className={overdue ? 'text-bad' : 'text-ink'}>{overdue || 'none'}</b> of the {list.length} posts {overdue === 1 ? 'describes' : 'describe'} overdue or refused money.
        {list.length < FEW && ' Too few posts to compare, so treat these as examples.'}
        {2 * topTwo > list.length && perVideo.size > 2 && ` ${topTwo} are comments on just two videos, so this group looks bigger than it is.`}
      </p>
      <ul className="mt-3 grid gap-x-8 gap-y-1 md:grid-cols-2">
        {problems.slice(0, all ? undefined : TOP).map((x) => (
          <li key={x.title}>
            <button type="button" className="block w-full cursor-pointer rounded-md p-2 text-left transition-colors hover:bg-surface"
              onClick={() => show(`${label}: ${x.title}`, 'Posts from this group that name this problem.', x.list)}>
              <span className="flex items-baseline justify-between gap-4">
                <span className="text-[16px] font-bold leading-snug">{x.title}</span>
                <span className="shrink-0 text-[15px] text-ink-2">{x.list.length}<span className="sr-only"> posts</span></span>
              </span>
              <Bar list={x.list} of={list.length} />
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex flex-wrap gap-x-6 gap-y-2 px-2 text-[16px]">
        {!all && more > 0 && <button type="button" className="link" onClick={onAll}>Show {more} smaller {more === 1 ? 'problem' : 'problems'}</button>}
        <button type="button" className="link" onClick={() => show(label, 'Every post about paying back in this group. AI chose the group.', list)}>Read all {list.length} posts</button>
      </p>
    </div>
  );
}
