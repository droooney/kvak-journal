import times from 'lodash/times';

import { ALL_ZONES_COUNT, LEVELS_IN_SET, PASS_ZONE_LEVEL_COUNT_MAP, SETS_IN_ZONES } from '../../constants/game';
import prisma from '../../prisma/prisma';
import { parseMap } from '../../utils/game/gridFiles';
import { getSetIdFromLevelId, parseSetId } from '../../utils/game/level';
import { isDefined } from '../../utils/is';
import { AppKvakJournalUserData, LevelInfo, SetInfo } from '../appRouter/endpoints';

export function getAvailableZones(solvedLevelIds: Iterable<string>): number[] {
  const availableZones: number[] = [];
  const parsedSetIds = Array.from(solvedLevelIds).map(parseSetId).filter(isDefined);

  for (let zone = 1; zone <= ALL_ZONES_COUNT; zone++) {
    availableZones.push(zone);

    const solvedZoneSetsCount = parsedSetIds.filter((setId) => setId.zone === zone).length;
    const passZoneSetsCount = PASS_ZONE_LEVEL_COUNT_MAP[zone] ?? 0;

    if (solvedZoneSetsCount < passZoneSetsCount) {
      break;
    }
  }

  return availableZones;
}

export async function isSetAvailable(setId: string): Promise<boolean> {
  try {
    await Promise.all(
      times(LEVELS_IN_SET, async (levelIndex) => {
        const levelId = `${setId}x${levelIndex + 1}`;

        await parseMap(levelId);
      }),
    );

    return true;
  } catch {
    return false;
  }
}

export async function findKvakJournalUserData(userId: number): Promise<AppKvakJournalUserData> {
  const [setsData, levelsData] = await Promise.all([
    prisma.kvakJournalSetData.findMany({
      where: {
        telegramUserId: userId,
      },
    }),
    prisma.kvakJournalLevelData.findMany({
      where: {
        telegramUserId: userId,
      },
    }),
  ]);

  const attemptedLevelsSetIds = new Set<string>();

  levelsData.forEach((level) => {
    const setId = getSetIdFromLevelId(level.levelId);

    if (isDefined(setId)) {
      attemptedLevelsSetIds.add(setId);
    }
  });

  const availableSetIds = Array.from(attemptedLevelsSetIds.union(new Set(setsData.map(({ setId }) => setId))));

  const setsInfo: SetInfo[] = await Promise.all(
    availableSetIds.map(async (setId) => {
      const parsedSetId = parseSetId(setId);
      const setData = setsData.find((setData) => setData.setId === setId);
      const levelsInfo: LevelInfo[] = times(LEVELS_IN_SET, (index) => {
        const levelId = `${setId}x${index + 1}`;
        const levelInfo = levelsData.find((levelInfo) => levelInfo.levelId === levelId);

        return {
          id: levelId,
          isSolved: levelInfo?.isSolved ?? false,
        };
      });

      return {
        id: setId,
        zone: parsedSetId?.zone ?? 0,
        isAvailable: await isSetAvailable(setId),
        isAttempted: setData?.isAttempted ?? attemptedLevelsSetIds.has(setId),
        isSolved: levelsInfo.at(-1)?.isSolved ?? false,
        levels: levelsInfo,
      } satisfies SetInfo;
    }),
  );

  const availableZones = getAvailableZones(setsInfo.filter(({ isSolved }) => isSolved).map(({ id }) => id));

  await Promise.all(
    availableZones
      .flatMap((zone) =>
        times(SETS_IN_ZONES[zone] ?? 0, (setIndex) => ({
          zone,
          setId: `${zone}x${setIndex + 1}`,
        })),
      )
      .map(async ({ zone, setId }) => {
        if (setsInfo.some(({ id }) => id === setId)) {
          return;
        }

        setsInfo.push({
          id: setId,
          zone,
          isAvailable: await isSetAvailable(setId),
          isAttempted: false,
          isSolved: false,
          levels: [],
        });
      }),
  );

  return {
    id: userId,
    hasAccessToSolutionRequest: process.env.NODE_ENV !== 'production',
    availableZones,
    setsInfo,
  };
}
