export const LEVELS_IN_SET = 3;
export const ALL_ZONES_COUNT = 6;
export const SETS_IN_ZONES: Partial<Record<number, number>> = {
  1: 1,
  2: 2,
  3: 3,
  4: 5,
  5: 8,
  6: 12,
};

export const PASS_ZONE_LEVEL_COUNT_MAP: Partial<Record<number, number>> = {
  1: 1,
  2: 1,
  3: 2,
  4: 3,
  5: 5,
};

export const NEIGHBOR_OFFSETS = [
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: -1 },
];
