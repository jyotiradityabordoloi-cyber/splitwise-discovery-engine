import { ExternalLink } from 'lucide-react';
import { fmtDate, useIndex, useSelect } from '../data';
import { platformName } from './PostCard';

// The posts about unsettled money, split by what they actually show, so an app fault is never read as a late friend.

export function Unsettled() {
  const ix = useIndex();
  const select = useSelect();
  const { late } = ix.meta;
  const groups = [
    { ids: late.overdue_ids, title: 'Overdue or refused', look: 'text-bad', text: 'Someone was expected to pay their share and hasn’t, or won’t.' },
    { ids: late.app_ids, title: 'App or record problem', look: 'text-ink', text: 'The app stopped them settling, lost track, or didn’t show a payment. Not proof that anyone paid late.' },
    { ids: late.unclear_ids, title: 'Not clear', look: 'text-ink', text: 'The post is too short or vague, or the two AIs disagreed about whether money was overdue.' },
  ];
  return (
    <section className="border-t border-line py-14 sm:py-20">
      <div className="wrap">
        <h2 className="display h2 max-w-[26ch]">What the {late.ids.length} posts really show</h2>
        <p className="lead mt-3 max-w-[62ch] text-ink-2">Each one mentions a shared cost that isn’t settled, or doesn’t show as settled. The reasons differ, so we keep them apart.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {groups.map((g) => (
            <button key={g.title} type="button" className="card card--link flex flex-col justify-start p-5 text-left sm:p-6" onClick={() => select({ title: g.title, note: g.text, ids: g.ids })}>
              <span className={`block text-[36px] font-bold leading-none ${g.look}`}>{g.ids.length}</span>
              <span className="mt-3 block text-[18px] font-bold">{g.title}</span>
              <span className="mt-1 block text-[16px] text-ink-2">{g.text}</span>
            </button>
          ))}
        </div>
        <h3 className="display h3 mt-12">The {late.over_7_ids.length} posts that passed 7 days</h3>
        <p className="mt-2 max-w-[68ch] text-[17px] text-ink-2">These are part of the {late.overdue_ids.length} overdue posts. The other {late.overdue_ids.length - late.over_7_ids.length} give no clear time, or the two AIs disagreed on it. In two of the posts the time is indirect: how long the unpaid expenses kept building up, and how long a friend has stayed without paying anything.</p>
        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {late.over_7_ids.map((id) => {
            const p = ix.byId.get(id);
            return p && (
              <li key={id} className="card flex flex-col p-5 sm:p-6">
                <span className="text-[14px] text-muted">{platformName(p.platform)}{p.date && `, ${fmtDate(p.date)}`}</span>
                <p className="mt-2 text-[17px]">“{late.over_7_quotes[id]}”</p>
                <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-4 text-[15px]">
                  <button type="button" className="link" onClick={() => select({ title: 'Open for more than 7 days', note: 'Both AIs agreed.', ids: [id] })}>Read the post</button>
                  {p.url ? (
                    <a className="link inline-flex items-center gap-1" href={p.url} target="_blank" rel="noreferrer">
                      {p.source === 'app_store' ? 'App page' : p.source === 'youtube' ? 'Video page' : 'Original'} <ExternalLink size={14} aria-hidden />
                    </a>
                  ) : <span className="text-muted">Link not saved</span>}
                </div>
              </li>
            );
          })}
        </ul>
        {late.loan_ids.length > 0 && <div className="card mt-10 p-5 sm:p-8">
          <h3 className="display h3">Why only {late.ids.length}, when so many people say a friend won’t pay?</h3>
          <p className="mt-2 max-w-[72ch] text-[17px] text-ink-2">
            Another <button type="button" className="link" onClick={() => select({ title: 'Comments about personal loans', note: 'Money lent to someone, not a shared cost. Sorted by one AI and not in the main count.', ids: late.loan_ids })}>{late.loan_ids.length} comments</button> are
            about personal loans, often money lent to a friend who hasn’t given it back. That is a real problem, but our goal is about shared expenses such as trips, rent and dinners, so we keep them apart. One AI sorted these comments.
          </p>
        </div>}
      </div>
    </section>
  );
}
