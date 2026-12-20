import { useCallback, useEffect, useState, useTransition } from 'react';
import { leagues, seasonsOf } from './data.ts';
import { move, placeSearch, readPlace } from './place.ts';
import type { Place } from './place.ts';

const catalogue = leagues.map((l) => ({ league: l.id, seasons: seasonsOf(l.id) }));
const current = () => readPlace(window.location.search, catalogue);

/** The place in the address bar. Moving to another page adds a step to the back button; opening a team doesn't. */
export function usePlace() {
  const [place, setPlace] = useState(current);
  const [isLoading, startTransition] = useTransition();

  useEffect(() => {
    const onBack = () => startTransition(() => setPlace(current()));
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, []);

  const go = useCallback((change: Partial<Place>) => {
    const next = readPlace(placeSearch(move(current(), change)), catalogue);
    const isNewPage = 'league' in change || 'season' in change || 'view' in change;
    window.history[isNewPage ? 'pushState' : 'replaceState'](null, '', placeSearch(next));
    startTransition(() => setPlace(next));
  }, []);

  return { place, go, isLoading };
}

export type Go = ReturnType<typeof usePlace>['go'];
