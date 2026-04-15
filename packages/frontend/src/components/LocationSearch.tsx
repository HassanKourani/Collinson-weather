import { useLazyQuery } from '@apollo/client/react';
import { useState, type FormEvent } from 'react';
import {
  SEARCH_LOCATIONS,
  type Location,
  type SearchLocationsData,
  type SearchLocationsVars,
} from '../graphql/queries.ts';

interface Props {
  onSelect: (location: Location) => void;
  selected: Location | null;
}

/**
 * Free-text location search backed by the searchLocations query.
 * Uses useLazyQuery + a submit button rather than debounced autocomplete
 * — simpler, and the extra latency of an explicit submit is acceptable
 * for a take-home. A production version would debounce on keystroke.
 */
export function LocationSearch({ onSelect, selected }: Props) {
  const [query, setQuery] = useState('');
  const [runSearch, { data, loading, error }] = useLazyQuery<
    SearchLocationsData,
    SearchLocationsVars
  >(SEARCH_LOCATIONS);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    runSearch({ variables: { query: query.trim(), limit: 6 } });
  }

  const results = data?.searchLocations ?? [];

  return (
    <section className="location-search">
      <form onSubmit={handleSubmit} className="location-search__form">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search a city or town…"
          aria-label="City or town"
          className="location-search__input"
        />
        <button type="submit" disabled={loading || !query.trim()}>
          {loading ? 'Searching…' : 'Search'}
        </button>
      </form>

      {error && (
        <p className="error" role="alert">
          Search failed: {error.message}
        </p>
      )}

      {results.length > 0 && (
        <ul className="location-search__results">
          {results.map((loc) => {
            const isSelected = selected?.id === loc.id;
            return (
              <li key={loc.id}>
                <button
                  type="button"
                  onClick={() => onSelect(loc)}
                  className={`location-search__result${isSelected ? ' is-selected' : ''}`}
                  aria-pressed={isSelected}
                >
                  <span className="location-search__result-name">{loc.name}</span>
                  <span className="location-search__result-meta">
                    {[loc.admin1, loc.country].filter(Boolean).join(', ')}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {data && results.length === 0 && !loading && (
        <p className="muted">No matches. Try a different spelling.</p>
      )}
    </section>
  );
}
