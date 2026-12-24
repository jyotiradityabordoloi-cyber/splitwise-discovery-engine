import type { ReactNode } from 'react';
import { asList, pct, useIndex, useSelect } from '../data';
import { Bars, Cross } from '../components/Charts';
import { NotTagged } from '../components/Bits';
import { platformName } from '../components/PostCard';

function Block({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className="card min-w-0 p-5 sm:p-7" aria-label={title}>
      <div className="layer layer--ai">AI reading</div>
      <h2 className="display mt-2 text-[22px] leading-snug">{title}</h2>
      <p className="mt-1 max-w-[62ch] text-[15px] text-muted">{note}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function ByPlatform() {
  const ix = useIndex();
  const select = useSelect();
  const rel = ix.relevant;
  const platforms = [...new Set(rel.map((p) => p.platform))]
    .map((p) => ({ p, posts: rel.filter((x) => x.platform === p) }))
    .sort((a, b) => b.posts.length - a.posts.length);
  const blockers = ix.count(rel, 'blockers').slice(0, 8);
  if (!blockers.length) return <p className="text-muted">No blockers tagged yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left text-[15px]">
        <thead>
          <tr className="border-b border-line-strong text-[13px] text-muted">
            <th className="py-2 pr-4 font-medium">Blocker</th>
            {platforms.map(({ p, posts }) => <th key={p} className="py-2 pr-4 text-right font-medium">{platformName(p).replace(/ (review|comment|post)$/, '')}<span className="num block font-normal">n={posts.length}</span></th>)}
          </tr>
        </thead>
        <tbody>
          {blockers.map((b) => (
            <tr key={b.value} className="border-b border-line">
              <td className="py-2.5 pr-4" title={b.definition}>{b.label}</td>
              {platforms.map(({ p, posts }) => {
                const ids = posts.filter((x) => asList(x.tags.blockers).includes(b.value)).map((x) => x.id);
                return (
                  <td key={p} className="py-2.5 pr-4 text-right">
                    <button type="button" disabled={!ids.length} className="num hover:text-accent disabled:text-muted"
                      aria-label={`${b.label} on ${platformName(p)}: ${ids.length} of ${posts.length}. Show them.`}
                      onClick={() => select({ title: `${b.label} · ${platformName(p)}`, note: `${ids.length} of ${posts.length} posts`, ids })}>
                      {posts.length < 10 ? <span className="text-muted">{ids.length}</span> : pct(ids.length, posts.length)}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-[13px] text-muted">Share of each platform’s posts about settling. Platforms with under 10 posts show raw counts.</p>
    </div>
  );
}

export default function Groups() {
  const ix = useIndex();
  const rel = ix.relevant;
  if (ix.meta.status !== 'tagged') {
    return <div className="wrap py-16"><h1 className="display h2 mb-8">Groups, roles and sources compared</h1><NotTagged what="Comparing groups" /></div>;
  }
  const roles = ix.stating(rel, 'speaker_role');
  return (
    <div className="wrap pb-10 pt-12">
      <p className="label">Segments</p>
      <h1 className="display h2 mt-3 max-w-[24ch]">Groups, roles and sources compared</h1>
      <p className="lead mt-5 max-w-[64ch] text-ink-2">
        Which kinds of group settle fast and which stay open, who is writing, and whether one source tells a different story.
        Only posts that state both sides of a comparison are counted, so each chart says its own n.
      </p>
      <div className="mt-12 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Block title="Settle speed by group type" note="Trips, flatmates, couples, office groups and family groups, by what the writer says about how fast they settle.">
          <Cross posts={rel} row="group_type" col="settle_speed" />
        </Block>
        <Block title="Why it stays open, by group type" note="The four day-7 buckets. Bucket D groups may never mean to settle, which changes what “fixing” them means.">
          <Cross posts={rel} row="group_type" col="metric_bucket" />
        </Block>
        <Block title="Settle speed by group size" note="One slow person keeps the whole expense open, so bigger groups should settle slower if the maths holds.">
          <Cross posts={rel} row="group_size" col="settle_speed" />
        </Block>
        <Block title="Settle speed by amount" note="Small amounts may be waived or forgotten; large ones may wait for payday.">
          <Cross posts={rel} row="amount" col="settle_speed" />
        </Block>
        <Block title="Who is writing" note="Public posts lean towards people who are owed money. This shows how far.">
          <Bars items={ix.count(roles, 'speaker_role')} total={roles.length} field="speaker_role" base="posts that say" />
        </Block>
        <Block title="Blockers by who is writing" note="People who owe money and people who are owed may name different reasons.">
          <Cross posts={rel} row="speaker_role" col="blockers" />
        </Block>
      </div>
      <div className="mt-6">
        <Block title="Blockers by source" note="If one platform’s writers name a blocker far more than the rest, it may say more about that app or its audience than about settling.">
          <ByPlatform />
        </Block>
      </div>
    </div>
  );
}
