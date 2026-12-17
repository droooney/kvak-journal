import { TRPCError } from '@trpc/server';
import { z } from 'zod';

import prisma from '../../prisma/prisma';
import { parseMap } from '../../utils/game/gridFiles';
import { parseSetId } from '../../utils/game/level';
import { SimpleSolution, Solver } from '../../utils/game/solver/Solver';
import { isDefined } from '../../utils/is';
import { publicProcedure } from '../trpc';
import { AuthTokenParser } from '../utils/AuthTokenParser';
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

const telegramAuthTokenParser = new AuthTokenParser({
  jwksUri: 'https://oauth.telegram.org/.well-known/jwks.json',
  issuer: 'https://oauth.telegram.org',
  audience: process.env.KVAK_TELEGRAM_CLIENT_ID ?? '',
  tokenDataSchema: z.object({
    id: z.string(),
  }),
});

const googleAuthTokenParser = new AuthTokenParser({
  jwksUri: 'https://www.googleapis.com/oauth2/v3/certs',
  issuer: 'https://accounts.google.com',
  audience: process.env.KVAK_GOOGLE_CLIENT_ID ?? '',
  tokenDataSchema: z.object({
    sub: z.string(),
  }),
});

export const getUserInfo = publicProcedure.query(async ({ ctx }): Promise<AppKvakJournalUserData | null> => {
  const { userId } = ctx.session;

  if (!isDefined(userId)) {
    return null;
  }

  return await findKvakJournalUserData(userId);
});

export const telegramLogin = publicProcedure
  .input(
    z.object({
      idToken: z.string(),
    }),
  )
  .mutation(async ({ ctx, input }) => {
    const { idToken } = input;

    const { id: telegramUserId } = await telegramAuthTokenParser.parse(idToken);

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

export const googleLogin = publicProcedure
  .input(
    z.object({
      credential: z.string(),
    }),
  )
  .mutation(async ({ ctx, input }) => {
    const { credential } = input;

    const { sub: googleUserId } = await googleAuthTokenParser.parse(credential);

    const user = await prisma.kvakJournalUser.upsert({
      where: {
        authType: 'google',
        googleUserId,
      },
      create: {
        authType: 'google',
        googleUserId,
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
          userId,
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
