import clsx from 'clsx';
import { FC, useId } from 'react';
import { BiomeType, Grid, ObjectType } from 'shared/types/game';

import styles from './CellFill.module.scss';

import { CellObject } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/LevelGrid/components/CellObject';
import { CELL_SIZE, ERROR_PATTERN_ID } from '@/app/(pages)/level/[zone]/[set]/components/Level/constants';
import { LevelCell, LevelCellFill } from '@/app/(pages)/level/[zone]/[set]/components/Level/types';
import { BIOME_IMAGES } from '@/app/constants/images';
import { useSettings } from '@/app/hooks/use-settings';
import { WithClassName } from '@/common/types/react';
import { getCssSizeValue } from '@/common/utils/css';

export type CellFillProps = WithClassName & {
  x: number;
  y: number;
  fill: LevelCellFill | null;
  grid: Grid;
  biomesPool: BiomeType[] | null;
  needToShowBiomesPool: boolean;
  isHovered?: boolean;
  withAreaError?: boolean;
  withObjectError?: boolean;
  allowedBiomesToToggle?: BiomeType[];
  object: ObjectType | null;
  onToggleBiomeInPool?: (cell: LevelCell, biome: BiomeType) => unknown;
};

export const BIOMES_POOL_DATA_ATTRIBUTE = 'data-biomes-pool';

const BIOME_SIZE = CELL_SIZE / 6;
const BIOMES_POOL_OFFSET_X = BIOME_SIZE / 5;
const BIOMES_POOL_OFFSET_Y = BIOME_SIZE / 5;
const BIOMES_POOL_STROKE_WIDTH = 1;
const BIOMES_POOL_COLUMNS_COUNT = 4;
const BIOMES_POOL_GRID_GAP = BIOME_SIZE / 10;
const BIOME_BORDER_RADIUS = BIOME_SIZE / 5;
const BIOMES_GRID_OFFSET_X = 2 * BIOMES_POOL_OFFSET_X + BIOME_SIZE;
const BIOMES_GRID_OFFSET_Y = BIOMES_POOL_OFFSET_Y;

export const CellFill: FC<CellFillProps> = (props) => {
  const {
    className,
    x,
    y,
    fill: propsFill,
    grid,
    biomesPool: propsBiomesPool,
    needToShowBiomesPool,
    isHovered,
    withAreaError,
    withObjectError,
    allowedBiomesToToggle,
    object,
    onToggleBiomeInPool,
  } = props;

  const id = useId();

  const { settings } = useSettings();

  const fill = propsFill ?? {
    type: 'color',
    color: 'var(--surface)',
  };
  const biomesPool = propsBiomesPool ?? Array.from(grid.biomesPool);

  const hoverableClassName = clsx(styles.hoverable, {
    [styles.isHovered]: isHovered,
  });

  const box = {
    x: x * CELL_SIZE,
    y: y * CELL_SIZE,
    width: CELL_SIZE,
    height: CELL_SIZE,
  };
  const rectColor = fill.type === 'color' ? fill.color : 'var(--surface)';

  const errorRect = <rect fill={`url(#${ERROR_PATTERN_ID})`} {...box} />;

  return (
    <g
      className={clsx(
        styles.root,
        {
          [styles.hasOwnBiomesPool]: propsBiomesPool,
          [styles.isHovered]: isHovered,
        },
        className,
      )}
    >
      <rect
        className={clsx(hoverableClassName, {
          [styles.hidden]: fill.type !== 'color',
        })}
        fill={rectColor}
        {...box}
      />

      <svg
        className={clsx({
          [styles.hidden]: propsFill?.type === 'color' || !propsFill,
        })}
        viewBox={`0 0 ${CELL_SIZE} ${CELL_SIZE}`}
        {...box}
      >
        <image
          className={hoverableClassName}
          href={BIOME_IMAGES[fill.type === 'biome' ? fill.biome : BiomeType.enum.Empty].src}
          width={CELL_SIZE}
          height={CELL_SIZE}
        />
      </svg>

      {settings.showErrorsOnMap && withAreaError && errorRect}

      {object && <CellObject x={x} y={y} objectType={object} />}

      {settings.showErrorsOnMap && withObjectError && (
        <rect
          style={{
            transformOrigin: `${getCssSizeValue(box.x + box.width / 2)} ${getCssSizeValue(box.y + box.height / 2)}`,
            transform: 'scale(0.9)',
          }}
          fill="none"
          stroke="var(--error)"
          strokeWidth={2}
          rx={16}
          ry={16}
          {...box}
        />
      )}

      {needToShowBiomesPool && fill.type !== 'biome' && (
        <g
          className={styles.textContainer}
          style={{
            '--cell-background-color': fill.type === 'color' ? rectColor : undefined,
          }}
          {...{
            [BIOMES_POOL_DATA_ATTRIBUTE]: true,
          }}
        >
          <rect className={styles.biomesOverlay} {...box} />

          <g className={styles.count}>
            <rect
              x={box.x + BIOMES_POOL_OFFSET_X}
              y={box.y + BIOMES_POOL_OFFSET_Y}
              width={BIOME_SIZE}
              height={BIOME_SIZE}
              rx={BIOME_BORDER_RADIUS}
              ry={BIOME_BORDER_RADIUS}
              strokeWidth={BIOMES_POOL_STROKE_WIDTH}
            />

            <text x={box.x + BIOMES_POOL_OFFSET_X + BIOME_SIZE / 2} y={box.y + BIOMES_POOL_OFFSET_Y + BIOME_SIZE / 2}>
              {biomesPool.length}
            </text>
          </g>

          <g className={styles.shadowHitBoxes}>
            <rect
              x={box.x}
              y={box.y}
              width={(BIOME_SIZE + BIOMES_POOL_GRID_GAP) * (BIOMES_POOL_COLUMNS_COUNT + 1) + BIOMES_POOL_GRID_GAP}
              height={
                (BIOME_SIZE + BIOMES_POOL_GRID_GAP) * Math.ceil(grid.biomesPool.size / BIOMES_POOL_COLUMNS_COUNT) +
                BIOMES_POOL_GRID_GAP
              }
              fill="transparent"
            />
          </g>

          <g className={styles.biomesPool}>
            {Array.from(grid.biomesPool).map((biome, index) => {
              const row = Math.floor(index / BIOMES_POOL_COLUMNS_COUNT);
              const col = index % BIOMES_POOL_COLUMNS_COUNT;
              const biomeId = `${id}-${biome}`;
              const biomeRectProps = {
                width: BIOME_SIZE,
                height: BIOME_SIZE,
                rx: BIOME_BORDER_RADIUS,
                ry: BIOME_BORDER_RADIUS,
              };
              const clickable = allowedBiomesToToggle?.includes(biome) && onToggleBiomeInPool;

              return (
                <svg
                  key={biome}
                  className={clsx(styles.biome, {
                    [styles.active]: biomesPool.includes(biome),
                    [styles.clickable]: clickable,
                  })}
                  viewBox={`0 0 ${BIOME_SIZE} ${BIOME_SIZE}`}
                  width={BIOME_SIZE}
                  height={BIOME_SIZE}
                  x={box.x + col * (BIOME_SIZE + BIOMES_POOL_GRID_GAP) + BIOMES_GRID_OFFSET_X}
                  y={box.y + row * (BIOME_SIZE + BIOMES_POOL_GRID_GAP) + BIOMES_GRID_OFFSET_Y}
                >
                  <defs>
                    <image
                      id={`${biomeId}-image`}
                      href={BIOME_IMAGES[biome].src}
                      width={BIOME_SIZE}
                      height={BIOME_SIZE}
                      stroke="#fff"
                    />

                    <clipPath id={`${biomeId}-clipPath`}>
                      <rect {...biomeRectProps} />
                    </clipPath>
                  </defs>

                  <use
                    href={`#${biomeId}-image`}
                    clipPath={`url(#${biomeId}-clipPath)`}
                    onClick={
                      clickable
                        ? () => {
                            onToggleBiomeInPool({ x, y }, biome);
                          }
                        : undefined
                    }
                  />

                  <rect className={styles.stroke} fill="none" {...biomeRectProps} />
                </svg>
              );
            })}
          </g>
        </g>
      )}
    </g>
  );
};
