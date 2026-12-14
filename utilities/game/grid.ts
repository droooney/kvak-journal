import { BiomeType, CellCoordinate, Grid } from 'types/animalGame';
import { isIn } from 'utilities/array';

export function getCellCoordinate({ x, y }: { x: number; y: number }): CellCoordinate {
  return `${y}x${x}`;
}

export function getGridSize(grid: Grid): { width: number; height: number } {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const cell of grid.map.values()) {
    minX = Math.min(minX, cell.x);
    minY = Math.min(minY, cell.y);
    maxX = Math.max(maxX, cell.x);
    maxY = Math.max(maxY, cell.y);
  }

  return {
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  };
}

export function getLegalBiomeType(
  biomeType: BiomeType | null,
): Exclude<BiomeType, 'Empty' | 'Helper1' | 'Helper2' | 'Helper3'> | null {
  return isIn(biomeType, [BiomeType.enum.Empty, BiomeType.enum.Helper1, BiomeType.enum.Helper2, BiomeType.enum.Helper3])
    ? null
    : biomeType;
}
