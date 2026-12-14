import { importEnv } from 'shared/utils/env';

importEnv(import.meta.dirname);

await import('@/index');
