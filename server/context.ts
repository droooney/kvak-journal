import { promisify } from 'node:util';

import { type CreateHTTPContextOptions } from '@trpc/server/adapters/standalone';
import { Session } from 'express-session';
import { getSession } from 'server/utils/session';

export type Context = {
  session: Session;
  saveSession: () => Promise<void>;
};

export async function createContext(opts: CreateHTTPContextOptions): Promise<Context> {
  const session = await getSession(opts.req, opts.res);

  return {
    session,
    saveSession: async () => {
      await promisify((callback) =>
        session.save((err) => {
          if (err) {
            callback(err, null);
          } else {
            callback(null, null);
          }
        }),
      )();
    },
  };
}
