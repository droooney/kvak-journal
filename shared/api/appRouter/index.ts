import { router } from '../trpc';

import * as endpoints from './endpoints';

export const appRouter = router(endpoints);

export type AppRouter = typeof appRouter;
