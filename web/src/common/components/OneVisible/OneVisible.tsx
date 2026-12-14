import clsx from 'clsx';
import map from 'lodash/map';
import { ReactNode } from 'react';

import styles from './OneVisible.module.scss';

import { Grid, GridProps } from '@/common/components/Grid';
import { WithClassName } from '@/common/types/react';

export type Item = WithClassName & {
  alignSelf?: 'start' | 'center' | 'end' | 'stretch';
  justifySelf?: 'start' | 'center' | 'end' | 'stretch';
  content: ReactNode;
};

type OneVisibleProps<ItemKey extends string> = WithClassName &
  Pick<GridProps, 'alignItems' | 'justifyItems'> & {
    activeItem: NoInfer<ItemKey>;
    items: Record<ItemKey, Item>;
  };

/**
 * @description Показывает один из элементов (activeItem) из items. Остальные скрываются с помощью opacity, занимая место,
 * чтобы при смене показываемого элемента не происходило смещения позиции элементов
 */
export const OneVisible = <ItemKey extends string>(props: OneVisibleProps<ItemKey>) => {
  const { className, activeItem, alignItems, justifyItems, items } = props;

  return (
    <Grid className={className} alignItems={alignItems} justifyItems={justifyItems}>
      {map(items, (item, key) => (
        <div
          key={key}
          className={clsx(styles.item, { [styles.active]: key === activeItem }, item.className)}
          style={{
            alignSelf: item.alignSelf,
            justifySelf: item.alignSelf,
          }}
        >
          {item.content}
        </div>
      ))}
    </Grid>
  );
};
