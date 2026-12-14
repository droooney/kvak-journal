import { BiomeType } from 'shared/types/game';
import { z } from 'zod';

export const LevelCell = z.object({
  x: z.number(),
  y: z.number(),
});

export type LevelCell = z.output<typeof LevelCell>;

export const LevelBiomeCellFill = z.object({
  type: z.literal('biome'),
  biome: BiomeType,
});

export type LevelBiomeCellFill = z.output<typeof LevelBiomeCellFill>;

export const LevelColorCellFill = z.object({
  type: z.literal('color'),
  color: z.string(),
});

export type LevelColorCellFill = z.output<typeof LevelColorCellFill>;

export const LevelCellFill = z.union([LevelBiomeCellFill, LevelColorCellFill]);

export type LevelCellFill = z.output<typeof LevelCellFill>;

export const LevelArea = z.object({
  fill: z.optional(LevelCellFill),
  cells: z.array(LevelCell),
  biomesPool: z.optional(z.array(BiomeType)),
});

export type LevelArea = z.output<typeof LevelArea>;

export const LevelBorderType = z.enum(['horizontal', 'vertical']);

export type LevelBorderType = z.output<typeof LevelBorderType>;

export const LevelBorder = z.object({
  type: LevelBorderType,
  x: z.number(),
  y: z.number(),
});

export type LevelBorder = z.output<typeof LevelBorder>;

export const LevelState = z.object({
  areas: z.array(LevelArea),
  borders: z.array(LevelBorder),
});

export type LevelState = z.output<typeof LevelState>;

export const LevelCellBorderVariant = z.enum(['dashed', 'hover', 'solid']);

export type LevelCellBorderVariant = z.output<typeof LevelCellBorderVariant>;
