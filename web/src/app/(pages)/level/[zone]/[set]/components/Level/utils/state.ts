import { isEqual } from 'lodash';
import { Grid, GridMap } from 'shared/types/game';
import { getCellCoordinate, getLegalBiomeType } from 'shared/utils/game/grid';
import { SimpleSolution, Solver } from 'shared/utils/game/solver/Solver';

import { LevelArea, LevelBorder, LevelState } from '@/app/(pages)/level/[zone]/[set]/components/Level/types';
import {
  getBorderingCells,
  getBordersAroundCell,
  isInsideArea,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/utils/level';

export function getStateFromGrid(grid: Grid): LevelState {
  const areas: LevelArea[] = [];

  for (const cell of grid.map.values()) {
    const biome = getLegalBiomeType(cell.biome);

    if (biome) {
      areas.push({
        fill: {
          type: 'biome',
          biome,
        },
        cells: [
          {
            x: cell.x,
            y: cell.y,
          },
        ],
      });
    }
  }

  return {
    areas,
    borders: [],
  };
}

export function getStateFromSolver(solver: Solver): LevelState {
  return {
    areas: Array.from(solver.areas).map((area) => ({
      fill: area.type
        ? {
            type: 'biome',
            biome: area.type,
          }
        : undefined,
      cells: Array.from(area.cells).map((cell) => ({
        x: cell.x,
        y: cell.y,
      })),
    })),
    borders: [],
  };
}

export function getGridFromState(grid: Grid, state: LevelState): Grid {
  const map: GridMap = new Map(
    grid.map
      .entries()
      .toArray()
      .map(([coordinate, cell]) => [
        coordinate,
        {
          ...cell,
        },
      ]),
  );

  state.areas.forEach((area, areaIndex) => {
    const { fill } = area;

    area.cells.forEach((cell) => {
      const gridCell = map.get(getCellCoordinate(cell));

      if (gridCell) {
        gridCell.areaId = String(areaIndex);

        if (fill?.type === 'biome') {
          gridCell.biome = fill.biome;
        }
      }
    });
  });

  return {
    ...grid,
    map,
  };
}

export function getStateFromSolution(grid: Grid, solution: SimpleSolution): LevelState {
  const solver = new Solver(grid);

  solver.loadSolution(solution);
  solver.mergeSameTypeNeighborAreas();

  return getStateFromSolver(solver);
}

export function drawBordersAroundArea({
  area,
  state,
  grid,
}: {
  area: LevelArea;
  state: LevelState;
  grid: Grid;
}): LevelState | null {
  const newBorders: LevelBorder[] = [];

  for (const cell of area.cells) {
    for (const border of getBordersAroundCell(cell)) {
      const borderingCells = getBorderingCells({
        border,
        grid,
      });

      if (
        borderingCells.length === 2 &&
        !isInsideArea({
          border,
          state,
          grid,
        }) &&
        state.borders.every((otherBorder) => !isEqual(otherBorder, border))
      ) {
        newBorders.push(border);
      }
    }
  }

  if (newBorders.length === 0) {
    return null;
  }

  return {
    ...state,
    borders: [...state.borders, ...newBorders],
  };
}
