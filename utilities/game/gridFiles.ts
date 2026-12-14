import path from 'node:path';
import { fileURLToPath } from 'url';

import Builder from 'fast-xml-builder';
import { XMLParser } from 'fast-xml-parser';
import fs from 'fs-extra';
import cloneDeep from 'lodash/cloneDeep';
import times from 'lodash/times';
import { BiomeType, Grid, GridBiomesPool, GridCell, GridMap, GridTileset, ObjectType } from 'types/animalGame';
import { Xml, XmlElement } from 'types/xml';
import { isIn } from 'utilities/array';
import { getCellCoordinate } from 'utilities/game/grid';
import { traverseXml } from 'utilities/game/xml';
import { isDefined } from 'utilities/is';
import { ZodType } from 'zod';

function getCurrentDirectory(): string {
  return import.meta.dirname ?? fileURLToPath(path.dirname(import.meta.url));
}

export function getMapsDirectory(): string {
  return path.resolve(getCurrentDirectory(), '../../tiled/Maps/');
}

export function getMapFilePath(name: string): string {
  return path.resolve(getMapsDirectory(), `${name}/Level.tmx`);
}

export function getMapSolutionFilePath(name: string): string {
  return path.resolve(getMapsDirectory(), `${name}/Solution.tmx`);
}

export async function parseMap(name: string, isSolution = false): Promise<Grid> {
  const file = await fs.readFile(isSolution ? getMapSolutionFilePath(name) : getMapFilePath(name), 'utf8');

  const parser = new XMLParser({
    ignoreAttributes: false,
    preserveOrder: true,
  });

  const parsedXml = Xml.parse(parser.parse(file));
  const mapTilesets: XmlElement[] = [];
  const layers: XmlElement[] = [];
  const properties: XmlElement[] = [];

  traverseXml(parsedXml, (element, type) => {
    if (type === 'tileset') {
      mapTilesets.push(element);
    } else if (type === 'layer') {
      layers.push(element);
    } else if (type === 'property') {
      properties.push(element);
    }
  });

  const gridTilesets: GridTileset[] = (
    await Promise.all(
      mapTilesets.map(async ({ ':@': { '@_firstgid': firstGid = '', '@_source': sourceString = '' } = {} }) => {
        const source = path.basename(sourceString, '.tsx');
        const tilesetObjectType = source === 'Biomes' ? BiomeType : source === 'Animals' ? ObjectType : null;

        if (!tilesetObjectType) {
          return;
        }

        return {
          ...(await parseTileset(source, tilesetObjectType)),
          firstGid: Number(firstGid),
        };
      }),
    )
  ).filter(isDefined);

  const map: GridMap = new Map();
  const biomesPool: GridBiomesPool = new Set();

  layers.forEach((layer) => {
    const name = layer[':@']?.['@_name'] ?? '';
    const chunks: XmlElement[] = [];

    traverseXml([layer], (element, type) => {
      if (type === 'chunk') {
        chunks.push(element);
      }
    });

    chunks.forEach(({ ':@': { '@_x': xString, '@_y': yString } = {}, chunk }) => {
      const x = Number(xString);
      const y = Number(yString);
      const firstChild = (chunk ?? []).at(0);

      if (isDefined(firstChild?.['#text'])) {
        firstChild['#text'] = `\n${firstChild['#text']}\n`;
      }

      (firstChild?.['#text'] ?? '')
        .split('\n')
        .filter(Boolean)
        .forEach((row, offsetY) => {
          row
            .split(',')
            .filter(Boolean)
            .forEach((tileIdString, offsetX) => {
              const tileId = Number(tileIdString);
              let maxTilesetFirstGid = -Infinity;
              let maxTilesetIdTileset: GridTileset | undefined;

              gridTilesets.forEach((tileset) => {
                if (tileId >= tileset.firstGid && tileset.firstGid > maxTilesetFirstGid) {
                  maxTilesetFirstGid = tileset.firstGid;
                  maxTilesetIdTileset = tileset;
                }
              });

              if (!maxTilesetIdTileset) {
                return;
              }

              const tilesetTileId = tileId - maxTilesetFirstGid;
              const tile = maxTilesetIdTileset.tiles.get(tilesetTileId);

              if (!tile) {
                return;
              }

              if (name === 'Biomes') {
                if (isIn(tile, BiomeType.options)) {
                  biomesPool.add(tile);
                }
              } else {
                const cellX = x + offsetX;
                const cellY = y + offsetY;
                const cellCoordinate = getCellCoordinate({
                  x: cellX,
                  y: cellY,
                });
                const cell =
                  map.get(cellCoordinate) ??
                  ({
                    coordinate: cellCoordinate,
                    x: cellX,
                    y: cellY,
                    object: null,
                    biome: null,
                    areaId: null,
                  } satisfies GridCell);

                if (isIn(tile, ObjectType.options)) {
                  cell.object = tile;
                } else if (isIn(tile, BiomeType.options)) {
                  cell.biome = tile;

                  if (isIn(tile, [BiomeType.enum.Helper1, BiomeType.enum.Helper2, BiomeType.enum.Helper3])) {
                    cell.areaId = tile;
                  }
                }

                map.set(cellCoordinate, cell);
              }
            });
        });
    });
  });

  const difficulty = Number(
    properties.find((element) => element[':@']?.['@_name'] === 'difficulty')?.[':@']?.['@_value'] ?? 0,
  );
  const zone = Number(properties.find((element) => element[':@']?.['@_name'] === 'zone')?.[':@']?.['@_value'] ?? 0);
  const set = Number(properties.find((element) => element[':@']?.['@_name'] === 'set')?.[':@']?.['@_value'] ?? 0);
  const level = Number(properties.find((element) => element[':@']?.['@_name'] === 'level')?.[':@']?.['@_value'] ?? 0);

  const expectedName = `${zone}x${set}x${level}`;

  if (name !== expectedName) {
    throw new Error(`Invalid map name: ${name}, should be ${expectedName}`);
  }

  return {
    parsedXml,
    tilesets: gridTilesets,
    map,
    biomesPool,
    difficulty,
    zone,
    set,
    level,
  };
}

export type Tileset<T> = {
  name: string;
  tiles: Map<number, T>;
};

export async function parseTileset<T>(name: string, objectType: ZodType<T>): Promise<Tileset<T>> {
  const file = await fs.readFile(path.resolve(getCurrentDirectory(), `../../tiled/Tilesets/${name}.tsx`), 'utf8');
  const parser = new XMLParser({
    ignoreAttributes: false,
    preserveOrder: true,
  });
  const parsed = Xml.parse(parser.parse(file));
  const tileElements: XmlElement[] = [];

  traverseXml(parsed, (element, type) => {
    if (type === 'tile') {
      tileElements.push(element);
    }
  });

  const tiles: Tileset<T>['tiles'] = new Map();

  tileElements.forEach(({ ':@': { '@_id': id = '', '@_type': type } = {} }) => {
    const parsedType = objectType.safeParse(type);

    if (parsedType.success) {
      tiles.set(Number(id), parsedType.data);
    }
  });

  return {
    name,
    tiles,
  };
}

export async function saveSolution(name: string, solution: Grid, solutionIndex: number): Promise<void> {
  const solutionsDir = path.resolve(getMapsDirectory(), `${name}/solutions`);
  const parsedXml = cloneDeep(solution.parsedXml);
  const biomesTileset = solution.tilesets.find((tileset) => tileset.name === 'Biomes');
  const emptyBiomeEntry = biomesTileset?.tiles.entries().find(([, name]) => name === BiomeType.enum.Empty);
  const emptyBiomeId = biomesTileset && emptyBiomeEntry ? biomesTileset.firstGid + emptyBiomeEntry[0] : 0;

  traverseXml(parsedXml, (element, type) => {
    if (type === 'tileset') {
      const attributes = element[':@'];

      if (attributes) {
        attributes['@_source'] = `../${attributes['@_source']}`;
      }
    }

    if (type !== 'layer') {
      return;
    }

    const name = element[':@']?.['@_name'] ?? '';

    if (name !== 'Background') {
      return;
    }

    traverseXml([element], (element, type) => {
      if (type !== 'chunk') {
        return;
      }

      const chunkOffsetX = Number(element[':@']?.['@_x']);
      const chunkOffsetY = Number(element[':@']?.['@_y']);
      const chunkWidth = Number(element[':@']?.['@_width']);
      const chunkHeight = Number(element[':@']?.['@_height']);

      element.chunk = [
        {
          '#text': `\n${times(
            chunkHeight,
            (y) =>
              times(chunkWidth, (x) => {
                const cell = solution.map.get(
                  getCellCoordinate({
                    x: x + chunkOffsetX,
                    y: y + chunkOffsetY,
                  }),
                );

                if (!cell) {
                  return 0;
                }

                const biomeEntry = biomesTileset?.tiles.entries().find(([, name]) => name === cell.biome);

                return biomesTileset && biomeEntry ? biomesTileset.firstGid + biomeEntry[0] : emptyBiomeId;
              }).join(',') + (y < chunkHeight - 1 ? ',' : ''),
          ).join('\n')}\n`,
        } as XmlElement,
      ];
    });
  });

  const xml = new Builder({
    ignoreAttributes: false,
    preserveOrder: true,
    format: true,
    indentBy: ' ',
    suppressEmptyNode: true,
  }).build(parsedXml);

  await fs.writeFile(path.resolve(solutionsDir, `${solutionIndex}.tmx`), xml);
}

export async function saveSolutions(name: string, solutions: Grid[]) {
  const solutionsDir = path.resolve(getMapsDirectory(), `${name}/solutions`);

  await fs.remove(solutionsDir);
  await fs.ensureDir(solutionsDir);

  await Promise.all(
    solutions.map(async (solution, index) => {
      await saveSolution(name, solution, index);
    }),
  );
}

export type ExampleGrids = {
  level: Grid;
  solution: Grid;
};

export async function getExampleGrids(): Promise<ExampleGrids> {
  const [level, solution] = await Promise.all([parseMap('0x1x1'), parseMap('0x1x1', true)]);

  return {
    level,
    solution,
  };
}
