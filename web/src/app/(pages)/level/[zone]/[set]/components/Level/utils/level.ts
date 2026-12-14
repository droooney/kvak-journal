import { NEIGHBOR_OFFSETS } from 'shared/constants/game';
import { Grid, GridCell } from 'shared/types/game';

import {
  LevelArea,
  LevelBorder,
  LevelBorderType,
  LevelCell,
  LevelState,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/types';
import { isDefined } from '@/common/utils/is';

export function gridCellToLevelCell(gridCell: GridCell): LevelCell {
  return {
    y: gridCell.y,
    x: gridCell.x,
  };
}

export function splitCellsToAreas(cells: LevelCell[]): LevelCell[][] {
  let areas: LevelCell[][] = [];

  for (const cell of cells) {
    const neighborAreasIndexes: number[] = [];

    for (const [index, cells] of areas.entries()) {
      if (
        cells.some(({ y, x }) =>
          NEIGHBOR_OFFSETS.some(({ y: offsetY, x: offsetX }) => cell.y + offsetY === y && cell.x + offsetX === x),
        )
      ) {
        neighborAreasIndexes.push(index);
      }
    }

    if (neighborAreasIndexes.length === 0) {
      areas.push([cell]);
    } else if (neighborAreasIndexes.length === 1) {
      const index = neighborAreasIndexes[0];

      areas[index] = [...areas[index], cell];
    } else {
      areas = [
        ...areas.filter((_cells, index) => !neighborAreasIndexes.includes(index)),
        [...areas.flatMap((cells, index) => (neighborAreasIndexes.includes(index) ? cells : [])), cell],
      ];
    }
  }

  return areas;
}

export function getBordersAroundCell(cell: LevelCell): LevelBorder[] {
  const { y, x } = cell;

  return [
    {
      x,
      y,
      type: LevelBorderType.enum.horizontal,
    },
    {
      x,
      y,
      type: LevelBorderType.enum.vertical,
    },
    {
      x,
      y: y + 1,
      type: LevelBorderType.enum.horizontal,
    },
    {
      x: x + 1,
      y,
      type: LevelBorderType.enum.vertical,
    },
  ];
}

export function getBorderLineId(border: LevelBorder): string {
  return `border-${border.type}-${border.y}-${border.x}`;
}

export function getTopLeftCornerCell(area: LevelArea): LevelCell | null {
  let cornerCell: LevelCell | null = null;

  for (const cell of area.cells) {
    if (!cornerCell || cell.y < cornerCell.y || (cell.y === cornerCell.y && cell.x < cornerCell.x)) {
      cornerCell = cell;
    }
  }

  return cornerCell;
}

export function getCellAreaIndex({ cell, state }: { cell: LevelCell; state: LevelState }): number {
  return state.areas.findIndex(({ cells }) => cells.some(({ y, x }) => cell.x === x && cell.y === y));
}

export function getCellArea({ cell, state }: { cell: LevelCell; state: LevelState }): LevelArea | null {
  const areaIndex = getCellAreaIndex({ cell, state });

  return areaIndex === -1 ? null : (state.areas.at(areaIndex) ?? null);
}

export function areaContainsCells(area: LevelArea, cells: LevelCell[]): boolean {
  return cells.every(({ x, y }) => area.cells.some((cell) => cell.x === x && cell.y === y));
}

export function getBorderingCells({ border, grid }: { border: LevelBorder; grid: Grid }): LevelCell[] {
  const { x, y, type } = border;

  return type === LevelBorderType.enum.horizontal
    ? [grid.map.get(`${y - 1}x${x}`), grid.map.get(`${y}x${x}`)].filter(isDefined).map(gridCellToLevelCell)
    : [grid.map.get(`${y}x${x - 1}`), grid.map.get(`${y}x${x}`)].filter(isDefined).map(gridCellToLevelCell);
}

export function getBorderingAreas({
  border,
  state,
  grid,
}: {
  border: LevelBorder;
  state: LevelState;
  grid: Grid;
}): LevelArea[] {
  return getBorderingCells({ border, grid })
    .map((cell) => getCellArea({ cell, state }))
    .filter(isDefined);
}

export function isInsideArea({ border, state, grid }: { border: LevelBorder; state: LevelState; grid: Grid }): boolean {
  const borderingAreas = getBorderingAreas({ border, state, grid });

  return new Set(borderingAreas).size !== borderingAreas.length;
}

export function getBorderBetweenCells(cell1: LevelCell, cell2: LevelCell): LevelBorder | null {
  if (cell1.y === cell2.y) {
    return cell1.x === cell2.x - 1
      ? {
          type: LevelBorderType.enum.vertical,
          y: cell2.y,
          x: cell2.x,
        }
      : cell1.x === cell2.x + 1
        ? {
            type: LevelBorderType.enum.vertical,
            y: cell1.y,
            x: cell1.x,
          }
        : null;
  }

  if (cell1.x === cell2.x) {
    return cell1.y === cell2.y - 1
      ? {
          type: LevelBorderType.enum.horizontal,
          y: cell2.y,
          x: cell2.x,
        }
      : cell1.y === cell2.y + 1
        ? {
            type: LevelBorderType.enum.horizontal,
            y: cell1.y,
            x: cell1.x,
          }
        : null;
  }

  return null;
}
