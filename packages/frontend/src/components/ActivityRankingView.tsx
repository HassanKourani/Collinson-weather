import { useQuery } from '@apollo/client/react';
import {
  ACTIVITY_RANKING,
  type ActivityRankingData,
  type ActivityRankingVars,
  type Location,
} from '../graphql/queries.ts';
import { DayCard } from './DayCard.tsx';

/**
 * The main ranking view: fetches 7-day activity rankings for a location
 * and renders a grid of DayCards. Handles loading/error/empty states.
 */
export function ActivityRankingView({ location }: { location: Location }) {
  const { data, loading, error } = useQuery<
    ActivityRankingData,
    ActivityRankingVars
  >(ACTIVITY_RANKING, {
    variables: {
      latitude: location.latitude,
      longitude: location.longitude,
      locationName: location.name,
    },
    fetchPolicy: 'cache-and-network',
  });

  if (loading && !data) {
    return <p className="muted">Loading 7-day forecast…</p>;
  }

  if (error) {
    return (
      <p className="error" role="alert">
        Could not load forecast: {error.message}
      </p>
    );
  }

  if (!data) return null;

  const { days, location: loc } = data.activityRanking;

  return (
    <section className="ranking">
      <header className="ranking__header">
        <h2>
          {loc.name}
          {loc.admin1 && <span className="muted">, {loc.admin1}</span>}
          {loc.country && <span className="muted">, {loc.country}</span>}
        </h2>
        <p className="muted">Activity rankings for the next {days.length} days</p>
      </header>
      <div className="ranking__grid">
        {days.map((day) => (
          <DayCard key={day.date} day={day} />
        ))}
      </div>
    </section>
  );
}
