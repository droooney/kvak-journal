import { NEIGHBOR_OFFSETS } from 'constants/game';

import colors from 'colors/safe';
import { BiomeType, CellCoordinate, Grid, GridCell, GridMap, ObjectType } from 'types/animalGame';
import { getCellCoordinate, getLegalBiomeType } from 'utilities/game/grid';
import {
  FinishAreaAction,
  FinishObjectAction,
  MergeAreasAction,
  RemoveBiomeFromAreaAction,
  SetAreaBiomeAction,
  SolverAction,
  SplitAreasAction,
} from 'utilities/game/solver/actions';
import { Threading } from 'utilities/game/solver/Threading';
import { isDefined } from 'utilities/is';
import { z } from 'zod';

export type SolverAreaBiomesPool = Set<BiomeType>;

type SolverGridCell = Omit<GridCell, 'biome' | 'areaId'> & {
  area: SolverArea;
  isOnEdge: boolean;
  neighbors: SolverGridCell[];
};

type SolverGridMap = Map<CellCoordinate, SolverGridCell>;

export type SolverArea = {
  type: BiomeType | null;
  cells: Set<SolverGridCell>;
  biomesPool: SolverAreaBiomesPool;
  objects: ObjectType[];
  isInterconnected: boolean;
  isFinished: boolean;
  edgeCellsCount: number;
  neighborAreas: Set<SolverArea>;
  mergeableNeighborAreas: Set<SolverArea>;
  mergeableAreas: Set<SolverArea>;
};

export type SolverUnfinishedObject = {
  object: ObjectType;
  cell: SolverGridCell;
};

export type Assumption = {
  name: string;
  actions: SolverAction[] | null;
  oppositeActions: SolverAction[];
  executedBefore?: boolean;
};

export type SolveContext = {
  depth: number;
  solutions: Grid[];
  options: SolveOptions;
  threading: Threading;
};

type Bounds = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

type InterconnectionVariant = {
  biome: BiomeType;
  requiredAreas: Set<SolverArea>;
};

const FORBIDDEN_MOUNTAIN_CLUSTER_OFFSETS = [
  [
    { x: 0, y: 1 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
  ],
  [
    { x: 0, y: 1 },
    { x: 1, y: 0 },
    { x: -1, y: 0 },
  ],
  [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: -1, y: 0 },
  ],
  [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
  ],
  [
    { x: 0, y: -1 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
  ],
];

const WATER_EDGE_CELLS_COUNT = 1;
const SAVANNA_CELLS_COUNT = 4;
const DESERT_OBJECTS_COUNT = 2;
const ZEBRA_NEIGHBOR_CELLS_COUNT = 3;
const SWAMP_OBJECTS_CELLS_PROPORTION = 3;
const NON_SNAKE_BIOME_OBJECTS_COUNT = 1;
const CROCODILE_NEIGHBOR_AREA_OBJECTS_COUNT = 3;
const SNOW_NEIGHBOR_AREAS_COUNT = 1;
const FROG_FORBIDDEN_OBJECTS = [ObjectType.enum.Bird, ObjectType.enum.Snake, ObjectType.enum.Crocodile];
const OBJECTS_POSSIBLE_BIOMES: Record<ObjectType, BiomeType[]> = {
  [ObjectType.enum.Frog]: [
    BiomeType.enum.Water,
    BiomeType.enum.Savanna,
    BiomeType.enum.Grass,
    BiomeType.enum.Swamp,
    BiomeType.enum.Mountain,
    BiomeType.enum.Forest,
  ],
  [ObjectType.enum.Fish]: [BiomeType.enum.Water, BiomeType.enum.Swamp, BiomeType.enum.Snow],
  [ObjectType.enum.Bird]: [
    BiomeType.enum.Savanna,
    BiomeType.enum.Desert,
    BiomeType.enum.Grass,
    BiomeType.enum.Swamp,
    BiomeType.enum.Mountain,
    BiomeType.enum.Snow,
    BiomeType.enum.Forest,
  ],
  [ObjectType.enum.Lion]: [BiomeType.enum.Savanna, BiomeType.enum.Desert, BiomeType.enum.Grass],
  [ObjectType.enum.Snake]: [
    BiomeType.enum.Water,
    BiomeType.enum.Savanna,
    BiomeType.enum.Desert,
    BiomeType.enum.Grass,
    BiomeType.enum.Swamp,
    BiomeType.enum.Mountain,
    BiomeType.enum.Forest,
  ],
  [ObjectType.enum.Penguin]: [BiomeType.enum.Snow],
  [ObjectType.enum.Zebra]: [BiomeType.enum.Savanna, BiomeType.enum.Desert, BiomeType.enum.Grass],
  [ObjectType.enum.Crocodile]: [
    BiomeType.enum.Water,
    BiomeType.enum.Grass,
    BiomeType.enum.Swamp,
    BiomeType.enum.Forest,
  ],
  [ObjectType.enum.Sheet]: BiomeType.options,
};
const NON_CROCODILE_NEIGHBOR_BIOMES: BiomeType[] = [BiomeType.enum.Desert, BiomeType.enum.Forest];
const NON_CROCODILE_NEIGHBOR_OBJECTS: ObjectType[] = [ObjectType.enum.Snake];

// OBJECTS_POSSIBLE_BIOMES[ObjectType.enum.Sheet] = OBJECTS_POSSIBLE_BIOMES[ObjectType.enum.Frog];

const SOLUTIONS_LIMIT = 50;

export type GridAreaError = {
  type: 'AreaError';
  area: SolverArea;
};

export type GridBiomeError = {
  type: 'BiomeError';
  biomeType: BiomeType;
  area: SolverArea;
};

export type GridObjectError = {
  type: 'ObjectError';
  cell: SolverGridCell;
};

export type GridError = GridAreaError | GridBiomeError | GridObjectError;

export type SolveOptions = {
  abortSignal?: AbortSignal;
  threading?: Threading;
};

export type SolverCopy = {
  grid: Grid;
  map: SolverGridMap;
  areas: Set<SolverArea>;
  allUnfinishedObjects: Set<SolverUnfinishedObject>;
  frogCell: SolverGridCell;
};

export const SimpleSolution = z.object({
  cells: z.array(
    z.object({
      x: z.number(),
      y: z.number(),
      biome: BiomeType,
    }),
  ),
});

export type SimpleSolution = z.output<typeof SimpleSolution>;

export class Solver {
  static fromCopy(copy: SolverCopy): Solver {
    const solver = new Solver(copy.grid);

    solver.map = copy.map;
    solver.areas = copy.areas;
    solver.allUnfinishedObjects = copy.allUnfinishedObjects;
    solver.frogCell = copy.frogCell;

    return solver;
  }

  readonly grid: Grid;

  map: SolverGridMap;
  areas: Set<SolverArea>;
  allUnfinishedObjects: Set<SolverUnfinishedObject>;
  frogCell: SolverGridCell;

  constructor(grid: Grid) {
    const { map, biomesPool } = grid;
    const solverMap: SolverGridMap = new Map();
    const allUnfinishedObjects = new Set<SolverUnfinishedObject>();
    const areas = new Set<SolverArea>();
    let frogCell: SolverGridCell | null = null;

    for (const cellCoordinate of Array.from(map.keys()).sort()) {
      const cell = map.get(cellCoordinate);

      if (!cell) {
        continue;
      }

      const biomeType = getLegalBiomeType(cell.biome);
      const area: SolverArea = {
        type: biomeType,
        cells: new Set(),
        biomesPool: new Set(cell.biome && biomeType ? [biomeType] : biomesPool),
        objects: [],
        isInterconnected: true,
        isFinished: false,
        edgeCellsCount: 0,
        neighborAreas: new Set(),
        mergeableNeighborAreas: new Set(),
        mergeableAreas: new Set(),
      };
      const solverCell: SolverGridCell = {
        ...cell,
        area,
        isOnEdge: false,
        neighbors: [],
      };

      areas.add(area);
      area.cells.add(solverCell);

      if (solverCell.object) {
        area.objects.push(solverCell.object);
        allUnfinishedObjects.add({
          object: solverCell.object,
          cell: solverCell,
        });

        if (solverCell.object === ObjectType.enum.Frog) {
          if (frogCell) {
            throw new Error('Multiple frogs');
          }

          frogCell = solverCell;
        }
      }

      solverMap.set(cell.coordinate, solverCell);
    }

    if (!frogCell) {
      throw new Error('No frogs found');
    }

    for (const cell of solverMap.values()) {
      cell.neighbors = NEIGHBOR_OFFSETS.map(({ x, y }) =>
        solverMap.get(
          getCellCoordinate({
            x: cell.x + x,
            y: cell.y + y,
          }),
        ),
      ).filter(isDefined);
      cell.isOnEdge = cell.neighbors.length < 4;
    }

    this.grid = grid;
    this.map = solverMap;
    this.areas = areas;
    this.allUnfinishedObjects = allUnfinishedObjects;
    this.frogCell = frogCell;

    for (const area of areas) {
      area.edgeCellsCount = this.getAreaEdgeCellsCount(area);
      area.neighborAreas = new Set(this.getNeighborAreas(area));
      area.mergeableNeighborAreas = new Set(this.getNeighborAreas(area));
      area.mergeableAreas = areas.difference(new Set([area]));
    }

    for (const gridCell of map.values()) {
      const cell = solverMap.get(gridCell.coordinate);
      const { areaId } = gridCell;

      if (!areaId || !cell) {
        continue;
      }

      const areas = new Set([cell.area]);
      const addedCells = new Set([cell]);
      let cellsToIterate = new Set([cell]);

      while (cellsToIterate.size) {
        const newCellsToIterate = new Set<SolverGridCell>();

        for (const cell of cellsToIterate) {
          for (const neighborCell of cell.neighbors) {
            const gridNeighborCell = map.get(neighborCell.coordinate);

            if (!gridNeighborCell || addedCells.has(neighborCell) || gridNeighborCell.areaId !== areaId) {
              continue;
            }

            areas.add(neighborCell.area);
            addedCells.add(neighborCell);
            newCellsToIterate.add(neighborCell);
          }
        }

        cellsToIterate = newCellsToIterate;
      }

      this.executeActions(this.getMergeAreasActions(Array.from(areas)));
    }
  }

  areaHasObject(area: SolverArea, object: ObjectType): boolean {
    return area.objects.includes(object);
  }

  areaIsValidCrocodileNeighbor(area: SolverArea): boolean {
    const objects = new Set<ObjectType>();

    for (const object of area.objects) {
      if (object === ObjectType.enum.Sheet) {
        continue;
      }

      objects.add(object);

      if (objects.size >= CROCODILE_NEIGHBOR_AREA_OBJECTS_COUNT) {
        return true;
      }
    }

    return false;
  }

  areasContainForbiddenMountainsCluster(...areas: SolverArea[]): boolean {
    for (const area of areas) {
      for (const cell of area.cells) {
        if (
          FORBIDDEN_MOUNTAIN_CLUSTER_OFFSETS.some((offsets) =>
            offsets.every(({ x, y }) => {
              const offsetCell = this.map.get(
                getCellCoordinate({
                  y: cell.y + y,
                  x: cell.x + x,
                }),
              );

              return offsetCell && areas.includes(offsetCell.area);
            }),
          )
        ) {
          return true;
        }
      }
    }

    return false;
  }

  assert(...logInfo: unknown[]): void {
    try {
      for (const cell of this.map.values()) {
        const cellAreas = this.areas
          .values()
          .filter((area) => area.cells.has(cell))
          .toArray();

        if (cellAreas.length === 0) {
          throw new Error(`${this.stringifyCell(cell)}: Cell isn't in any area`);
        }

        if (cellAreas.length > 1) {
          throw new Error(
            `${this.stringifyCell(cell)}: Cell is in multiple areas: ${cellAreas.map((area) => this.stringifyArea(area)).join(', ')}`,
          );
        }
      }

      for (const area of this.areas) {
        const objects = Array.from(area.objects);

        for (const cell of area.cells) {
          if (!cell.object) {
            continue;
          }

          const objectIndex = objects.indexOf(cell.object);

          if (objectIndex === -1) {
            throw new Error(`${this.stringifyArea(area)}: Area doesn't have object: ${cell.object}`);
          }

          objects.splice(objectIndex, 1);
        }

        if (objects.length !== 0) {
          throw new Error(`${this.stringifyArea(area)}: Area has missing objects: ${objects.join(', ')}`);
        }

        for (const neighborArea of area.neighborAreas) {
          if (!this.areas.has(neighborArea)) {
            throw new Error(
              `${this.stringifyArea(area)}: Neighbor outside of grid: ${this.stringifyArea(neighborArea)}`,
            );
          }

          if (!neighborArea.neighborAreas.has(area)) {
            throw new Error(`${this.stringifyArea(area)}: Neighbor isn't mutual: ${this.stringifyArea(neighborArea)}`);
          }
        }

        for (const neighborArea of area.mergeableNeighborAreas) {
          if (!area.neighborAreas.has(neighborArea)) {
            throw new Error(
              `${this.stringifyArea(area)}: Wrong mergeable neighbor: ${this.stringifyArea(neighborArea)}`,
            );
          }

          if (!neighborArea.mergeableNeighborAreas.has(area)) {
            throw new Error(
              `${this.stringifyArea(area)}: Mergeable neighbor isn't mutual: ${this.stringifyArea(neighborArea)}`,
            );
          }
        }

        for (const mergeableArea of area.mergeableAreas) {
          if (!mergeableArea.mergeableAreas.has(area)) {
            throw new Error(
              `${this.stringifyArea(area)}: Mergeable area isn't mutual: ${this.stringifyArea(mergeableArea)}`,
            );
          }
        }
      }
    } catch (err) {
      console.log(...logInfo);

      throw err;
    }
  }

  canAreaBeInterconnected(area: SolverArea): boolean {
    return this.getInterconnectionVariants(area).some(Boolean);
  }

  canBeConnected(area1: SolverArea, area2: SolverArea): boolean {
    if (area1.neighborAreas.has(area2)) {
      return true;
    }

    return this.getBiomesForConnection(area1, area2).some(Boolean);
  }

  canBeGreedyConnected(area1: SolverArea, area2: SolverArea): boolean {
    if (area1.biomesPool.intersection(area2.biomesPool).size > 1) {
      return true;
    }

    return this.canBeConnected(area1, area2);
  }

  canBeMerged(areas: Iterable<SolverArea>): boolean {
    const biomesPool = new Set(this.grid.biomesPool);

    for (const area of areas) {
      for (const biome of biomesPool) {
        if (!area.biomesPool.has(biome)) {
          biomesPool.delete(biome);

          if (biomesPool.size === 0) {
            return false;
          }
        }
      }

      for (const otherArea of areas) {
        if (area !== otherArea && !area.mergeableAreas.has(otherArea)) {
          return false;
        }
      }
    }

    return true;
  }

  copy(): SolverCopy {
    return {
      grid: this.grid,
      map: this.map,
      areas: this.areas,
      allUnfinishedObjects: this.allUnfinishedObjects,
      frogCell: this.frogCell,
    };
  }

  executeActions(actions: SolverAction[]): SolverAction[] {
    // this.assert();

    const executedActions: SolverAction[] = [];

    for (let i = 0; i < actions.length; i++) {
      const action = actions[i];

      if (action.execute()) {
        // this.assert(action.stringify());
        executedActions.push(action);
      } else {
        break;
      }
    }

    if (executedActions.length === actions.length) {
      return actions;
    }

    this.revertActions(executedActions);

    return [];
  }

  executeAssumption(assumption: Assumption): SolverAction[] | null {
    if (!assumption.actions) {
      return null;
    }

    const actions = this.executeActions(assumption.actions);

    if (!assumption.executedBefore) {
      assumption.executedBefore = true;

      const additionalActions = this.filterBiomes();

      if (!additionalActions) {
        this.revertActions(assumption.actions);

        assumption.actions = null;

        return null;
      }

      actions.push(...additionalActions);
    }

    return actions;
  }

  filterBiomes(): SolverAction[] | null {
    const actions: SolverAction[] = [];

    const addActions = (actionsToAdd: SolverAction[]): SolverAction[] => {
      const executedActions = this.executeActions(actionsToAdd);

      actions.push(...executedActions);

      return executedActions;
    };

    const getRemoveBiomeFromCellActions = (cell: SolverGridCell, biome: BiomeType): SolverAction[] => {
      return this.getRemoveBiomeFromAreaActions(cell.area, biome);
    };

    const filter = (): boolean => {
      actionsLoop: while (true) {
        const startingActionsCount = actions.length;

        for (const area of this.areas) {
          if (area.biomesPool.size === 0 || (area.isFinished && !area.isInterconnected)) {
            return false;
          }

          if (area.type) {
            for (const neighborArea of area.neighborAreas) {
              if (!area.mergeableNeighborAreas.has(neighborArea)) {
                addActions(this.getRemoveBiomeFromAreaActions(neighborArea, area.type));
              }
            }
          }

          if (!area.objects.length && area.mergeableNeighborAreas.size === 1) {
            const neighbor = area.mergeableNeighborAreas.values().next().value;

            if (!neighbor) {
              return false;
            }

            const added = addActions(this.getMergeAreasActions([area, neighbor]));

            if (added.length) {
              continue actionsLoop;
            }
          }

          for (const neighborArea of area.mergeableNeighborAreas) {
            if (area.type && neighborArea.type === area.type) {
              const added = addActions(this.getMergeAreasActions([area, neighborArea]));

              if (added.length) {
                continue actionsLoop;
              }
            }
          }
        }

        for (const area of new Set(this.areas)) {
          if (!this.areas.has(area)) {
            continue;
          }

          if (!area.isInterconnected) {
            const interconnectionVariants = Array.from(this.getInterconnectionVariants(area));
            let requiredAreas = new Set(this.areas);

            for (const variant of interconnectionVariants) {
              requiredAreas = requiredAreas.intersection(variant.requiredAreas);
            }

            for (const biome of area.biomesPool) {
              if (interconnectionVariants.every((variant) => variant.biome !== biome)) {
                addActions(this.getRemoveBiomeFromAreaActions(area, biome));
              }
            }

            if (requiredAreas.size > 0) {
              const added = addActions(this.getMergeAreasActions([area, ...requiredAreas]));

              if (added.length) {
                continue actionsLoop;
              }
            }
          }

          for (const mergeableArea of new Set(area.mergeableAreas)) {
            if (area.biomesPool.isDisjointFrom(mergeableArea.biomesPool)) {
              addActions(this.getSplitAreasActions(area, mergeableArea));
            }

            // if (
            //   area.biomesPool.isDisjointFrom(mergeableArea.biomesPool) ||
            //   (area.objects.length && mergeableArea.objects.length && !this.canBeConnected(area, mergeableArea))
            // ) {
            //   addActions(this.getSplitAreasActions(area, mergeableArea));
            // }
          }

          if (area.biomesPool.size === 1) {
            const biome = area.biomesPool.values().next().value;

            if (!biome) {
              return false;
            }

            addActions(this.getSetAreaBiomeActions(area, biome));
          }

          if (area.mergeableNeighborAreas.size === 0) {
            addActions(this.getFinishAreaActions(area));
          }

          if (!area.type) {
            if (area.biomesPool.has(BiomeType.enum.Water)) {
              let isImpossible = area.edgeCellsCount > WATER_EDGE_CELLS_COUNT;

              if (!isImpossible) {
                isImpossible =
                  area.edgeCellsCount < WATER_EDGE_CELLS_COUNT &&
                  area.mergeableNeighborAreas
                    .values()
                    .every(
                      (neighborArea) => area.edgeCellsCount + neighborArea.edgeCellsCount > WATER_EDGE_CELLS_COUNT,
                    );
              }

              if (isImpossible) {
                addActions(this.getRemoveBiomeFromAreaActions(area, BiomeType.enum.Water));
              }
            }

            if (area.biomesPool.has(BiomeType.enum.Savanna)) {
              let isImpossible = area.cells.size > SAVANNA_CELLS_COUNT;

              if (!isImpossible) {
                const bounds = this.getCellsBounds(area.cells);

                if (bounds.maxY - bounds.minY + bounds.maxX - bounds.minX + 1 > SAVANNA_CELLS_COUNT) {
                  isImpossible = true;
                }
              }

              // if (!isImpossible) {
              //   isImpossible =
              //     area.cells.size < SAVANNA_CELLS_COUNT &&
              //     area.mergeableNeighborAreas
              //       .values()
              //       .every((neighborArea) => area.cells.size + neighborArea.cells.size > SAVANNA_CELLS_COUNT);
              // }

              if (isImpossible) {
                addActions(this.getRemoveBiomeFromAreaActions(area, BiomeType.enum.Savanna));
              }
            }

            if (area.biomesPool.has(BiomeType.enum.Desert)) {
              if (area.objects.length > DESERT_OBJECTS_COUNT) {
                addActions(this.getRemoveBiomeFromAreaActions(area, BiomeType.enum.Desert));
              }
            }

            if (area.biomesPool.has(BiomeType.enum.Grass)) {
              const areaBounds = this.getCellsBounds(area.cells);
              let isPossible = true;

              bounds: for (let y = areaBounds.minY; y <= areaBounds.maxY; y++) {
                for (let x = areaBounds.minX; x <= areaBounds.maxX; x++) {
                  const cell = this.map.get(getCellCoordinate({ x, y }));

                  if (!cell) {
                    isPossible = false;

                    break bounds;
                  }

                  if (cell.area === area) {
                    continue;
                  }

                  if (!area.mergeableAreas.has(cell.area) || !cell.area.biomesPool.has(BiomeType.enum.Grass)) {
                    isPossible = false;

                    break bounds;
                  }
                }
              }

              if (!isPossible) {
                addActions(this.getRemoveBiomeFromAreaActions(area, BiomeType.enum.Grass));
              }
            }

            if (area.biomesPool.has(BiomeType.enum.Forest)) {
              if (area.objects.length !== new Set(area.objects).size) {
                addActions(this.getRemoveBiomeFromAreaActions(area, BiomeType.enum.Forest));
              }
            }
          }

          if (area.type === BiomeType.enum.Water) {
            if (area.edgeCellsCount > WATER_EDGE_CELLS_COUNT) {
              return false;
            }

            for (const mergeableArea of area.mergeableAreas) {
              const cantBeWater = area.edgeCellsCount + mergeableArea.edgeCellsCount > WATER_EDGE_CELLS_COUNT;

              if (cantBeWater) {
                addActions(this.getSplitAreasActions(area, mergeableArea));
              }
            }

            if (area.edgeCellsCount < WATER_EDGE_CELLS_COUNT) {
              const mergeableEligibleAreas = new Set<SolverArea>();

              for (const mergeableArea of area.mergeableNeighborAreas) {
                if (area.edgeCellsCount + mergeableArea.edgeCellsCount <= WATER_EDGE_CELLS_COUNT) {
                  mergeableEligibleAreas.add(mergeableArea);

                  if (mergeableEligibleAreas.size > 1) {
                    break;
                  }
                }
              }

              if (mergeableEligibleAreas.size === 0) {
                return false;
              }

              if (mergeableEligibleAreas.size === 1) {
                const mergeableArea = mergeableEligibleAreas.values().next().value;

                if (!mergeableArea) {
                  return false;
                }

                addActions(this.getMergeAreasActions([area, mergeableArea]));
              }
            }

            continue;
          }

          if (area.type === BiomeType.enum.Savanna) {
            if (area.cells.size > SAVANNA_CELLS_COUNT) {
              return false;
            }

            if (area.cells.size === SAVANNA_CELLS_COUNT) {
              addActions(this.getFinishAreaActions(area));
            } else {
              for (const mergeableArea of area.mergeableAreas) {
                if (area.cells.size + mergeableArea.cells.size > SAVANNA_CELLS_COUNT) {
                  addActions(this.getSplitAreasActions(area, mergeableArea));
                }
              }

              const mergeableEligibleAreas = new Set<SolverArea>();

              for (const mergeableArea of area.mergeableNeighborAreas) {
                if (mergeableArea.cells.size + area.cells.size <= SAVANNA_CELLS_COUNT) {
                  mergeableEligibleAreas.add(mergeableArea);

                  if (mergeableEligibleAreas.size > 1) {
                    break;
                  }
                }
              }

              if (mergeableEligibleAreas.size === 0) {
                return false;
              }

              if (mergeableEligibleAreas.size === 1) {
                const mergeableArea = mergeableEligibleAreas.values().next().value;

                if (!mergeableArea) {
                  return false;
                }

                addActions(this.getMergeAreasActions([area, mergeableArea]));

                continue;
              }
            }

            continue;
          }

          if (area.type === BiomeType.enum.Desert) {
            if (area.objects.length > DESERT_OBJECTS_COUNT) {
              return false;
            }

            for (const mergeableArea of area.mergeableAreas) {
              if (mergeableArea.objects.length + area.objects.length > DESERT_OBJECTS_COUNT) {
                addActions(this.getSplitAreasActions(area, mergeableArea));
              }
            }

            if (area.objects.length < DESERT_OBJECTS_COUNT) {
              const mergeableEligibleAreas = new Set<SolverArea>();

              for (const mergeableArea of area.mergeableNeighborAreas) {
                if (area.objects.length + mergeableArea.objects.length <= DESERT_OBJECTS_COUNT) {
                  mergeableEligibleAreas.add(mergeableArea);

                  if (mergeableEligibleAreas.size > 1) {
                    break;
                  }
                }
              }

              if (mergeableEligibleAreas.size === 0) {
                return false;
              }

              if (mergeableEligibleAreas.size === 1) {
                const mergeableArea = mergeableEligibleAreas.values().next().value;

                if (!mergeableArea) {
                  return false;
                }

                addActions(this.getMergeAreasActions([area, mergeableArea]));
              }
            }

            continue;
          }

          if (area.type === BiomeType.enum.Grass) {
            const areaBounds = this.getCellsBounds(area.cells);

            for (let y = areaBounds.minY; y <= areaBounds.maxY; y++) {
              for (let x = areaBounds.minX; x <= areaBounds.maxX; x++) {
                const cell = this.map.get(getCellCoordinate({ x, y }));

                if (!cell) {
                  return false;
                }

                if (cell.area === area) {
                  continue;
                }

                if (!area.mergeableAreas.has(cell.area)) {
                  return false;
                }

                const added = addActions(this.getMergeAreasActions([area, cell.area]));

                if (added.length) {
                  continue actionsLoop;
                }
              }
            }

            for (const { x: offsetX, y: offsetY } of NEIGHBOR_OFFSETS) {
              const newCells: SolverGridCell[] = [];
              let canAddAllCells = true;

              for (
                let x = offsetX > 0 ? areaBounds.maxX + offsetX : areaBounds.minX + offsetX,
                  y = offsetY > 0 ? areaBounds.maxY + offsetY : areaBounds.minY + offsetY;
                (offsetX !== 0 || x <= areaBounds.maxX) && (offsetY !== 0 || y <= areaBounds.maxY);
                x += offsetX ? 0 : 1, y += offsetY ? 0 : 1
              ) {
                const cell = this.map.get(getCellCoordinate({ x, y }));

                if (cell) {
                  newCells.push(cell);

                  if (!cell.area.biomesPool.has(BiomeType.enum.Grass)) {
                    canAddAllCells = false;
                  }
                } else {
                  canAddAllCells = false;
                }
              }

              if (canAddAllCells) {
                const bounds: Bounds[] = [areaBounds];

                for (const cell of newCells) {
                  bounds.push(this.getCellsBounds(cell.area.cells));
                }

                const mergedBounds = this.mergeBounds(bounds);

                top: for (let y = mergedBounds.minY; y <= mergedBounds.maxY; y++) {
                  for (let x = mergedBounds.minX; x <= mergedBounds.maxX; x++) {
                    const cell = this.map.get(getCellCoordinate({ x, y }));

                    if (!cell) {
                      canAddAllCells = false;

                      break top;
                    }

                    if (!cell.area.biomesPool.has(BiomeType.enum.Grass)) {
                      canAddAllCells = false;

                      break top;
                    }
                  }
                }
              }

              if (!canAddAllCells) {
                for (const cell of newCells) {
                  addActions(getRemoveBiomeFromCellActions(cell, BiomeType.enum.Grass));
                }
              }
            }

            continue;
          }

          if (area.type === BiomeType.enum.Forest) {
            if (new Set(area.objects).size !== area.objects.length) {
              return false;
            }

            for (const mergeableArea of area.mergeableAreas) {
              if (mergeableArea.objects.some((object) => area.objects.includes(object))) {
                addActions(this.getSplitAreasActions(area, mergeableArea));
              }
            }

            continue;
          }

          if (area.type === BiomeType.enum.Swamp) {
            if (area.isFinished && area.objects.length * SWAMP_OBJECTS_CELLS_PROPORTION !== area.cells.size) {
              return false;
            }

            continue;
          }

          if (area.type === BiomeType.enum.Mountain) {
            for (const mergeableArea of area.mergeableAreas) {
              if (this.areasContainForbiddenMountainsCluster(area, mergeableArea)) {
                addActions(this.getSplitAreasActions(area, mergeableArea));
              }
            }

            continue;
          }

          if (area.type === BiomeType.enum.Snow) {
            const nonMergeableNeighborAreas = new Set<SolverArea>();
            const neighborAreasToMerge: SolverArea[] = [];

            for (const neighborArea of area.neighborAreas) {
              if (!area.mergeableNeighborAreas.has(neighborArea)) {
                nonMergeableNeighborAreas.add(neighborArea);
              }
            }

            for (const mergeableNeighborArea of area.mergeableNeighborAreas) {
              if (
                nonMergeableNeighborAreas
                  .values()
                  .some((neighborArea) => !neighborArea.mergeableAreas.has(mergeableNeighborArea))
              ) {
                neighborAreasToMerge.push(mergeableNeighborArea);
              }
            }

            if (nonMergeableNeighborAreas.size === 1) {
              const nonMergeableNeighborArea = nonMergeableNeighborAreas.values().next().value;

              if (!nonMergeableNeighborArea) {
                return false;
              }

              for (const mergeableNeighborArea of area.mergeableNeighborAreas) {
                if (
                  !nonMergeableNeighborAreas.has(nonMergeableNeighborArea) &&
                  mergeableNeighborArea.neighborAreas
                    .values()
                    .some(
                      (neighborArea) =>
                        !neighborArea.mergeableAreas.has(area) &&
                        !neighborArea.mergeableAreas.has(nonMergeableNeighborArea),
                    )
                ) {
                  nonMergeableNeighborAreas.add(mergeableNeighborArea);
                }
              }
            }

            if (nonMergeableNeighborAreas.size > 1) {
              addActions(this.getMergeAreasActions(Array.from(nonMergeableNeighborAreas)));
            }

            if (neighborAreasToMerge.length > 0) {
              addActions(this.getMergeAreasActions([area, ...neighborAreasToMerge]));
            }

            continue;
          }
        }

        for (const unfinishedObject of new Set(this.allUnfinishedObjects)) {
          if (!this.allUnfinishedObjects.has(unfinishedObject)) {
            continue;
          }

          const { cell, object } = unfinishedObject;
          const finishObject = () => {
            addActions(this.getFinishObjectActions(unfinishedObject));
          };

          for (const biome of new Set(cell.area.biomesPool)) {
            if (!OBJECTS_POSSIBLE_BIOMES[object].includes(biome)) {
              addActions(getRemoveBiomeFromCellActions(cell, biome));
            }
          }

          if (object === ObjectType.enum.Sheet) {
            const sheetArea = cell.area;
            const frogArea = this.frogCell.area;

            if (sheetArea === frogArea) {
              finishObject();

              continue;
            }

            addActions(this.getMergeAreasActions([sheetArea, frogArea]));

            continue;
          }

          if (object === ObjectType.enum.Frog) {
            if (FROG_FORBIDDEN_OBJECTS.some((object) => this.areaHasObject(cell.area, object))) {
              return false;
            }

            if (cell.area.isFinished) {
              finishObject();

              continue;
            }

            for (const mergeableArea of cell.area.mergeableAreas) {
              if (FROG_FORBIDDEN_OBJECTS.some((object) => this.areaHasObject(mergeableArea, object))) {
                addActions(this.getSplitAreasActions(cell.area, mergeableArea));
              }
            }

            continue;
          }

          if (object === ObjectType.enum.Fish) {
            if (
              cell.area.neighborAreas
                .values()
                .some(
                  (neighborArea) =>
                    !cell.area.mergeableNeighborAreas.has(neighborArea) &&
                    neighborArea.biomesPool
                      .values()
                      .every((biome) => OBJECTS_POSSIBLE_BIOMES[ObjectType.enum.Fish].includes(biome)) &&
                    !neighborArea.objects.includes(ObjectType.enum.Fish) &&
                    neighborArea.mergeableAreas.values().every((area) => !area.objects.includes(ObjectType.enum.Fish)),
                )
            ) {
              return false;
            }

            if (
              cell.area.isFinished &&
              cell.area.neighborAreas
                .values()
                .every(
                  (neighborArea) =>
                    neighborArea.type &&
                    (!OBJECTS_POSSIBLE_BIOMES[ObjectType.enum.Fish].includes(neighborArea.type) ||
                      this.areaHasObject(neighborArea, ObjectType.enum.Fish)),
                )
            ) {
              finishObject();

              continue;
            }

            continue;
          }

          if (object === ObjectType.enum.Bird) {
            if (
              this.areaHasObject(cell.area, ObjectType.enum.Fish) ||
              cell.area.neighborAreas.values().some((area) => this.areaHasObject(area, ObjectType.enum.Fish))
            ) {
              finishObject();

              continue;
            }

            if (
              cell.area.isFinished &&
              cell.area.neighborAreas
                .values()
                .every(
                  (neighborArea) =>
                    OBJECTS_POSSIBLE_BIOMES[ObjectType.enum.Fish].every((biome) =>
                      neighborArea.biomesPool.has(biome),
                    ) ||
                    (neighborArea.isFinished && !neighborArea.objects.includes(ObjectType.enum.Fish)),
                )
            ) {
              return false;
            }

            continue;
          }

          if (object === ObjectType.enum.Zebra) {
            const nonAreaNeighbors: SolverGridCell[] = [];
            let inAreaCount = 0;

            for (const neighborCell of cell.neighbors) {
              if (neighborCell.area === cell.area) {
                inAreaCount++;
              } else {
                nonAreaNeighbors.push(neighborCell);
              }
            }

            if (inAreaCount >= ZEBRA_NEIGHBOR_CELLS_COUNT) {
              finishObject();

              continue;
            }

            if (
              inAreaCount +
                nonAreaNeighbors.reduce((count, { area }) => count + (cell.area.mergeableAreas.has(area) ? 1 : 0), 0) <
              ZEBRA_NEIGHBOR_CELLS_COUNT
            ) {
              return false;
            }

            const cellsCombinations: SolverGridCell[][] = [];

            for (const biome of cell.area.biomesPool) {
              const cellsPool: SolverGridCell[] = [];

              for (const neighborCell of nonAreaNeighbors) {
                if (neighborCell.area.biomesPool.has(biome)) {
                  cellsPool.push(neighborCell);
                }
              }

              cellsCombinations.push(...this.getAllSetsOfN(cellsPool, ZEBRA_NEIGHBOR_CELLS_COUNT - inAreaCount));
            }

            if (cellsCombinations.length) {
              for (const neighborCell of nonAreaNeighbors) {
                if (cellsCombinations.every((cells) => cells.includes(neighborCell))) {
                  const added = addActions(this.getMergeAreasActions([cell.area, neighborCell.area]));

                  if (added.length) {
                    continue actionsLoop;
                  }
                }
              }
            }

            continue;
          }

          if (object === ObjectType.enum.Lion) {
            const hasZebra = this.areaHasObject(cell.area, ObjectType.enum.Zebra);

            if (hasZebra) {
              finishObject();

              continue;
            }

            if (cell.area.isFinished && !hasZebra) {
              return false;
            }

            const zebraAreas = new Set<SolverArea>();

            for (const mergeableArea of cell.area.mergeableAreas) {
              if (!mergeableArea.objects.includes(ObjectType.enum.Zebra)) {
                continue;
              }

              zebraAreas.add(mergeableArea);
            }

            for (const zebraArea of zebraAreas) {
              if (this.canBeConnected(cell.area, zebraArea)) {
                continue;
              }

              addActions(this.getSplitAreasActions(cell.area, zebraArea));

              zebraAreas.delete(zebraArea);
            }

            if (zebraAreas.size === 0) {
              return false;
            }

            if (zebraAreas.size === 1) {
              const zebraArea = zebraAreas.values().next().value;

              if (!zebraArea) {
                return false;
              }

              addActions(this.getMergeAreasActions([cell.area, zebraArea]));

              continue;
            }

            continue;
          }

          if (object === ObjectType.enum.Snake) {
            const nonSnakeObjectsCount = cell.area.objects.filter((object) => object !== ObjectType.enum.Snake).length;

            if (nonSnakeObjectsCount > NON_SNAKE_BIOME_OBJECTS_COUNT) {
              return false;
            }

            if (cell.area.isFinished) {
              if (nonSnakeObjectsCount !== NON_SNAKE_BIOME_OBJECTS_COUNT) {
                return false;
              }

              finishObject();

              continue;
            }

            const nonSnakeObjectAreas = new Set<SolverArea>();

            for (const mergeableArea of cell.area.mergeableAreas) {
              const mergeableAreaNonSnakeObjectsCount = mergeableArea.objects.filter(
                (object) => object !== ObjectType.enum.Snake,
              ).length;

              if (nonSnakeObjectsCount + mergeableAreaNonSnakeObjectsCount > NON_SNAKE_BIOME_OBJECTS_COUNT) {
                addActions(this.getSplitAreasActions(cell.area, mergeableArea));
              } else if (
                nonSnakeObjectsCount < NON_SNAKE_BIOME_OBJECTS_COUNT &&
                nonSnakeObjectsCount + mergeableAreaNonSnakeObjectsCount === NON_SNAKE_BIOME_OBJECTS_COUNT
              ) {
                nonSnakeObjectAreas.add(mergeableArea);
              }

              // if (
              //   nonSnakeObjectsCount + mergeableAreaNonSnakeObjectsCount > NON_SNAKE_BIOME_OBJECTS_COUNT ||
              //   (nonSnakeObjectsCount + mergeableAreaNonSnakeObjectsCount === NON_SNAKE_BIOME_OBJECTS_COUNT &&
              //     !this.canBeGreedyConnected(cell.area, mergeableArea))
              // ) {
              //   addActions(this.getSplitAreasActions(cell.area, mergeableArea));
              // }
            }

            if (nonSnakeObjectsCount < NON_SNAKE_BIOME_OBJECTS_COUNT) {
              if (nonSnakeObjectAreas.size === 0) {
                return false;
              }

              if (nonSnakeObjectAreas.size === 1) {
                const nonSnakeObjectArea = nonSnakeObjectAreas.values().next().value;

                if (!nonSnakeObjectArea) {
                  return false;
                }

                addActions(this.getMergeAreasActions([cell.area, nonSnakeObjectArea]));

                continue;
              }
            }

            continue;
          }

          if (object === ObjectType.enum.Crocodile) {
            if (
              cell.area.neighborAreas
                .values()
                .some(
                  (neighborArea) =>
                    !cell.area.mergeableNeighborAreas.has(neighborArea) &&
                    this.areaIsValidCrocodileNeighbor(neighborArea),
                )
            ) {
              finishObject();

              continue;
            }

            // if (
            //   cell.area.isFinished &&
            //   cell.area.neighborAreas
            //     .values()
            //     .every(
            //       (neighborArea) =>
            //         neighborArea.isFinished ||
            //         neighborArea.biomesPool.values().every((biome) => NON_CROCODILE_NEIGHBOR_BIOMES.includes(biome)) ||
            //         NON_CROCODILE_NEIGHBOR_OBJECTS.some((object) => neighborArea.objects.includes(object)),
            //     )
            // ) {
            //   return false;
            // }

            const validNeighborAreas = cell.area.neighborAreas
              .values()
              .filter(
                (neighborArea) =>
                  !neighborArea.isFinished &&
                  (cell.area.mergeableNeighborAreas.has(neighborArea) ||
                    (neighborArea.biomesPool.values().some((biome) => !NON_CROCODILE_NEIGHBOR_BIOMES.includes(biome)) &&
                      NON_CROCODILE_NEIGHBOR_OBJECTS.every((object) => !neighborArea.objects.includes(object)))),
              )
              .toArray();

            if (validNeighborAreas.length === 0) {
              return false;
            }

            if (validNeighborAreas.length === 1) {
              const neighborArea = validNeighborAreas.at(0);

              if (!neighborArea) {
                return false;
              }

              if (!cell.area.mergeableNeighborAreas.has(neighborArea)) {
                for (const biome of NON_CROCODILE_NEIGHBOR_BIOMES) {
                  addActions(this.getRemoveBiomeFromAreaActions(neighborArea, biome));
                }

                for (const object of NON_CROCODILE_NEIGHBOR_OBJECTS) {
                  for (const mergeableNeighborArea of neighborArea.mergeableAreas) {
                    if (mergeableNeighborArea.objects.includes(object)) {
                      addActions(this.getSplitAreasActions(neighborArea, mergeableNeighborArea));
                    }
                  }
                }
              }

              if (
                neighborArea.biomesPool.values().every((biome) => NON_CROCODILE_NEIGHBOR_BIOMES.includes(biome)) ||
                NON_CROCODILE_NEIGHBOR_OBJECTS.some((object) => neighborArea.objects.includes(object))
              ) {
                addActions(this.getMergeAreasActions([cell.area, neighborArea]));
              }
            }

            continue;
          }

          if (object === ObjectType.enum.Penguin) {
            const penguinAreaInfo = this.getPenguinAreaInfo(cell.area);

            if (cell.area.isFinished) {
              if (penguinAreaInfo.fishCount > penguinAreaInfo.penguinsCount) {
                finishObject();

                continue;
              }

              return false;
            }

            if (penguinAreaInfo.penguinsCount >= penguinAreaInfo.fishCount) {
              const fishAreas = new Set<SolverArea>();

              for (const mergeableArea of cell.area.mergeableAreas) {
                if (!mergeableArea.objects.includes(ObjectType.enum.Fish)) {
                  continue;
                }

                fishAreas.add(mergeableArea);
              }

              for (const fishArea of fishAreas) {
                if (this.canBeConnected(cell.area, fishArea)) {
                  continue;
                }

                addActions(this.getSplitAreasActions(cell.area, fishArea));

                fishAreas.delete(fishArea);
              }

              if (fishAreas.size === 0) {
                return false;
              }

              if (fishAreas.size === 1) {
                const fishArea = fishAreas.values().next().value;

                if (!fishArea) {
                  return false;
                }

                addActions(this.getMergeAreasActions([cell.area, fishArea]));

                continue;
              }
            }

            // for (const mergeableArea of cell.area.mergeableAreas) {
            //   const fishCount = cell.area.objects.reduce(
            //     (count, object) => count + (object === ObjectType.enum.Fish ? 1 : 0),
            //     0,
            //   );
            //
            //   if (fishCount > 0 && !this.canBeGreedyConnected(cell.area, mergeableArea)) {
            //     addActions(this.getSplitAreasActions(cell.area, mergeableArea));
            //   }
            // }

            continue;
          }
        }

        if (this.grid.biomesPool.has(BiomeType.enum.Snow)) {
          const penguinAreas = new Set<SolverArea>();
          const potentialFishAreas = new Set<SolverArea>();
          let penguinsCount = 0;
          let fishCount = 0;

          for (const { cell, object } of this.allUnfinishedObjects) {
            if (object !== ObjectType.enum.Penguin) {
              continue;
            }

            penguinsCount++;
            penguinAreas.add(cell.area);
            potentialFishAreas.add(cell.area);
          }

          if (penguinsCount > 0) {
            for (const penguinArea of penguinAreas) {
              for (const mergeableArea of penguinArea.mergeableAreas) {
                if (mergeableArea.objects.includes(ObjectType.enum.Fish)) {
                  potentialFishAreas.add(mergeableArea);
                }
              }
            }

            for (const fishArea of potentialFishAreas) {
              fishCount += fishArea.objects.filter((object) => object === ObjectType.enum.Fish).length;
            }

            if (fishCount <= penguinsCount) {
              return false;
            }

            if (fishCount === penguinsCount + 1) {
              addActions(this.getMergeAreasActions(Array.from(potentialFishAreas)));
            }
          }
        }

        if (actions.length === startingActionsCount) {
          return true;
        }
      }
    };

    const result = filter();

    if (!result) {
      this.revertActions(actions);

      return null;
    }

    return actions;
  }

  finishSurroundedAreas(): void {
    for (const area of this.areas) {
      if (
        area.type &&
        area.mergeableNeighborAreas
          .values()
          .every((neighborArea) => neighborArea.type && neighborArea.type !== area.type)
      ) {
        this.executeActions(this.getFinishAreaActions(area));
      }
    }
  }

  *getAllCombinations<T>(array: T[]): Generator<T[]> {
    for (let i = 0; i < 1 << array.length; i++) {
      yield array.filter((_value, index) => i & (1 << index));
    }
  }

  *getAllSetsOfN<T>(array: T[], number: number): Generator<T[]> {
    const indexes: number[] = [];

    function* calculateCombinations(number: number, startingIndex: number): Generator<T[]> {
      if (number === 0) {
        yield indexes.map((index) => array[index]);

        return;
      }

      for (let i = startingIndex; i < array.length; i++) {
        indexes.push(i);

        yield* calculateCombinations(number - 1, i + 1);

        indexes.pop();
      }
    }

    yield* calculateCombinations(number, 0);
  }

  getAllVariantsCount(): number {
    let biomesPoolSizes = 0;
    let mergeableAreasCount = 0;
    let finishedAreasCount = 0;

    for (const area of this.areas) {
      if (area.biomesPool.size === 0) {
        return -1;
      }

      biomesPoolSizes += area.biomesPool.size - 1;
      mergeableAreasCount += area.mergeableNeighborAreas.size;

      if (area.isFinished) {
        finishedAreasCount++;
      }
    }

    return (
      biomesPoolSizes + mergeableAreasCount / 2 + this.areas.size - finishedAreasCount + this.allUnfinishedObjects.size
    );
  }

  getAllVariantsCountWithValidation(): number {
    return this.validate() ? this.getAllVariantsCount() : -1;
  }

  getAreaEdgeCellsCount(area: SolverArea): number {
    return area.cells.values().reduce((count, cell) => count + (cell.isOnEdge ? 1 : 0), 0);
  }

  *getAreaNeighborCells(area: SolverArea): Generator<SolverGridCell> {
    const foundCells = new Set<SolverGridCell>();

    for (const cell of area.cells) {
      for (const neighborCell of cell.neighbors) {
        if (neighborCell.area !== area && !foundCells.has(neighborCell)) {
          foundCells.add(neighborCell);

          yield neighborCell;
        }
      }
    }
  }

  *getBiomesForConnection(area1: SolverArea, area2: SolverArea): Generator<BiomeType> {
    biomes: for (const biome of area1.biomesPool.intersection(area2.biomesPool)) {
      if (biome === BiomeType.enum.Water) {
        if (area1.edgeCellsCount + area2.edgeCellsCount > WATER_EDGE_CELLS_COUNT) {
          continue;
        }
      } else if (biome === BiomeType.enum.Savanna) {
        if (area1.cells.size + area2.cells.size > SAVANNA_CELLS_COUNT) {
          continue;
        }
      } else if (biome === BiomeType.enum.Desert) {
        if (area1.objects.length + area2.objects.length > DESERT_OBJECTS_COUNT) {
          continue;
        }
      } else if (biome === BiomeType.enum.Grass) {
        const bounds = this.getCellsBounds(area1.cells, area2.cells);

        for (let y = bounds.minY; y <= bounds.maxY; y++) {
          for (let x = bounds.minX; x <= bounds.maxX; x++) {
            const cell = this.map.get(getCellCoordinate({ x, y }));

            if (
              !cell ||
              (cell.area !== area1 &&
                cell.area !== area2 &&
                (!area1.mergeableAreas.has(cell.area) || !area2.mergeableAreas.has(cell.area)))
            ) {
              continue biomes;
            }
          }
        }
      }

      const addedCells = new Set(area1.cells);
      let cellsToIterate = new Set(area1.cells);

      while (cellsToIterate.size) {
        const newCellsToIterate = new Set<SolverGridCell>();

        for (const cell of cellsToIterate) {
          for (const neighborCell of cell.neighbors) {
            if (neighborCell.area === area2) {
              yield biome;

              continue biomes;
            }

            if (addedCells.has(neighborCell) || !neighborCell.area.biomesPool.has(biome)) {
              continue;
            }

            addedCells.add(neighborCell);
            newCellsToIterate.add(neighborCell);
          }
        }

        cellsToIterate = newCellsToIterate;
      }
    }
  }

  getCellsBounds(...cells: Iterable<SolverGridCell>[]): Bounds {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const cellsSet of cells) {
      for (const cell of cellsSet) {
        if (cell.x < minX) {
          minX = cell.x;
        }

        if (cell.x > maxX) {
          maxX = cell.x;
        }

        if (cell.y < minY) {
          minY = cell.y;
        }

        if (cell.y > maxY) {
          maxY = cell.y;
        }
      }
    }

    return {
      minX,
      minY,
      maxX,
      maxY,
    };
  }

  getCurrentSolution(): Grid {
    const map: GridMap = new Map();
    const areas = Array.from(this.areas);

    for (const cell of this.map.values()) {
      const areaIndex = areas.indexOf(cell.area);

      map.set(cell.coordinate, {
        coordinate: cell.coordinate,
        x: cell.x,
        y: cell.y,
        biome: cell.area.type,
        object: cell.object,
        areaId: areaIndex === -1 ? null : String(areaIndex),
      });
    }

    return {
      ...this.grid,
      map,
    };
  }

  getFinishAreaActions(area: SolverArea): SolverAction[] {
    return [new FinishAreaAction(this, area)];
  }

  getFinishObjectActions(object: SolverUnfinishedObject): SolverAction[] {
    return [new FinishObjectAction(this, object)];
  }

  *getInterconnectionVariants(area: SolverArea): Generator<InterconnectionVariant> {
    const firstCell = area.cells.values().next().value;

    if (!firstCell) {
      return;
    }

    biomesPool: for (const biome of area.biomesPool) {
      const calculateInterconnectionInfo = (forbiddenAreas: Set<SolverArea>) => {
        const addedCells = new Set([firstCell]);
        const addedAreaCells = new Set([firstCell]);
        const addedOtherAreas = new Set<SolverArea>();
        let cellsToIterate = [firstCell];

        while (addedAreaCells.size < area.cells.size && cellsToIterate.length) {
          const newCellsToIterate: SolverGridCell[] = [];

          for (const cell of cellsToIterate) {
            neighbors: for (const neighborCell of cell.neighbors) {
              if (
                addedCells.has(neighborCell) ||
                forbiddenAreas.has(neighborCell.area) ||
                (neighborCell.area !== area &&
                  (!area.mergeableAreas.has(neighborCell.area) ||
                    (biome === BiomeType.enum.Water &&
                      area.edgeCellsCount + neighborCell.area.edgeCellsCount > WATER_EDGE_CELLS_COUNT) ||
                    (biome === BiomeType.enum.Savanna &&
                      area.cells.size + neighborCell.area.cells.size > SAVANNA_CELLS_COUNT) ||
                    (biome === BiomeType.enum.Desert &&
                      area.objects.length + neighborCell.area.objects.length > DESERT_OBJECTS_COUNT) ||
                    (biome === BiomeType.enum.Forest &&
                      neighborCell.area.objects.some((object) => area.objects.includes(object))))) ||
                !neighborCell.area.biomesPool.has(biome)
              ) {
                continue;
              }

              // if (neighborCell.area !== area && biome === BiomeType.enum.Grass) {
              //   const bounds = this.getCellsBounds(area.cells, neighborCell.area.cells);
              //
              //   for (let y = bounds.minY; y <= bounds.maxY; y++) {
              //     for (let x = bounds.minX; x <= bounds.maxX; x++) {
              //       const cell = this.map.get(getCellCoordinate({ x, y }));
              //
              //       if (
              //         !cell ||
              //         (cell.area !== area &&
              //           (!cell.area.mergeableAreas.has(area) || !cell.area.biomesPool.has(BiomeType.enum.Grass)))
              //       ) {
              //         continue neighbors;
              //       }
              //     }
              //   }
              // }

              addedCells.add(neighborCell);

              if (neighborCell.area === area) {
                addedAreaCells.add(neighborCell);
              } else {
                addedOtherAreas.add(neighborCell.area);
              }

              newCellsToIterate.push(neighborCell);
            }
          }

          cellsToIterate = newCellsToIterate;
        }

        return {
          addedOtherAreas,
          isPossible: addedAreaCells.size === area.cells.size,
        };
      };

      const { isPossible, addedOtherAreas } = calculateInterconnectionInfo(new Set());

      if (!isPossible) {
        continue;
      }

      const requiredAreas = new Set(
        addedOtherAreas.values().filter((area) => !calculateInterconnectionInfo(new Set([area])).isPossible),
      );
      const allObjects: ObjectType[] = [];

      allObjects.push(...area.objects);

      for (const area of requiredAreas) {
        allObjects.push(...area.objects);
      }

      if (biome === BiomeType.enum.Water) {
        let edgeCellsCount = area.edgeCellsCount;

        for (const area of requiredAreas) {
          edgeCellsCount += area.edgeCellsCount;

          if (edgeCellsCount > WATER_EDGE_CELLS_COUNT) {
            continue biomesPool;
          }
        }
      } else if (biome === BiomeType.enum.Savanna) {
        let cellsCount = area.cells.size;

        for (const area of requiredAreas) {
          cellsCount += area.cells.size;

          if (cellsCount > SAVANNA_CELLS_COUNT) {
            continue biomesPool;
          }
        }
      } else if (biome === BiomeType.enum.Desert) {
        if (allObjects.length > DESERT_OBJECTS_COUNT) {
          continue;
        }
      } else if (biome === BiomeType.enum.Grass) {
        const bounds = this.getCellsBounds(area.cells, ...requiredAreas.values().map(({ cells }) => cells));

        for (let y = bounds.minY; y <= bounds.maxY; y++) {
          for (let x = bounds.minX; x <= bounds.maxX; x++) {
            const cell = this.map.get(getCellCoordinate({ x, y }));

            if (
              !cell ||
              (cell.area !== area &&
                !requiredAreas.has(cell.area) &&
                (!cell.area.mergeableAreas.has(area) || !cell.area.biomesPool.has(BiomeType.enum.Grass)))
            ) {
              continue biomesPool;
            }
          }
        }
      }

      for (const area of requiredAreas) {
        for (const otherArea of requiredAreas) {
          if (otherArea !== area && !area.mergeableAreas.has(otherArea)) {
            continue biomesPool;
          }
        }
      }

      if (allObjects.includes(ObjectType.enum.Snake)) {
        let nonSnakeObjectsCount = 0;

        for (const object of allObjects) {
          if (object !== ObjectType.enum.Snake) {
            nonSnakeObjectsCount++;

            if (nonSnakeObjectsCount > NON_SNAKE_BIOME_OBJECTS_COUNT) {
              continue biomesPool;
            }
          }
        }
      }

      yield {
        biome,
        requiredAreas,
      };
    }
  }

  getMergeAreasActions(oldAreas: SolverArea[]): SolverAction[] {
    return [new MergeAreasAction(this, oldAreas)];
  }

  *getMutuallyExclusiveAssumptionSets(): Generator<Omit<Assumption, 'setIndex'>[]> {
    for (const area of new Set(this.areas)) {
      if (!area.type) {
        yield Array.from(area.biomesPool.values()).map((biome) => ({
          name: 'SetArea',
          actions: this.getSetAreaBiomeActions(area, biome),
          oppositeActions: this.getRemoveBiomeFromAreaActions(area, biome),
        }));

        // for (const biome of new Set(area.biomesPool)) {
        //   yield [
        //     { name: 'SetArea', actions: this.getSetAreaBiomeActions(area, biome), oppositeActions: [] },
        //     { name: 'RemoveArea', actions: this.getRemoveBiomeFromAreaActions(area, biome), oppositeActions: [] },
        //   ];
        // }
      }

      if (!area.isFinished) {
        const mergeableNeighborAreas = Array.from(area.mergeableNeighborAreas);
        const assumptionsSet: Assumption[] = [];

        for (const areasToMerge of this.getAllCombinations(mergeableNeighborAreas)) {
          if (areasToMerge.length) {
            const mergedAreas = [area, ...areasToMerge];

            if (this.canBeMerged(mergedAreas)) {
              assumptionsSet.push({
                name: 'MergeOrFinishArea',
                actions: [
                  ...mergeableNeighborAreas.flatMap((otherArea) =>
                    areasToMerge.includes(otherArea) ? [] : this.getSplitAreasActions(area, otherArea),
                  ),
                  ...this.getMergeAreasActions(mergedAreas),
                ],
                oppositeActions: [],
              });
            }
          } else if (area.objects.length) {
            assumptionsSet.push({
              name: 'MergeOrFinishArea',
              actions: this.getFinishAreaActions(area),
              oppositeActions: [],
            });
          }
        }

        if (assumptionsSet.length < 8) {
          yield assumptionsSet;
        }
      }

      if (area.type === BiomeType.enum.Savanna && area.cells.size === SAVANNA_CELLS_COUNT - 1) {
        const assumptionsSet: Assumption[] = [];

        for (const neighborArea of new Set(area.mergeableNeighborAreas)) {
          if (neighborArea.cells.size === 1) {
            assumptionsSet.push({
              name: 'MergeSavannaAreas',
              actions: this.getMergeAreasActions([area, neighborArea]),
              oppositeActions: this.getSplitAreasActions(area, neighborArea),
            });
          }
        }

        yield assumptionsSet;
      } else {
        for (const neighborArea of new Set(area.mergeableNeighborAreas)) {
          yield [
            { name: 'MergeAreas', actions: this.getMergeAreasActions([area, neighborArea]), oppositeActions: [] },
            { name: 'SplitAreas', actions: this.getSplitAreasActions(area, neighborArea), oppositeActions: [] },
          ];
        }

        if (area.type === BiomeType.enum.Desert && area.objects.length === DESERT_OBJECTS_COUNT - 1) {
          const mergeableEligibleAreas = area.mergeableAreas
            .values()
            .filter((otherArea) => otherArea.objects.length === 1 && otherArea.biomesPool.has(BiomeType.enum.Desert))
            .toArray();

          yield mergeableEligibleAreas.map((otherArea) => ({
            name: 'MergeAndSplitDesertAreas',
            actions: [
              ...mergeableEligibleAreas.flatMap((otherArea2) =>
                otherArea === otherArea2 ? [] : this.getSplitAreasActions(area, otherArea2),
              ),
              ...this.getMergeAreasActions([area, otherArea]),
            ],
            oppositeActions: this.getSplitAreasActions(area, otherArea),
          }));
        } else if (area.type === BiomeType.enum.Water && WATER_EDGE_CELLS_COUNT - area.edgeCellsCount === 1) {
          const mergeableEligibleAreas = area.mergeableAreas
            .values()
            .filter((otherArea) => otherArea.edgeCellsCount === 1 && otherArea.biomesPool.has(BiomeType.enum.Water))
            .toArray();

          yield mergeableEligibleAreas.map((otherArea) => ({
            name: 'MergeAndSplitWaterAreas',
            actions: [
              ...mergeableEligibleAreas.flatMap((otherArea2) =>
                otherArea === otherArea2 ? [] : this.getSplitAreasActions(area, otherArea2),
              ),
              ...this.getMergeAreasActions([area, otherArea]),
            ],
            oppositeActions: this.getSplitAreasActions(area, otherArea),
          }));
        } else if (
          area.type === BiomeType.enum.Snow &&
          area.neighborAreas.size !== area.mergeableNeighborAreas.size &&
          area.mergeableNeighborAreas.size > 0
        ) {
          const neighborAreaOfOtherType = area.neighborAreas
            .values()
            .find((neighborArea) => !area.mergeableNeighborAreas.has(neighborArea));

          if (neighborAreaOfOtherType) {
            for (const mergeableNeighborArea of new Set(area.mergeableNeighborAreas)) {
              if (
                !mergeableNeighborArea.mergeableAreas.has(area) ||
                !mergeableNeighborArea.mergeableAreas.has(neighborAreaOfOtherType)
              ) {
                continue;
              }

              yield [
                {
                  name: 'MergeWithSnowArea',
                  actions: this.getMergeAreasActions([mergeableNeighborArea, area]),
                  oppositeActions: [],
                },
                {
                  name: 'MergeWithNonSnowArea',
                  actions: this.getMergeAreasActions([mergeableNeighborArea, neighborAreaOfOtherType]),
                  oppositeActions: [],
                },
              ];
            }
          }
        }
      }
    }

    for (const { cell, object } of new Set(this.allUnfinishedObjects)) {
      if (object === ObjectType.enum.Bird) {
        const neighborEligibleAreas = cell.area.neighborAreas
          .values()
          .filter(
            (neighborArea) =>
              cell.area.mergeableNeighborAreas.has(neighborArea) ||
              OBJECTS_POSSIBLE_BIOMES[ObjectType.enum.Fish].some((biome) => neighborArea.biomesPool.has(biome)),
          )
          .toArray();

        if (neighborEligibleAreas.length === 1) {
          const neighborArea = neighborEligibleAreas.at(0);

          if (neighborArea) {
            const assumptionsSet: Assumption[] = [];

            if (cell.area.mergeableNeighborAreas.has(neighborArea)) {
              assumptionsSet.push({
                name: 'MergeBirdArea',
                actions: this.getMergeAreasActions([cell.area, neighborArea]),
                oppositeActions: this.getSplitAreasActions(cell.area, neighborArea),
              });
            }

            const fishAreas = neighborArea.mergeableAreas
              .values()
              .filter((otherArea) => otherArea.objects.includes(ObjectType.enum.Fish))
              .toArray();

            for (let mergeCount = 1; mergeCount <= fishAreas.length; mergeCount++) {
              for (const areasToMerge of this.getAllSetsOfN(fishAreas, mergeCount)) {
                assumptionsSet.push({
                  name: 'MergeFishAreas',
                  actions: [
                    ...fishAreas.flatMap((fishArea) =>
                      areasToMerge.includes(fishArea) ? [] : this.getSplitAreasActions(neighborArea, fishArea),
                    ),
                    ...this.getMergeAreasActions([neighborArea, ...areasToMerge]),
                  ],
                  oppositeActions: [],
                });
              }
            }

            yield assumptionsSet;
          }
        }

        continue;
      }

      if (object === ObjectType.enum.Zebra) {
        const assumptionsSet: Assumption[] = [];

        for (let mergeCount = ZEBRA_NEIGHBOR_CELLS_COUNT; mergeCount <= cell.neighbors.length; mergeCount++) {
          combinations: for (const inAreaNeighbors of this.getAllSetsOfN(cell.neighbors, mergeCount)) {
            const areasToMerge = new Set<SolverArea>();
            const areasToSplit = new Set<SolverArea>();

            for (const neighbor of inAreaNeighbors) {
              if (neighbor.area === cell.area) {
                continue;
              }

              if (!neighbor.area.mergeableNeighborAreas.has(cell.area)) {
                continue combinations;
              }

              areasToMerge.add(neighbor.area);
            }

            for (const neighbor of cell.neighbors) {
              if (inAreaNeighbors.includes(neighbor)) {
                continue;
              }

              if (neighbor.area === cell.area || areasToMerge.has(neighbor.area)) {
                continue combinations;
              }

              if (!neighbor.area.mergeableNeighborAreas.has(cell.area)) {
                continue;
              }

              areasToSplit.add(neighbor.area);
            }

            assumptionsSet.push({
              name: 'MergeZebraAreas',
              actions: [
                ...areasToSplit.values().flatMap((areaToSplit) => this.getSplitAreasActions(cell.area, areaToSplit)),
                ...this.getMergeAreasActions([cell.area, ...areasToMerge]),
              ],
              // Работает только потому что другая клетка только одна
              oppositeActions: this.getMergeAreasActions([cell.area, ...areasToSplit]),
            });
          }
        }

        yield assumptionsSet;

        continue;
      }

      if (object === ObjectType.enum.Lion) {
        const assumptionsSet: Assumption[] = [];

        const zebraAreas = cell.area.mergeableAreas
          .values()
          .filter((area) => area.objects.includes(ObjectType.enum.Zebra))
          .toArray();

        for (let mergeCount = 1; mergeCount <= zebraAreas.length; mergeCount++) {
          for (const areasToMerge of this.getAllSetsOfN(zebraAreas, mergeCount)) {
            assumptionsSet.push({
              name: 'MergeLionAreas',
              actions: [
                ...zebraAreas.flatMap((zebraArea) =>
                  areasToMerge.includes(zebraArea) ? [] : this.getSplitAreasActions(cell.area, zebraArea),
                ),
                ...this.getMergeAreasActions([cell.area, ...areasToMerge]),
              ],
              oppositeActions: [],
            });
          }
        }

        yield assumptionsSet;

        continue;
      }

      if (object === ObjectType.enum.Snake) {
        if (
          NON_SNAKE_BIOME_OBJECTS_COUNT -
            cell.area.objects.filter((object) => object !== ObjectType.enum.Snake).length ===
          1
        ) {
          const mergeableEligibleAreas = cell.area.mergeableAreas
            .values()
            .filter((otherArea) => otherArea.objects.filter((object) => object !== ObjectType.enum.Snake).length === 1)
            .toArray();

          yield mergeableEligibleAreas.map((otherArea) => ({
            name: 'MergeAndSplitSnakeAreas',
            actions: [
              ...mergeableEligibleAreas.flatMap((otherArea2) =>
                otherArea === otherArea2 ? [] : this.getSplitAreasActions(cell.area, otherArea2),
              ),
              ...this.getMergeAreasActions([cell.area, otherArea]),
            ],
            oppositeActions: this.getSplitAreasActions(cell.area, otherArea),
          }));
        }

        continue;
      }
    }
  }

  *getNeighborAreas(area: SolverArea): Generator<SolverArea> {
    const foundAreas = new Set<SolverArea>();

    for (const neighborCell of this.getAreaNeighborCells(area)) {
      if (neighborCell.area !== area && !foundAreas.has(area)) {
        foundAreas.add(neighborCell.area);

        yield neighborCell.area;
      }
    }
  }

  getPenguinAreaInfo(area: SolverArea): { penguinsCount: number; fishCount: number } {
    let penguinsCount = 0;
    let fishCount = 0;

    for (const object of area.objects) {
      if (object === ObjectType.enum.Penguin) {
        penguinsCount++;
      } else if (object === ObjectType.enum.Fish) {
        fishCount++;
      }
    }

    return {
      penguinsCount,
      fishCount,
    };
  }

  getRemoveBiomeFromAreaActions(area: SolverArea, biome: BiomeType): SolverAction[] {
    return [new RemoveBiomeFromAreaAction(this, area, biome)];
  }

  getSetAreaBiomeActions(area: SolverArea, biome: BiomeType): SolverAction[] {
    return [new SetAreaBiomeAction(this, area, biome)];
  }

  getSimpleSolution(): SimpleSolution {
    return {
      cells: Array.from(this.getCurrentSolution().map.values())
        .map(
          (cell) =>
            cell.biome && {
              x: cell.x,
              y: cell.y,
              biome: cell.biome,
            },
        )
        .filter(isDefined),
    };
  }

  getSplitAreasActions(area1: SolverArea, area2: SolverArea): SolverAction[] {
    return [new SplitAreasAction(this, area1, area2)];
  }

  isAreaInterconnected(area: SolverArea): boolean {
    const firstCell = area.cells.values().next().value;

    if (!firstCell) {
      return false;
    }

    const addedCells = new Set([firstCell]);
    let cellsToIterate = [firstCell];

    while (addedCells.size < area.cells.size && cellsToIterate.length) {
      const newCellsToIterate: SolverGridCell[] = [];

      for (const cell of cellsToIterate) {
        for (const neighborCell of cell.neighbors) {
          if (neighborCell.area !== area || addedCells.has(neighborCell)) {
            continue;
          }

          addedCells.add(neighborCell);
          newCellsToIterate.push(neighborCell);
        }
      }

      cellsToIterate = newCellsToIterate;
    }

    return addedCells.size === area.cells.size;
  }

  isGridFilled(): boolean {
    return this.areas.values().every((area) => area.biomesPool.size === 1);
  }

  loadSolution(solution: SimpleSolution): boolean {
    for (const cell of solution.cells) {
      const gridCell = this.map.get(getCellCoordinate(cell));

      if (!gridCell || !this.grid.biomesPool.has(cell.biome)) {
        return false;
      }

      const result = this.executeActions(this.getSetAreaBiomeActions(gridCell.area, cell.biome));

      if (!result.length) {
        return false;
      }
    }

    return true;
  }

  mergeBounds(bounds: Bounds[]): Bounds {
    const resultBounds: Bounds = {
      minX: Infinity,
      minY: Infinity,
      maxX: -Infinity,
      maxY: -Infinity,
    };

    for (const boundsSet of bounds) {
      resultBounds.minX = Math.min(resultBounds.minX, boundsSet.minX);
      resultBounds.minY = Math.min(resultBounds.minY, boundsSet.minY);
      resultBounds.maxX = Math.max(resultBounds.maxX, boundsSet.maxX);
      resultBounds.maxY = Math.max(resultBounds.maxY, boundsSet.maxY);
    }

    return resultBounds;
  }

  mergeSameTypeNeighborAreas() {
    areas: while (true) {
      const merged = false;

      for (const area of this.areas) {
        for (const neighborArea of this.getNeighborAreas(area)) {
          if (area.type && area.type === neighborArea.type) {
            this.executeActions(this.getMergeAreasActions([area, neighborArea]));

            continue areas;
          }
        }
      }

      if (!merged) {
        break;
      }
    }
  }

  prepareForSolutionCheck(): boolean {
    if (!this.isGridFilled()) {
      return false;
    }

    this.mergeSameTypeNeighborAreas();

    for (const area of this.areas) {
      this.executeActions(this.getFinishAreaActions(area));
    }

    return isDefined(this.filterBiomes());
  }

  revertActions(actions: SolverAction[]): void {
    // this.assert();

    for (let i = actions.length - 1; i >= 0; i--) {
      const action = actions[i];

      action.revert();
      // this.assert(action.stringify());
    }
  }

  async *solve(options: SolveOptions = {}): AsyncGenerator<Grid> {
    const context: SolveContext = {
      depth: 0,
      solutions: [],
      options,
      threading: options.threading ?? (await Threading.create()),
    };

    if (context.threading.isMainThread) {
      console.time('solve');
    }

    this.filterBiomes();

    if (context.threading.isMainThread) {
      console.log(`Variants count: ${colors.yellow(String(this.getAllVariantsCount()))}`);
      // console.log(this.stringifyGridAreas());
      // console.log(Array.from(this.validateGrid()));
    }

    yield* this.solveInternal(context);

    if (!options.threading) {
      await context.threading.terminate();
    }

    if (context.threading.isMainThread) {
      console.timeEnd('solve');
      console.log(
        `${context.solutions.length === 1 ? 'Solutions count' : colors.bold(colors.red('Solutions count'))}: ${colors.blue(String(context.solutions.length))}`,
      );
    }
  }

  async *solveInternal(context: SolveContext): AsyncGenerator<Grid> {
    const filterActions: SolverAction[] = [];

    assumptions: {
      if (!this.validate()) {
        break assumptions;
      }

      let minVariantsAssumption: {
        assumptionSet: Assumption[];
        variantsCount: number;
      } | null = null;

      filter: while (true) {
        minVariantsAssumption = null;

        for (const assumptionSet of this.getMutuallyExclusiveAssumptionSets()) {
          const validSetAssumptions: Assumption[] = [];
          const invalidSetAssumptions: Assumption[] = [];

          for (const assumption of assumptionSet) {
            const actions = this.executeAssumption(assumption);

            if (!actions) {
              continue;
            }

            const variantsCount = this.getAllVariantsCountWithValidation();

            this.revertActions(actions);

            if (variantsCount === -1) {
              invalidSetAssumptions.push(assumption);
            } else {
              validSetAssumptions.push(assumption);

              if (!minVariantsAssumption || minVariantsAssumption.variantsCount > variantsCount) {
                minVariantsAssumption = {
                  assumptionSet,
                  variantsCount,
                };
              }
            }
          }

          if (validSetAssumptions.length === 0) {
            break assumptions;
          }

          if (validSetAssumptions.length === 1) {
            const firstAssumption = validSetAssumptions.at(0);

            if (firstAssumption) {
              const actions = this.executeAssumption(firstAssumption);

              if (!actions) {
                break assumptions;
              }

              filterActions.push(...actions);
            }

            continue filter;
          }

          for (const invalidAssumption of invalidSetAssumptions) {
            const actions = this.executeActions(invalidAssumption.oppositeActions);

            filterActions.push(...actions);

            const additionalActions = this.filterBiomes();

            if (!additionalActions) {
              break assumptions;
            }

            filterActions.push(...additionalActions);

            if (actions.length || additionalActions.length) {
              continue filter;
            }
          }
        }

        break;
      }

      let solutions: AsyncGenerator<Grid>;

      if (minVariantsAssumption) {
        solutions = context.threading.getSolutions({
          solver: this,
          context: {
            ...context,
            depth: context.depth + 1,
          },
          assumptions: minVariantsAssumption.assumptionSet,
        });
      } else {
        solutions = async function* (this: Solver) {
          const variantsCount = this.getAllVariantsCountWithValidation();

          if (variantsCount !== 0) {
            console.log(this.stringifyGridAreas());

            throw new Error(`Wrong variants count: ${variantsCount}`);
          }

          yield this.getCurrentSolution();
        }.call(this);
      }

      for await (const solution of solutions) {
        if (context.depth === 0 && context.threading.isMainThread) {
          console.log(`Solution ${colors.blue(String(context.solutions.length))} found`);

          context.solutions.push(solution);
        }

        yield solution;

        if (context.solutions.length > SOLUTIONS_LIMIT) {
          // TODO: stop all workers
          throw new Error('Too many solutions');
        }
      }
    }

    this.revertActions(filterActions);
  }

  stringifyActions(actions: SolverAction[]): string {
    const actionsString = actions.map((action) => `  ${action.stringify()}`).join('\n');

    if (!actionsString) {
      return '[]';
    }

    return `[
${actionsString}
]`;
  }

  stringifyArea(area: SolverArea): string {
    return `(${
      area.type
        ? colors.green(area.type)
        : `{${area.biomesPool
            .values()
            .map((biome) => colors.green(biome))
            .toArray()
            .join(', ')}}`
    }${area.isFinished ? ' [x]' : ''}${area.isInterconnected ? '' : ' [#]'}${area.objects.length ? ` <${area.objects.map((object) => colors.cyan(object)).join(', ')}>` : ''}: ${area.cells
      .values()
      .map((cell) => this.stringifyCell(cell))
      .toArray()
      .join(', ')})`;
  }

  stringifyAssumption(assumption: Assumption): string {
    return `${colors.magenta(colors.bold(assumption.name))}: ${assumption.actions && this.stringifyActions(assumption.actions)}`;
  }

  stringifyAssumptions(assumptions: Assumption[]): string {
    return assumptions.map((assumption) => this.stringifyAssumption(assumption)).join('\n');
  }

  stringifyCell(cell: SolverGridCell): string {
    return colors.red(cell.coordinate);
  }

  stringifyErrors(errors: GridError[]): string {
    return errors
      .map(
        (error) =>
          `  ${error.type === 'ObjectError' ? `Object: ${this.stringifyCell(error.cell)} (${error.cell.object})` : `Area: ${this.stringifyArea(error.area)}`}`,
      )
      .join('\n');
  }

  stringifyGridAreas(): string {
    return this.areas
      .values()
      .map((area) => this.stringifyArea(area))
      .toArray()
      .join('\n');
  }

  validate(): boolean {
    for (const _error of this.validateGrid()) {
      return false;
    }

    return true;
  }

  *validateGrid(): Generator<GridError> {
    areas: for (const area of this.areas) {
      const areaError: GridAreaError = {
        type: 'AreaError',
        area,
      };

      if (
        area.biomesPool.size === 0 ||
        (area.isFinished && !area.isInterconnected) ||
        (!area.isInterconnected && !this.canAreaBeInterconnected(area)) ||
        (area.isFinished && area.objects.length === 0)
      ) {
        yield areaError;

        continue;
      }

      if (!area.type) {
        continue;
      }

      const biomeError: GridBiomeError = {
        type: 'BiomeError',
        area,
        biomeType: area.type,
      };

      if (area.type === BiomeType.enum.Water) {
        if (
          area.isFinished
            ? area.edgeCellsCount !== WATER_EDGE_CELLS_COUNT
            : area.edgeCellsCount > WATER_EDGE_CELLS_COUNT
        ) {
          yield biomeError;

          continue;
        }

        continue;
      }

      if (area.type === BiomeType.enum.Savanna) {
        if (area.isFinished ? area.cells.size !== SAVANNA_CELLS_COUNT : area.cells.size > SAVANNA_CELLS_COUNT) {
          yield biomeError;

          continue;
        }

        continue;
      }

      if (area.type === BiomeType.enum.Desert) {
        if (
          area.isFinished ? area.objects.length !== DESERT_OBJECTS_COUNT : area.objects.length > DESERT_OBJECTS_COUNT
        ) {
          yield biomeError;

          continue;
        }

        continue;
      }

      if (area.type === BiomeType.enum.Grass) {
        const bounds = this.getCellsBounds(area.cells);

        for (let y = bounds.minY; y <= bounds.maxY; y++) {
          for (let x = bounds.minX; x <= bounds.maxX; x++) {
            const cell = this.map.get(getCellCoordinate({ x, y }));

            if (area.isFinished ? cell?.area !== area : !cell || !cell.area.biomesPool.has(BiomeType.enum.Grass)) {
              yield biomeError;

              continue areas;
            }
          }
        }

        continue;
      }

      if (area.type === BiomeType.enum.Forest) {
        if (new Set(area.objects).size !== area.objects.length) {
          yield biomeError;

          continue;
        }

        continue;
      }

      if (area.type === BiomeType.enum.Swamp) {
        if (area.isFinished && area.objects.length * SWAMP_OBJECTS_CELLS_PROPORTION !== area.cells.size) {
          yield biomeError;

          continue;
        }

        continue;
      }

      if (area.type === BiomeType.enum.Mountain) {
        if (this.areasContainForbiddenMountainsCluster(area)) {
          yield biomeError;

          continue;
        }

        continue;
      }

      if (area.type === BiomeType.enum.Snow) {
        const neighborAreasTypes = new Set<BiomeType>();
        const finishedNeighbors = new Set<SolverArea>();

        for (const neighborArea of area.neighborAreas) {
          if (neighborArea.isFinished) {
            finishedNeighbors.add(neighborArea);

            if (finishedNeighbors.size > SNOW_NEIGHBOR_AREAS_COUNT) {
              yield biomeError;

              continue areas;
            }
          }

          if (!neighborArea.type) {
            continue;
          }

          neighborAreasTypes.add(neighborArea.type);

          if (neighborAreasTypes.size > SNOW_NEIGHBOR_AREAS_COUNT) {
            yield biomeError;

            continue areas;
          }
        }

        continue;
      }
    }

    objectsLoop: for (const { cell, object } of this.allUnfinishedObjects) {
      const objectError: GridObjectError = {
        type: 'ObjectError',
        cell,
      };
      const possibleBiomes = OBJECTS_POSSIBLE_BIOMES[object];

      if (possibleBiomes.every((biome) => !cell.area.biomesPool.has(biome))) {
        yield objectError;

        continue;
      }

      if (object === ObjectType.enum.Sheet) {
        if (
          cell.area.isFinished || this.frogCell.area.isFinished
            ? cell.area !== this.frogCell.area
            : cell.area !== this.frogCell.area && cell.area.biomesPool.isDisjointFrom(this.frogCell.area.biomesPool)
        ) {
          yield objectError;

          continue;
        }

        continue;
      }

      if (object === ObjectType.enum.Frog) {
        if (FROG_FORBIDDEN_OBJECTS.some((object) => this.areaHasObject(cell.area, object))) {
          yield objectError;

          continue;
        }

        continue;
      }

      if (object === ObjectType.enum.Fish) {
        for (const neighborArea of cell.area.neighborAreas.values()) {
          if (
            neighborArea.isFinished &&
            neighborArea.biomesPool
              .values()
              .every((biome) => OBJECTS_POSSIBLE_BIOMES[ObjectType.enum.Fish].includes(biome)) &&
            !this.areaHasObject(neighborArea, ObjectType.enum.Fish)
          ) {
            yield objectError;

            continue objectsLoop;
          }
        }

        continue;
      }

      if (object === ObjectType.enum.Bird) {
        if (this.areaHasObject(cell.area, ObjectType.enum.Fish) || !cell.area.isFinished) {
          continue;
        }

        for (const neighborCell of this.getAreaNeighborCells(cell.area)) {
          if (
            (!neighborCell.area.isFinished &&
              neighborCell.area.biomesPool
                .values()
                .some((biome) => OBJECTS_POSSIBLE_BIOMES[ObjectType.enum.Fish].includes(biome))) ||
            this.areaHasObject(neighborCell.area, ObjectType.enum.Fish)
          ) {
            continue objectsLoop;
          }
        }

        yield objectError;

        continue;
      }

      if (object === ObjectType.enum.Zebra) {
        let hasPossibleBiome = false;

        biomesLoop: for (const biomeType of cell.area.biomesPool) {
          let possibleCount = 0;

          for (const neighborCell of cell.neighbors) {
            if (neighborCell.area.biomesPool.has(biomeType)) {
              possibleCount++;
            }

            if (possibleCount === ZEBRA_NEIGHBOR_CELLS_COUNT) {
              hasPossibleBiome = true;

              break biomesLoop;
            }
          }
        }

        if (!hasPossibleBiome) {
          yield objectError;

          continue;
        }

        continue;
      }

      if (object === ObjectType.enum.Lion) {
        if (cell.area.isFinished && !this.areaHasObject(cell.area, ObjectType.enum.Zebra)) {
          yield objectError;

          continue;
        }

        continue;
      }

      if (object === ObjectType.enum.Snake) {
        const nonSnakeObjects = cell.area.objects.filter((object) => object !== ObjectType.enum.Snake);

        if (
          cell.area.isFinished
            ? nonSnakeObjects.length !== NON_SNAKE_BIOME_OBJECTS_COUNT
            : nonSnakeObjects.length > NON_SNAKE_BIOME_OBJECTS_COUNT
        ) {
          yield objectError;

          continue;
        }

        continue;
      }

      if (object === ObjectType.enum.Crocodile) {
        if (
          cell.area.neighborAreas
            .values()
            .every((neighborArea) => neighborArea.isFinished && !this.areaIsValidCrocodileNeighbor(neighborArea))
        ) {
          yield objectError;

          continue;
        }

        continue;
      }

      if (object === ObjectType.enum.Penguin) {
        if (cell.area.isFinished) {
          const penguinAreaInfo = this.getPenguinAreaInfo(cell.area);

          if (penguinAreaInfo.penguinsCount >= penguinAreaInfo.fishCount) {
            yield objectError;

            continue;
          }
        }

        continue;
      }
    }
  }
}
