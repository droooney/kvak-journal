import { TRPCError } from '@trpc/server';
import prisma from 'db/prisma';
import jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';
import { SolveResult } from 'server/appRouter/types';
import { publicProcedure } from 'server/trpc';
import { findKvakJournalUserData, isSetAvailable } from 'server/utils/game';
import { parseMap } from 'utilities/game/gridFiles';
import { parseSetId } from 'utilities/game/level';
import { SimpleSolution, Solver } from 'utilities/game/solver/Solver';
import { isDefined } from 'utilities/is';
import { withRetries } from 'utilities/promise';
import { z } from 'zod';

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
  availableSetsCount: number;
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

    ctx.session.userId = await withRetries({
      retriesCount: 5,
      timeout: 500,
      task: () =>
        new Promise((resolve, reject) => {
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

    if (userData.availableSetsCount === 0) {
      return false;
    }

    await prisma.kvakJournalSetData.upsert({
      where: {
        telegramUserId_setId: {
          telegramUserId: userId,
          setId,
        },
      },
      create: {
        telegramUserId: userId,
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
          telegramUserId_levelId: {
            telegramUserId: userId,
            levelId,
          },
        },
        create: {
          telegramUserId: userId,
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
