import type { ActivityScore } from '../graphql/queries.ts';

const ACTIVITY_LABELS: Record<ActivityScore['activity'], string> = {
  SKIING: 'Skiing',
  SURFING: 'Surfing',
  OUTDOOR_SIGHTSEEING: 'Outdoor sightseeing',
  INDOOR_SIGHTSEEING: 'Indoor sightseeing',
};

/**
 * One horizontal bar representing a single activity's score for a day.
 * Colour is driven by `rating` via a CSS class, not by inline computation,
 * so design tokens stay in the stylesheet.
 */
export function ActivityBar({ score }: { score: ActivityScore }) {
  const label = ACTIVITY_LABELS[score.activity];
  const ratingClass = `activity-bar__fill activity-bar__fill--${score.rating.toLowerCase()}`;

  return (
    <div className="activity-bar" aria-label={`${label}: ${score.rating}`}>
      <div className="activity-bar__header">
        <span className="activity-bar__label">{label}</span>
        <span className="activity-bar__score">
          {score.score} <span className="activity-bar__rating">· {score.rating}</span>
        </span>
      </div>
      <div className="activity-bar__track">
        <div
          className={ratingClass}
          style={{ width: `${score.score}%` }}
          role="progressbar"
          aria-valuenow={score.score}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
      {score.reasons.length > 0 && (
        <ul className="activity-bar__reasons">
          {score.reasons.map((reason, i) => (
            <li key={i}>{reason}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
