import clsx from 'clsx';
import { isEqual } from 'lodash';
import { FC, ReactNode } from 'react';
import { BiomeType, Grid } from 'shared/types/game';
import { getGridSize } from 'shared/utils/game/grid';
import { GridError } from 'shared/utils/game/solver/Solver';

import styles from './LevelGrid.module.scss';

import {
  CellBorder,
  CellBorderProps,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/components/LevelGrid/components/CellBorder';
import {
  CellFill,
  CellFillProps,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/components/LevelGrid/components/CellFill';
import {
  CELL_SIZE,
  ERROR_PATTERN_HEIGHT,
  ERROR_PATTERN_ID,
  ERROR_PATTERN_WIDTH,
  OBJECT_SHADOW_ID,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/constants';
import {
  LevelBorder,
  LevelCell,
  LevelCellBorderVariant,
  LevelState,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/types';
import {
  getBorderingCells,
  getBorderLineId,
  getBordersAroundCell,
  getCellArea,
  getTopLeftCornerCell,
  isInsideArea,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/utils/level';
import { HtmlElementRef, WithClassName } from '@/common/types/react';

export type LevelGridProps = WithClassName & {
  ref?: HtmlElementRef<SVGSVGElement>;
  children?: ReactNode;
  grid: Grid;
  state: LevelState;
  errors?: GridError[];
  needToShowBiomesPool?: boolean;
  getIsCellHovered?: (cell: LevelCell) => boolean;
  getIsBorderHovered?: (border: LevelBorder) => boolean;
  getAllowedBiomesToToggle?: (cell: LevelCell) => BiomeType[];
  onToggleBiomeInPool?: CellFillProps['onToggleBiomeInPool'];
};

const CELL_BORDER_VARIANT_ORDER: LevelCellBorderVariant[] = [
  LevelCellBorderVariant.enum.dashed,
  LevelCellBorderVariant.enum.solid,
  LevelCellBorderVariant.enum.hover,
];

export const LevelGrid: FC<LevelGridProps> = (props) => {
  const {
    ref,
    className,
    children,
    grid,
    state,
    errors,
    needToShowBiomesPool = true,
    getIsCellHovered,
    getIsBorderHovered,
    getAllowedBiomesToToggle,
    onToggleBiomeInPool,
  } = props;

  const gridSize = getGridSize(grid);

  const borders = (() => {
    const borders: CellBorderProps[] = [];

    for (const cell of grid.map.values()) {
      for (const border of getBordersAroundCell(cell)) {
        const addBorder = (variant: LevelCellBorderVariant) => {
          if (borders.every(({ border: otherBorder }) => !isEqual(border, otherBorder))) {
            borders.push({
              border,
              variant,
            });
          }
        };

        if (getIsBorderHovered?.(border)) {
          addBorder('hover');
        } else if (state.borders.some((stateBorder) => isEqual(stateBorder, border))) {
          addBorder('solid');
        } else {
          const borderingCells = getBorderingCells({
            border,
            grid,
          });

          if (borderingCells.length < 2) {
            addBorder('solid');
          } else if (
            (border.x !== cell.x || border.y !== cell.y) &&
            !isInsideArea({
              border,
              state,
              grid,
            })
          ) {
            addBorder('dashed');
          }
        }
      }
    }

    return borders;
  })();

  return (
    <svg
      className={clsx(styles.root, className)}
      ref={ref}
      viewBox={`0 0 ${gridSize.width * CELL_SIZE} ${gridSize.height * CELL_SIZE}`}
    >
      <defs>
        {LevelCellBorderVariant.options.map((variant) =>
          borders.map((borderProps) => (
            <CellBorder key={getBorderLineId(borderProps.border)} {...borderProps} variant={variant} />
          )),
        )}

        <pattern
          id={ERROR_PATTERN_ID}
          width={ERROR_PATTERN_WIDTH}
          height={ERROR_PATTERN_HEIGHT}
          patternUnits="userSpaceOnUse"
        >
          <line x1={0} y1={ERROR_PATTERN_HEIGHT} x2={ERROR_PATTERN_WIDTH} y2={0} stroke="var(--error)" />

          <line x1={0} y1={0} x2={ERROR_PATTERN_WIDTH} y2={-ERROR_PATTERN_HEIGHT} stroke="var(--error)" />

          <line
            x1={0}
            y1={2 * ERROR_PATTERN_HEIGHT}
            x2={ERROR_PATTERN_WIDTH}
            y2={ERROR_PATTERN_HEIGHT}
            stroke="var(--error)"
          />
        </pattern>

        <filter id={OBJECT_SHADOW_ID}>
          <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor="#000" />
        </filter>
      </defs>

      <g>
        {Array.from(grid.map.values()).map(({ coordinate, x, y, object }) => {
          const cell = { x, y };
          const area = getCellArea({
            cell,
            state,
          });
          const topLeftCornerCell = area ? getTopLeftCornerCell(area) : cell;

          return (
            <CellFill
              key={coordinate}
              x={x}
              y={y}
              fill={area?.fill ?? null}
              grid={grid}
              biomesPool={area?.biomesPool ?? null}
              needToShowBiomesPool={needToShowBiomesPool && isEqual(topLeftCornerCell, cell)}
              isHovered={getIsCellHovered?.(cell)}
              withAreaError={errors?.some(
                (error) =>
                  (error.type === 'AreaError' || error.type === 'BiomeError') &&
                  error.area.cells.values().some((cell) => cell.x === x && cell.y === y),
              )}
              withObjectError={errors?.some(
                (error) => error.type === 'ObjectError' && error.cell.x === x && error.cell.y === y,
              )}
              allowedBiomesToToggle={getAllowedBiomesToToggle?.(cell)}
              object={object}
              onToggleBiomeInPool={onToggleBiomeInPool}
            />
          );
        })}
      </g>

      <g>
        {CELL_BORDER_VARIANT_ORDER.map((variant) =>
          borders.map((borderProps) => (
            <use
              key={getBorderLineId(borderProps.border)}
              className={clsx(styles.border, {
                [styles.active]: borderProps.variant === variant,
              })}
              href={`#${getBorderLineId(borderProps.border)}-${variant}`}
            />
          )),
        )}
      </g>

      {children}
    </svg>
  );
};
