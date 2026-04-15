import { useState } from 'react';
import './App.css';
import { ActivityRankingView } from './components/ActivityRankingView.tsx';
import { LocationSearch } from './components/LocationSearch.tsx';
import type { Location } from './graphql/queries.ts';

/**
 * App shell: a single-page layout that owns the selected Location and
 * composes <LocationSearch /> with <ActivityRankingView />.
 */
function App() {
  const [selected, setSelected] = useState<Location | null>(null);

  return (
    <div className="app">
      <header className="app__header">
        <h1>Where to go this week</h1>
        <p className="muted">
          Rank the next 7 days for skiing, surfing, and sightseeing based on
          weather.
        </p>
      </header>

      <main className="app__main">
        <LocationSearch onSelect={setSelected} selected={selected} />
        {selected && <ActivityRankingView location={selected} />}
      </main>
    </div>
  );
}

export default App;
