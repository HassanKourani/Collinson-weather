import type { DailyActivityRanking } from '../graphql/queries.ts';
import { ActivityBar } from './ActivityBar.tsx';

const DATE_FORMATTER = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});

/**
 * Card for one day: weather summary header + four activity bars
 * (already sorted desc by score on the server).
 */
export function DayCard({ day }: { day: DailyActivityRanking }) {
  const date = DATE_FORMATTER.format(new Date(day.date));
  const w = day.weather;

  return (
    <article className="day-card">
      <header className="day-card__header">
        <h3 className="day-card__date">{date}</h3>
        <dl className="day-card__weather">
          {w.tempMax !== null && w.tempMin !== null && (
            <div>
              <dt>Temp</dt>
              <dd>{Math.round(w.tempMin)}° / {Math.round(w.tempMax)}°C</dd>
            </div>
          )}
          {w.precipitationSum !== null && (
            <div>
              <dt>Rain</dt>
              <dd>{w.precipitationSum.toFixed(1)} mm</dd>
            </div>
          )}
          {w.snowfallSum !== null && w.snowfallSum > 0 && (
            <div>
              <dt>Snow</dt>
              <dd>{w.snowfallSum.toFixed(1)} cm</dd>
            </div>
          )}
          {w.windSpeedMax !== null && (
            <div>
              <dt>Wind</dt>
              <dd>{Math.round(w.windSpeedMax)} km/h</dd>
            </div>
          )}
          {w.waveHeightMax !== null && (
            <div>
              <dt>Waves</dt>
              <dd>{w.waveHeightMax.toFixed(1)} m</dd>
            </div>
          )}
        </dl>
      </header>

      <div className="day-card__activities">
        {day.activities.map((a) => (
          <ActivityBar key={a.activity} score={a} />
        ))}
      </div>
    </article>
  );
}
