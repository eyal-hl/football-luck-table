import { use } from 'react';
import { loadSeason } from '../site/data.ts';
import type { SeasonFile } from '../model/types.ts';
import type { Place } from '../site/place.ts';
import type { Go } from '../site/usePlace.ts';
import { FormView } from './FormView.tsx';
import { LuckView } from './LuckView.tsx';
import { MiniView } from './MiniView.tsx';
import { NextView } from './NextView.tsx';
import { PointsView } from './PointsView.tsx';
import { SeasonView } from './SeasonView.tsx';

export interface ViewProps {
  place: Place;
  go: Go;
  season: SeasonFile;
}

/** The pages that look at one season. */
export function SeasonPage({ place, go }: { place: Place; go: Go }) {
  const season = use(loadSeason(place.league, place.season));
  const props = { place, go, season };
  switch (place.view) {
    case 'next':
      return <NextView {...props} />;
    case 'points':
      return <PointsView {...props} />;
    case 'season':
      return <SeasonView {...props} />;
    case 'form':
      return <FormView {...props} />;
    case 'mini':
      return <MiniView {...props} />;
    default:
      return <LuckView {...props} />;
  }
}
