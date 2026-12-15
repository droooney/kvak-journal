import { TRPCError } from '@trpc/server';
import jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';
import { z } from 'zod';

import prisma from '../../prisma/prisma';
import { parseMap } from '../../utils/game/gridFiles';
import { parseSetId } from '../../utils/game/level';
import { SimpleSolution, Solver } from '../../utils/game/solver/Solver';
import { isDefined } from '../../utils/is';
import { withRetries } from '../../utils/promise';
import { publicProcedure } from '../trpc';
import { findKvakJournalUserData, isSetAvailable } from '../utils/game';

import { SolveResult } from './types';

export type LevelInfo = {
  id: string;
  isSolved: boolean;
};

export type SetInfo = {
  id: string;
  zone: number;
  isAvailable: boolean;
  isAttempted: boolean;
  isSolved: boolean;
  levels: LevelInfo[];
};

export type AppKvakJournalUserData = {
  id: number;
  hasAccessToSolutionRequest: boolean;
  availableZones: number[];
  setsInfo: SetInfo[];
};

const client = jwksClient({
  jwksUri: 'https://oauth.telegram.org/.well-known/jwks.json',
});

export const getUserInfo = publicProcedure.query(async ({ ctx }): Promise<AppKvakJournalUserData | null> => {
  const { userId } = ctx.session;

  if (!isDefined(userId)) {
    return null;
  }

  return await findKvakJournalUserData(userId);
});

export const noAuthLogin = publicProcedure.mutation(async ({ ctx }) => {
  if (process.env.NO_AUTH !== 'true') {
    throw new TRPCError({
      code: 'FORBIDDEN',
    });
  }

  // TODO: find first in db
  ctx.session.userId = 1;

  await ctx.saveSession();
});

export const login = publicProcedure
  .input(
    z.object({
      idToken: z.string(),
    }),
  )
  .mutation(async ({ ctx, input }) => {
    const { idToken } = input;

    const telegramUserId = await withRetries({
      retriesCount: 5,
      timeout: 500,
      task: () =>
        new Promise<number>((resolve, reject) => {
          jwt.verify(
            idToken,
            (header, callback) => {
              client.getSigningKey(header.kid, function (err, key) {
                if (err || !key) {
                  callback(err);
                } else {
                  callback(null, key.getPublicKey());
                }
              });
            },
            {
              algorithms: ['RS256'],
              ignoreExpiration: false,
              audience: process.env.KVAK_CLIENT_ID,
              issuer: 'https://oauth.telegram.org',
              complete: true,
            },
            (err, decoded) => {
              if (err || !decoded) {
                console.log('auth error', err);

                reject(
                  new TRPCError({
                    code: 'BAD_REQUEST',
                  }),
                );

                return;
              }

              const parsed = z
                .object({
                  id: z.string().transform(Number),
                })
                .safeParse(decoded.payload);

              if (!parsed.success || Number.isNaN(parsed.data.id)) {
                reject(
                  new TRPCError({
                    code: 'BAD_REQUEST',
                  }),
                );

                return;
              }

              resolve(parsed.data.id);
            },
          );
        }),
    });

    const user = await prisma.kvakJournalUser.upsert({
      where: {
        authType: 'telegram',
        telegramUserId,
      },
      create: {
        authType: 'telegram',
        telegramUserId,
      },
      update: {},
    });

    ctx.session.userId = user.id;

    await ctx.saveSession();
  });

export const attemptSet = publicProcedure
  .input(
    z.object({
      setId: z.string(),
    }),
  )
  .mutation(async ({ ctx, input }) => {
    const { userId } = ctx.session;
    const { setId } = input;

    if (!userId) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
      });
    }

    if (!(await isSetAvailable(setId))) {
      return false;
    }

    const userData = await findKvakJournalUserData(userId);
    const isAttempted = userData.setsInfo.find((setInfo) => setInfo.id === setId)?.isAttempted ?? false;

    if (isAttempted) {
      return true;
    }

    const parsedSetId = parseSetId(setId);

    if (!parsedSetId) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
      });
    }

    if (!userData.availableZones.includes(parsedSetId.zone)) {
      return false;
    }

    await prisma.kvakJournalSetData.upsert({
      where: {
        userId_setId: {
          userId,
          setId,
        },
      },
      create: {
        userId,
        setId,
        isAttempted: true,
      },
      update: {
        isAttempted: true,
      },
    });

    return true;
  });

export const solveLevel = publicProcedure
  .input(
    z.object({
      levelId: z.string(),
      solution: SimpleSolution,
    }),
  )
  .mutation(async ({ ctx, input }): Promise<SolveResult> => {
    const { userId } = ctx.session;
    const { levelId, solution } = input;

    if (!userId) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
      });
    }

    const solver = new Solver(await parseMap(levelId));

    if (!solver.loadSolution(solution) || !solver.prepareForSolutionCheck() || !solver.validate()) {
      return {
        code: 'invalid',
        isValid: false,
      };
    }

    const isNew = await prisma.$transaction(async (prisma) => {
      const levelData = await prisma.kvakJournalLevelData.findFirst({
        where: {
          telegramUserId: userId,
          levelId,
        },
      });

      await prisma.kvakJournalLevelData.upsert({
        where: {
          userId_levelId: {
            userId,
            levelId,
          },
        },
        create: {
          userId,
          levelId,
          isSolved: true,
        },
        update: {
          isSolved: true,
        },
      });

      return !levelData?.isSolved;
    });

    return {
      code: isNew ? 'new' : 'existing',
      isValid: true,
    };
  });

export const requestSolution = publicProcedure
  .input(
    z.object({
      levelId: z.string(),
    }),
  )
  .query(async ({ input }) => {
    if (process.env.NODE_ENV === 'production') {
      throw new TRPCError({
        code: 'FORBIDDEN',
      });
    }

    const solver = new Solver(await parseMap(input.levelId, true));

    return solver.getSimpleSolution();
  });
