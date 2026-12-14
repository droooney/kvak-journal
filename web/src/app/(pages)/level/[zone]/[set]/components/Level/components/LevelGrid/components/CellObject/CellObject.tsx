import clsx from 'clsx';
import { FC } from 'react';
import { ObjectType } from 'shared/types/game';

import styles from './CellObject.module.scss';

import { CELL_SIZE, OBJECT_SHADOW_ID } from '@/app/(pages)/level/[zone]/[set]/components/Level/constants';
import { OBJECT_IMAGES } from '@/app/constants/images';
import { WithClassName } from '@/common/types/react';

type CellObjectProps = WithClassName & {
  x: number;
  y: number;
  objectType: ObjectType;
};

export const CellObject: FC<CellObjectProps> = (props) => {
  const { className, x, y, objectType } = props;

  return (
    <svg
      className={clsx(styles.root, className)}
      x={x * CELL_SIZE}
      y={y * CELL_SIZE}
      width={CELL_SIZE}
      height={CELL_SIZE}
      viewBox={`0 0 ${CELL_SIZE} ${CELL_SIZE}`}
    >
      <image
        href={OBJECT_IMAGES[objectType].src}
        width={CELL_SIZE}
        height={CELL_SIZE}
        filter={`url(#${OBJECT_SHADOW_ID})`}
      />
    </svg>
  );
};
