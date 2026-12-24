import { ArrowRight } from 'lucide-react';
import { asList, SILENT, useIndex, useSelect, type Post, type Question, type View } from '../data';
import { Bars, Compare, Cross } from '../components/Charts';
import { NotTagged } from '../components/Bits';

function viewTitle(ix: ReturnType<typeof useIndex>, v: View) {
  switch (v.type) {
    case 'dist': return ix.fieldLabel(v.field);
    case 'focus': return `${ix.fieldLabel(v.field)}: the ones this question is about`;
    case 'cross': return `${ix.fieldLabel(v.row)} by ${ix.fieldLabel(v.col).toLowerCase()}`;
    case 'compare': return `${ix.fieldLabel(v.field)}: fast settlers against slow ones`;
    case 'text': return `${ix.fieldLabel(v.field)}, in the writers’ words as the AI summed them up`;
  }
}

function TextList({ posts, field }: { posts: Post[]; field: string }) {
  const select = useSelect();
  const rows = posts.filter((p) => String(p.tags[field] ?? '').trim());
  if (!rows.length) return <p className="text-muted">No post states this yet.</p>;
  return (
    <div>
      <ul className="divide-y divide-line border-y border-line">
        {rows.slice(0, 10).map((p) => (
          <li key={p.id}>
            <button type="button" className="flex w-full items-baseline gap-4 py-3 text-left hover:text-accent"
              onClick={() => select({ title: String(p.tags[field]), note: 'The post behind this line', ids: [p.id] })}>
              <span className="text-[15px]">{String(p.tags[field])}</span>
              <span className="label ml-auto shrink-0">Read the post</span>
            </button>
          </li>
        ))}
      </ul>
      {rows.length > 10 && (
        <button type="button" className="link mt-3 text-[15px]" onClick={() => select({ title: 'All lines', note: `${rows.length} posts`, ids: rows.map((p) => p.id) })}>
          Read all {rows.length} posts
        </button>
      )}
    </div>
  );
}

function ViewBlock({ v }: { v: View }) {
  const ix = useIndex();
  const rel = ix.relevant;
  let body;
  if (v.type === 'dist') {
    const base = ix.stating(rel, v.field);
    body = (
      <>
        <p className="mb-4 text-[14px] text-muted">{base.length} of {rel.length} posts about settling say anything about this.</p>
        <Bars items={ix.count(base, v.field)} total={base.length} field={v.field} base="posts that say" />
      </>
    );
  } else if (v.type === 'focus') {
    const items = ix.count(rel, v.field).filter((i) => v.values.includes(i.value));
    for (const val of v.values) if (!items.find((i) => i.value === val)) items.push({ value: val, label: ix.label(v.field, val), definition: ix.definition(v.field, val), ids: [], count: 0 });
    body = <Bars items={items} total={rel.length} field={v.field} base="posts about settling" />;
  } else if (v.type === 'cross') {
    body = <Cross posts={rel} row={v.row} col={v.col} />;
  } else if (v.type === 'compare') {
    body = <Compare posts={rel} field={v.field} />;
  } else {
    body = <TextList posts={rel} field={v.field} />;
  }
  return (
    <div className="card p-5 sm:p-7">
      <div className="layer layer--ai">AI reading</div>
      <h3 className="display mt-2 text-[20px] leading-snug">{viewTitle(ix, v)}</h3>
      <div className="mt-5">{body}</div>
    </div>
  );
}

function fieldsOf(q: Question) {
  return q.views.flatMap((v) => (v.type === 'cross' ? [v.row, v.col] : [v.field]));
}

export default function Questions({ param }: { param: string }) {
  const ix = useIndex();
  const select = useSelect();
  const qs = ix.meta.questions;
  const q = qs.find((x) => x.id === param) ?? qs[0];
  const tagged = ix.meta.status === 'tagged';
  const at = qs.indexOf(q);
  const next = qs[at + 1];
  const related = ix.relevant.filter((p) => fieldsOf(q).some((f) => asList(p.tags[f]).some((v) => !SILENT.has(v) && v.trim())));

  return (
    <div className="wrap pb-10 pt-12">
      <p className="label">Fourteen research questions</p>
      <h1 className="display h2 mt-3 max-w-[24ch]">What the posts say about each research question</h1>
      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[300px_minmax(0,1fr)]">
        <nav aria-label="Questions" className="min-w-0 lg:sticky lg:top-[calc(var(--nav)+24px)] lg:self-start">
          <ol className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-0 lg:overflow-visible lg:pb-0">
            {qs.map((x, i) => (
              <li key={x.id} className="shrink-0 lg:shrink">
                <a href={`#/questions/${x.id}`} aria-current={x.id === q.id ? 'page' : undefined}
                  className={`flex min-h-11 items-baseline gap-3 rounded-md px-3 py-2 text-[15px] leading-snug transition-colors ${x.id === q.id ? 'bg-card text-ink shadow-[inset_2px_0_0_var(--color-accent)]' : 'text-muted hover:text-ink'}`}>
                  <span className="num text-[13px]">{String(i + 1).padStart(2, '0')}</span>
                  <span className="hidden lg:inline">{x.question}</span>
                  <span className="lg:hidden">{x.theme}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article aria-labelledby="q-title" className="min-w-0">
          <p className="label">{String(at + 1).padStart(2, '0')} · {q.theme}</p>
          <h2 id="q-title" className="display h3 mt-2 max-w-[34ch] !text-[30px] !leading-[1.15]">{q.question}</h2>
          {tagged ? (
            <>
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <button type="button" className="btn btn--secondary btn--small" disabled={!related.length}
                  onClick={() => select({ title: q.question, note: `${related.length} posts about settling that bear on it`, ids: related.map((p) => p.id) })}>
                  Read the {related.length} posts
                </button>
                <span className="text-[14px] text-muted">Every bar opens the posts behind it.</span>
              </div>
              <div className="mt-8 space-y-6">{q.views.map((v, i) => <ViewBlock key={i} v={v} />)}</div>
            </>
          ) : (
            <div className="mt-8"><NotTagged what="Answering this question" /></div>
          )}
          <div className="mt-6 border-l-2 border-line-strong pl-5">
            <div className="label">What this cannot show</div>
            <p className="mt-1 max-w-[62ch] text-ink-2">{q.limit}</p>
          </div>
          {next && (
            <a href={`#/questions/${next.id}`} className="card card--link mt-10 flex items-center gap-4 p-5">
              <span className="min-w-0">
                <span className="label block">Next question</span>
                <span className="mt-1 block text-[17px]">{next.question}</span>
              </span>
              <ArrowRight className="ml-auto shrink-0" size={20} aria-hidden />
            </a>
          )}
        </article>
      </div>
    </div>
  );
}
