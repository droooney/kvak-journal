import { LEVELS_IN_SET, SETS_IN_ZONES } from 'constants/game';

import { isDefined } from 'utilities/is';

export type ParsedSetId = {
  zone: number;
  set: number;
};

export function parseSetId(setId: string): ParsedSetId | null {
  const [zone = '', set = ''] = setId.split('x');

  const zoneNumber = Number(zone);
  const setNumber = Number(set);

  if (!Number.isInteger(zoneNumber) || !Number.isInteger(setNumber)) {
    return null;
  }

  const setsInZone = SETS_IN_ZONES[zoneNumber];

  if (!isDefined(setsInZone) || setNumber > setsInZone || setNumber < 1) {
    return null;
  }

  return {
    zone: zoneNumber,
    set: setNumber,
  };
}

export type ParsedLevelId = {
  zone: number;
  set: number;
  level: number;
};

export function parseLevelId(levelId: string): ParsedLevelId | null {
  const [zone = '', set = '', level = ''] = levelId.split('x');

  const parsedSetId = parseSetId(`${zone}x${set}`);

  if (!parsedSetId) {
    return null;
  }

  const levelNumber = Number(level);

  if (!Number.isInteger(levelNumber) || levelNumber > LEVELS_IN_SET || levelNumber < 1) {
    return null;
  }

  return {
    ...parsedSetId,
    level: levelNumber,
  };
}

export function getSetIdFromLevelId(levelId: string): string | null {
  const parsedLevelId = parseLevelId(levelId);

  return parsedLevelId && `${parsedLevelId.zone}x${parsedLevelId.set}`;
}
