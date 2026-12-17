import clsx from 'clsx';
import { Children, FC, ReactNode } from 'react';

import styles from './DialogActions.module.scss';

import { Grid } from '@/common/components/Grid';
import { WithClassName } from '@/common/types/react';

type DialogActionsProps = WithClassName & {
  direction?: 'row' | 'column';
  children: ReactNode;
};

export const DialogActions: FC<DialogActionsProps> = (props) => {
  const { className, direction = 'row', children } = props;

  const realChildren = Children.toArray(children);

  return (
    <Grid
      className={clsx(styles.root, styles[`direction_${direction}`], className)}
      gap={2}
      style={{
        '--actions-count': realChildren.length,
      }}
    >
      {realChildren}
    </Grid>
  );
};
