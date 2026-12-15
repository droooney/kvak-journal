import { IncomingMessage, ServerResponse } from 'node:http';

import { RedisStore } from 'connect-redis';
import session, { Session } from 'express-session';
import { createClient } from 'redis';

import { DAY } from '../../constants/date';

const redisClient = createClient();

await redisClient.connect();

const redisStore = new RedisStore({
  client: redisClient,
  prefix: 'kvak_journal2:',
});

const sessionMiddleware = session({
  name: 'user_session_key',
  cookie: {
    maxAge: 365 * DAY,
  },
  store: redisStore,
  resave: false,
  saveUninitialized: false,
  secret: 'kvak journal secret',
});

declare module 'express-session' {
  export interface Session {
    userId?: number;
  }
}

export function getSession(req: IncomingMessage, res: ServerResponse): Promise<Session> {
  return new Promise((resolve, reject) => {
    sessionMiddleware(req as any, res as any, (...args) => {
      if (args.length) {
        reject(args[0]);

        return;
      }

      const session = 'session' in req && req.session instanceof Session ? req.session : null;

      if (!session) {
        reject(new Error('Session not found'));

        return;
      }

      resolve(session);
    });
  });
}
