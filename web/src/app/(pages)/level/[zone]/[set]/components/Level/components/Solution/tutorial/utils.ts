import { BiomeType } from 'shared/types/game';

import {
  MapPolygonPoint,
  TutorialMapPolygonInteractiveElement,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/components/Solution/tutorial/types';
import { CELL_SIZE } from '@/app/(pages)/level/[zone]/[set]/components/Level/constants';
import { LevelCell, LevelState } from '@/app/(pages)/level/[zone]/[set]/components/Level/types';
import { getCellArea } from '@/app/(pages)/level/[zone]/[set]/components/Level/utils/level';

const POLYGON_BORDER_RADIUS = CELL_SIZE * 0.05;
const NARROW_OFFSET = CELL_SIZE * 0.05;
const WIDE_OFFSET = CELL_SIZE * 0.1;

export function getPolygonOutlinePaths(points: MapPolygonPoint[]) {
  const narrowPathInstructions: string[] = [];
  const widePathInstructions: string[] = [];

  const adjustIndex = (index: number) => (index + points.length) % points.length;

  points.forEach((point, index) => {
    const { x, y, outlineDirectionX, outlineDirectionY, rotation } = point;

    const prevPoint = points[adjustIndex(index - 1)];
    const moveOrLineInstruction = narrowPathInstructions.length === 0 ? 'M' : 'L';
    const coeffX = outlineDirectionX === 'right' ? 1 : -1;
    const coeffY = outlineDirectionY === 'down' ? 1 : -1;
    const isXFirst = narrowPathInstructions.length === 0 || prevPoint.x === x;

    const getXPoint = (offset: number) => ({
      x: x * CELL_SIZE + coeffX * offset,
      y: y * CELL_SIZE + coeffY * (offset - POLYGON_BORDER_RADIUS * (rotation === 'clockwise' ? 1 : -1)),
    });
    const getYPoint = (offset: number) => ({
      x: x * CELL_SIZE + coeffX * (offset - POLYGON_BORDER_RADIUS * (rotation === 'clockwise' ? 1 : -1)),
      y: y * CELL_SIZE + coeffY * offset,
    });

    const narrowXPoint = getXPoint(NARROW_OFFSET);
    const narrowYPoint = getYPoint(NARROW_OFFSET);
    const narrowFirstPoint = isXFirst ? narrowXPoint : narrowYPoint;
    const narrowSecondPoint = isXFirst ? narrowYPoint : narrowXPoint;

    const wideXPoint = getXPoint(WIDE_OFFSET);
    const wideYPoint = getYPoint(WIDE_OFFSET);
    const wideFirstPoint = isXFirst ? wideXPoint : wideYPoint;
    const wideSecondPoint = isXFirst ? wideYPoint : wideXPoint;

    narrowPathInstructions.push(
      `${moveOrLineInstruction} ${narrowFirstPoint.x} ${narrowFirstPoint.y}`,
      `A ${POLYGON_BORDER_RADIUS} ${POLYGON_BORDER_RADIUS} 0 0 ${rotation === 'clockwise' ? 1 : 0} ${narrowSecondPoint.x} ${narrowSecondPoint.y}`,
    );

    widePathInstructions.push(
      `${moveOrLineInstruction} ${wideFirstPoint.x} ${wideFirstPoint.y}`,
      `A ${POLYGON_BORDER_RADIUS} ${POLYGON_BORDER_RADIUS} 0 0 ${rotation === 'clockwise' ? 1 : 0} ${wideSecondPoint.x} ${wideSecondPoint.y}`,
    );
  });

  return {
    narrowPath: [...narrowPathInstructions, 'Z'].join(' '),
    widePath: [...widePathInstructions, 'Z'].join(' '),
  };
}

export function getCellMapPolygon(cell: LevelCell): TutorialMapPolygonInteractiveElement {
  return {
    type: 'mapPolygon',
    points: [
      { x: cell.x, y: cell.y, outlineDirectionX: 'left', outlineDirectionY: 'up', rotation: 'clockwise' },
      { x: cell.x + 1, y: cell.y, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'clockwise' },
      { x: cell.x + 1, y: cell.y + 1, outlineDirectionX: 'right', outlineDirectionY: 'down', rotation: 'clockwise' },
      { x: cell.x, y: cell.y + 1, outlineDirectionX: 'left', outlineDirectionY: 'down', rotation: 'clockwise' },
    ],
    isFocused: true,
  };
}

export function isFilledWithWater(cell: LevelCell, state: LevelState): boolean {
  const cellArea = getCellArea({
    cell,
    state,
  });

  return cellArea?.fill?.type === 'biome' && cellArea.fill.biome === BiomeType.enum.Water;
}
