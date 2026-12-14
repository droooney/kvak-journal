import { Xml } from 'types/xml';
import { z } from 'zod';

export const ObjectType = z.enum(['Frog', 'Fish', 'Bird', 'Lion', 'Snake', 'Penguin', 'Zebra', 'Crocodile', 'Sheet']);

export type ObjectType = z.output<typeof ObjectType>;

export const BiomeType = z.enum([
  'Water',
  'Savanna',
  'Desert',
  'Grass',
  'Swamp',
  'Mountain',
  'Snow',
  'Forest',
  'Empty',
  'Helper1',
  'Helper2',
  'Helper3',
]);

export type BiomeType = z.output<typeof BiomeType>;

export type GridCell = {
  coordinate: CellCoordinate;
  x: number;
  y: number;
  object: ObjectType | null;
  biome: BiomeType | null;
  areaId: string | null;
};

export const CellCoordinate = z.templateLiteral([z.number(), 'x', z.number()]);

export type CellCoordinate = z.output<typeof CellCoordinate>;

export type GridMap = Map<CellCoordinate, GridCell>;

export type GridBiomesPool = Set<BiomeType>;

export type GridTileset = {
  firstGid: number;
  name: string;
  tiles: Map<number, BiomeType | ObjectType>;
};

export type Grid = {
  parsedXml: Xml;
  tilesets: GridTileset[];
  map: GridMap;
  biomesPool: GridBiomesPool;
  difficulty: number;
  zone: number;
  set: number;
  level: number;
};
