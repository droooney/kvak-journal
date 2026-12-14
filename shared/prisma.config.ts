import path from 'node:path';

import { defineConfig, env } from 'prisma/config';

import { importEnv } from './utils/env';

importEnv(path.resolve(import.meta.dirname));

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
