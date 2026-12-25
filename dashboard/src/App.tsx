import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type ReactElement } from 'react';
import { DataContext, Index, loadData, SelectionContext, type Data, type Selection } from './data';
import { Drawer, Footer, Nav, useRoute } from './components/Shell';
import { AskBox } from './ask/AskBox';
import { Guide } from './components/Guide';
import { FakeBanner } from './components/Bits';
import Home from './views/Home';

const Causes = lazy(() => import('./views/Causes'));
const Opportunities = lazy(() => import('./views/Opportunities'));
const People = lazy(() => import('./views/People'));
const Questions = lazy(() => import('./views/Questions'));
const Posts = lazy(() => import('./views/Posts'));
const Tour = lazy(() => import('./views/Tour'));
const Method = lazy(() => import('./views/Method'));

export default function App() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [sel, setSel] = useState<Selection | null>(null);
  const route = useRoute();
  useEffect(() => { loadData().then(setData).catch((e) => setError(String(e))); }, []);
  const ix = useMemo(() => (data ? new Index(data.meta, data.posts, data.detective, data.causes) : null), [data]);
  const close = useCallback(() => setSel(null), []);

  if (error) return <p className="wrap py-24">The research data could not load ({error}).</p>;
  if (!ix) return <div className="wrap py-24 text-muted" aria-busy="true">Loading the research data</div>;

  const views: Record<string, ReactElement> = {
    home: <Home />, tour: <Tour param={route.param} />, opportunities: <Opportunities />, causes: <Causes />, people: <People />, questions: <Questions />, posts: <Posts query={route.query} />, method: <Method />,
  };
  return (
    <DataContext.Provider value={ix}>
      <SelectionContext.Provider value={setSel}>
        <Nav view={route.view} />
        <div className="pt-[var(--nav)]">
          <FakeBanner />
          <main id="main" tabIndex={-1} className="outline-none">
            <Suspense fallback={<div className="wrap py-24 text-muted">Loading</div>}>
              {views[route.view] ?? <Home />}
            </Suspense>
          </main>
          <Footer />
        </div>
        <AskBox view={route.view} />
        <Guide view={route.view} />
        <Drawer sel={sel} onClose={close} />
      </SelectionContext.Provider>
    </DataContext.Provider>
  );
}
