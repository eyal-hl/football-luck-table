import { Suspense } from 'react';
import { usePlace } from '../site/usePlace.ts';
import { About } from './About.tsx';
import styles from './App.module.css';
import { Header } from './Header.tsx';
import { LoadError } from './LoadError.tsx';
import { SeasonPage } from './SeasonPage.tsx';

export function App() {
  const { place, go, isLoading } = usePlace();
  return (
    <>
      <Header place={place} go={go} />
      <div className={styles.page} data-loading={isLoading || undefined}>
        <LoadError key={`${place.league} ${place.season} ${place.view}`}>
          <Suspense fallback={<p className={styles.wait}>Loading the matches…</p>}>
            <SeasonPage place={place} go={go} />
          </Suspense>
        </LoadError>
      </div>
      <About />
    </>
  );
}
