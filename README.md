# Weather Activity Ranker

A small web app that takes a city or town and returns a 7-day ranking of
how desirable each day is for **skiing, surfing, outdoor sightseeing,
and indoor sightseeing** based on [Open-Meteo](https://open-meteo.com/)
weather data.

## Running it

```bash
bun install               # installs both workspaces
bun run dev               # runs backend (:4000) and frontend (:5173) in parallel
```

Then open <http://localhost:5173>. Type a city (e.g. `Chamonix`,
`Sydney`, `Zurich`), hit **Search**, pick a result, and the 7-day grid
renders.

### Independent commands

```bash
# backend only
bun run --filter @weather-ranker/backend dev

# frontend only
bun run --filter @weather-ranker/frontend dev

# backend unit tests
bun run --filter @weather-ranker/backend test
```

## Architecture

```
                    Open-Meteo (forecast + marine + geocoding APIs)
                                    │
                                    ▼
                 ┌──────────────────────────────────┐
                 │  Backend (Bun + Apollo Server 5) │
                 │                                  │
                 │   services/geocoding.ts          │
                 │   services/weather.ts            │◄── Promise.allSettled,
                 │                                  │    marine-failure fallback
                 │   services/scoring/              │
                 │     ├─ normalize.ts              │
                 │     ├─ ski.ts        ┐           │
                 │     ├─ surf.ts       │ Strategy  │
                 │     ├─ outdoor.ts    │ pattern   │
                 │     ├─ indoor.ts     ┘           │
                 │     └─ index.ts (orchestrator)   │
                 │                                  │
                 │   schema/typeDefs.ts             │
                 │   resolvers/index.ts             │
                 └──────────────────┬───────────────┘
                                    │ GraphQL over HTTP
                                    ▼
                 ┌──────────────────────────────────┐
                 │  Frontend (Vite + React +        │
                 │   Apollo Client 4)               │
                 │                                  │
                 │   <LocationSearch>               │
                 │   <ActivityRankingView>          │
                 │     └─ <DayCard>                 │
                 │         └─ <ActivityBar>         │
                 └──────────────────────────────────┘
```

### Key technical choices

**Monorepo with Bun workspaces.** Single `bun install` at the root, one
`bun run dev` to start both servers. `bun:test` runs the backend unit
suite.

**Apollo Server 5 in standalone mode** (`startStandaloneServer`). It
ships with its own HTTP server and permissive CORS for localhost, so we
avoid Express. Apollo Server 5 works on Bun via the Node compat layer.

**Strategy pattern for scoring.** Every activity implements the single
`ActivityScorer` interface (`activity` + pure `score(weather)`
function). The orchestrator iterates a flat array of scorers — there
are no `switch` statements anywhere. **Adding a new activity is one new
file and one array entry.** See
[`packages/backend/src/services/scoring/`](packages/backend/src/services/scoring/).

**Shared `normalize()` utility.** Each scorer declares its thresholds
as `{ ideal: [lo, hi], acceptable: [lo, hi] }` bands and calls one
function that maps a raw metric to a 0-1 fitness value. This keeps the
four scorers reading like declarative threshold tables rather than
ad-hoc branching.

**Marine API fallback.** Marine and forecast requests are issued in
parallel with `Promise.allSettled`. If the marine call fails or the
location is inland (Open-Meteo returns empty/NaN wave arrays), every
day's `waveHeightMax` is set to `null`. The surf scorer detects this,
caps the score, and surfaces a user-visible reason
(`"No ocean data available for this location — likely inland"`). This
avoids building a coastal-detection service.

**Indoor sightseeing is not modelled as the inverse of outdoor.** It
has its own positive drivers (rain, extreme temperatures, strong wind)
plus a floor of ~45 — so a perfect mild day can score 85 outdoor _and_
55 indoor, which matches how people actually make choices. If indoor
were `100 - outdoor`, mild days would artificially discourage museums.

**Apollo Client 4 with HttpLink.** Apollo Client 4 removed the
top-level `uri` shortcut on the `ApolloClient` constructor, so the
setup uses an explicit `HttpLink`. The endpoint is configurable via
`VITE_GRAPHQL_URL`.

**Hand-written GraphQL types on the frontend.** For a four-query
surface, handwriting types is lower overhead than adding a
graphql-codegen step. `graphql-codegen` is what I would reach for once
the surface grows.

**Plain CSS (no Tailwind, no CSS-in-JS).** Design tokens live in
`:root`, dark mode via `prefers-color-scheme`, a single rating-colour
scale drives every progress bar. Zero build-time complexity.

## How AI assisted

AI (Claude) was used throughout, with judgment applied at each step:

- **Helped enhancing the documentation.** AI assisted in structuring and
  refining this README, organising the architecture diagram, trade-off
  table, and layout section into a coherent narrative that accurately
  reflects the codebase.
- **Architecture review.** I ran a `Plan` agent to challenge my
  proposed approach. It agreed on the Strategy pattern but pushed back
  on two things: the `WeekSummary` computed field (trivial but
  scope-creepy — I cut it), and debounced autocomplete (I cut it for a
  simpler submit pattern). It also validated the independent-drivers
  model for indoor sightseeing over the naïve "inverse of outdoor"
  model.
- **Boilerplate reduction.** Apollo Server bootstrap, Vite aware
  tsconfig tweaks, and scorer threshold table scaffolding were
  AI-generated, which saved a couple minutes of reference checking they would otherwise take
- **Scoring heuristic weights.** AI produced first draft weights that I
  sanity-checked against the Chamonix (spring, no snow -> ski poor,
  outdoor excellent) and Sydney (coastal -> surf excellent) smoke tests
  Where the first draft weights produced unreasonable rankings they
  were tuned manually

Judgment applied:

- **Rejected AI's first-draft indoor model** of `100 outdoor` because
  it forcs zero-sum behaviour that doesn't match reality.
- **Rejected the suggestion to install graphql-yoga** on the backend
  even though it's a lighter runtime — Apollo Server was already in
  `node_modules`, so swapping would have burned time for no user-facing
  gain.
- **Kept tests tight.** AI suggested integration tests for resolvers
  too; I stopped at scorer unit tests because that's where the domain
  risk lives.

## Omissions and trade-offs

Deliberately left out to stay inside a ~3-hour scope:

| Omitted                          | Why                                                                         | Fix in a production version                                                                   |
| -------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Debounced autocomplete           | Submit-button pattern is 1/3 the code and demonstrates the same data flow   | Add `useDeferredValue` + 250ms debounce + keyboard nav on the results list                    |
| Open-Meteo response caching      | API is already fast and rate-limit-friendly for a demo                      | In memry Redis keyed by `(lat,lon,day)` with 15-30 min TTL;                                   |
| GraphQL code generation          | 4-query surface doesn't pay back the codegen setup                          | Add `graphql-codegen` with the `typescript-react-apollo` preset once the query count grows    |
| E2E / resolver integration tests | Scorer unit tests cover the domain risk; transport layer is thin            | Cypress happy-path test + a resolver integration test with a mocked weather service           |
| Persistence / auth               | Out of scope for a weather-ranking demo                                     | OAuth via the provider of choice                                                              |
| Rate limiting / retry            | Single-user local demo                                                      | Upstream rate limiter (per-IP) and per-upstream circuit breaker with exponential back-off     |
| Data-driven scoring weights      | Thresholds are hand-tuned heuristics                                        | Collect user feedbacks and maybe create an LLM to detect if it was accurate                   |
| WeekSummary / "best day" field   | The 7-day grid communicates best-day visually                               | Add a `summary { bestActivity, bestDay }` GraphQL field computed from the already-ranked days |
| Accessibility polish             | Basic ARIA roles are present; keyboard nav of the results list is not tuned | Add focus management, Enter-to-select, aria-live for loading states                           |
| Logging                          | No structured logging in place                                              | Add request/response logging, error tracking, and observability tooling                       |

### Shortcuts I took

- **CORS is `*` by default** via Apollo Server's standalone mode. Fine
  for localhost; production would swap to `expressMiddleware` with an
  explicit allow-list.
- **Error handling is coarse.** Upstream failures become a generic
  `GraphQLError` with the cause surfaced in `extensions.detail`. A
  richer taxonomy (not-found vs upstream-down vs bad-request) would
  drive better UI messaging.
- **No config validation.** `process.env.PORT` and `VITE_GRAPHQL_URL`
  are read directly. A production setup would validate via `zod`.

## Layout

```
packages/backend/
  src/
    index.ts                       # Apollo Server 5 standalone bootstrap
    schema/typeDefs.ts             # SDL (mirrors domain types)
    resolvers/index.ts             # thin adapters over services
    services/
      geocoding.ts                 # Open-Meteo geocoding client
      weather.ts                   # forecast + marine (Promise.allSettled)
      scoring/
        normalize.ts               # shared 0-1 mapping utility
        types.ts                   # ActivityScorer interface
        ski.ts, surf.ts, …         # one file per activity
        index.ts                   # registry + orchestrator
        __tests__/scorers.test.ts  # bun:test
    types/index.ts                 # shared domain contract

packages/frontend/
  src/
    apollo/client.ts               # ApolloClient with HttpLink
    graphql/queries.ts             # queries + hand-typed responses
    components/
      LocationSearch.tsx
      ActivityRankingView.tsx
      DayCard.tsx
      ActivityBar.tsx
    App.tsx, main.tsx              # shell + ApolloProvider
    index.css, App.css             # design tokens + component styles
```
