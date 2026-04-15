import { ApolloClient, HttpLink, InMemoryCache } from '@apollo/client';

/**
 * Apollo Client instance.
 *
 * Apollo Client 4 removed the top-level `uri` shortcut and requires an
 * explicit `link`. The GraphQL endpoint is configurable via
 * VITE_GRAPHQL_URL so we don't hardcode the dev port.
 */
const uri = import.meta.env.VITE_GRAPHQL_URL ?? 'http://localhost:4000/';

export const apolloClient = new ApolloClient({
  link: new HttpLink({ uri }),
  cache: new InMemoryCache(),
});
