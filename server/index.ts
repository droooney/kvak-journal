import { promisify } from 'node:util';

import { createHTTPServer } from '@trpc/server/adapters/standalone';
import colors from 'colors/safe';
import cors from 'cors';
import { appRouter } from 'shared/api/appRouter';
import { createContext } from 'shared/api/context';
import { SERVER_PORT } from 'shared/constants/server';

const server = createHTTPServer({
  middleware: cors({
    origin: (requestOrigin, callback) => {
      callback(null, requestOrigin);
    },
    credentials: true,
  }),
  router: appRouter,
  createContext,
});

await promisify((callback) =>
  server.listen(SERVER_PORT, () => {
    callback(null, null);
  }),
)();

console.log(colors.green(`Server listening on port ${SERVER_PORT}`));
