import clsx from 'clsx';
import { ComponentProps, FC } from 'react';

import styles from './Flex.module.scss';

export type FlexProps = ComponentProps<'div'> & {
  inline?: boolean;
  direction?: 'row' | 'rowReverse' | 'column' | 'columnReverse';
  justifyContent?: 'center' | 'flexStart' | 'flexEnd' | 'spaceBetween';
  alignItems?: 'center' | 'flexStart' | 'flexEnd' | 'stretch' | 'baseline';
  gap?: number;
  wrap?: 'wrap' | 'nowrap';
  childMinSize?: '0' | 'unset';
};

export const Flex: FC<FlexProps> = (props) => {
  const {
    className,
    children,
    inline,
    direction = 'row',
    justifyContent,
    alignItems,
    gap,
    wrap,
    childMinSize = '0',
    style,
    ...restProps
  } = props;

  return (
    <div
      className={clsx(
        styles.root,
        { [styles.inline]: inline },
        styles[`direction_${direction}`],
        justifyContent ? styles[`justifyContent_${justifyContent}`] : '',
        alignItems ? styles[`alignItems_${alignItems}`] : '',
        wrap ? styles[`wrap_${wrap}`] : '',
        childMinSize !== 'unset' && styles[`childMinSize_${childMinSize}`],
        className,
      )}
      style={{
        ...style,
        gap: typeof gap === 'number' ? gap * 4 : undefined,
      }}
      {...restProps}
    >
      {children}
    </div>
  );
};
