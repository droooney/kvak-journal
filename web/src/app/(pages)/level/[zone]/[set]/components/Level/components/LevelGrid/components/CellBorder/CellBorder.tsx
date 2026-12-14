import { FC } from 'react';

import { CELL_SIZE } from '@/app/(pages)/level/[zone]/[set]/components/Level/constants';
import {
  LevelBorder,
  LevelBorderType,
  LevelCellBorderVariant,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/types';
import { getBorderLineId } from '@/app/(pages)/level/[zone]/[set]/components/Level/utils/level';
import { WithClassName } from '@/common/types/react';

export type CellBorderProps = WithClassName & {
  border: LevelBorder;
  variant: LevelCellBorderVariant;
};

const STROKE_BASE_SIZE = 4;
const STROKE_DASHES = 15;
const STROKE_MAP: Record<LevelCellBorderVariant, string> = {
  dashed: 'light-dark(#ccc, #444)',
  hover: '#888',
  solid: 'light-dark(#000, #fff)',
};

export const CellBorder: FC<CellBorderProps> = (props) => {
  const {
    className,
    border,
    border: { type, y, x },
    variant,
  } = props;

  const isHorizontal = type === LevelBorderType.enum.horizontal;
  const isSolid = variant !== 'dashed';

  const emptyStrokeDashSize = (CELL_SIZE - STROKE_BASE_SIZE * STROKE_DASHES) / STROKE_DASHES;

  return (
    <line
      className={className}
      id={`${getBorderLineId(border)}-${variant}`}
      x1={x * CELL_SIZE}
      y1={y * CELL_SIZE}
      x2={isHorizontal ? (x + 1) * CELL_SIZE : x * CELL_SIZE}
      y2={isHorizontal ? y * CELL_SIZE : (y + 1) * CELL_SIZE}
      stroke={STROKE_MAP[variant]}
      strokeDasharray={
        isSolid ? `${STROKE_BASE_SIZE + emptyStrokeDashSize} 0` : `${STROKE_BASE_SIZE} ${emptyStrokeDashSize}`
      }
      strokeDashoffset={isSolid ? STROKE_BASE_SIZE : STROKE_BASE_SIZE / 2}
      strokeLinecap="square"
      strokeWidth={isSolid ? 3 : 1}
    />
  );
};
