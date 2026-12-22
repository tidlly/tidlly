import { PostgresStore } from '@mastra/pg';

export const pStore = new PostgresStore({
  id: 'tidlly-store',
  connectionString: process.env.DATABASE_URL!,
});
