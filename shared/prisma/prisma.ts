import path from 'node:path';

import { PrismaPg } from '@prisma/adapter-pg';

import { importEnv } from '../utils/env';

import { PrismaClient } from './generated/client';

importEnv(path.resolve(import.meta.dirname, '..'));

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL,
  }),
});

export default prisma;
