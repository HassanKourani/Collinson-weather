/**
 * Backend entry point — Apollo Server 5 in standalone mode.
 *
 * We use `startStandaloneServer` rather than Express because it spins up
 * its own HTTP server (no Express dependency) and gives us CORS and
 * JSON parsing for free. Runs on Bun via Node compat.
 */

import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';
import { makeExecutableSchema } from '@graphql-tools/schema';
import { resolvers } from './resolvers/index.ts';
import { typeDefs } from './schema/typeDefs.ts';

const PORT = Number(process.env.PORT ?? 4000);

const schema = makeExecutableSchema({ typeDefs, resolvers });

const server = new ApolloServer({
  schema,
  // Introspection is enabled so the frontend dev tools and curl
  // smoke tests can inspect the schema.
  introspection: true,
});

// startStandaloneServer enables permissive CORS (*) by default, which is
// fine for local dev. For production we would swap to expressMiddleware
// with an explicit origin allow-list.
const { url } = await startStandaloneServer(server, {
  listen: { port: PORT },
  context: async () => ({}),
});

console.log(`GraphQL ready at ${url}`);
