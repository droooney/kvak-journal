import clsx from 'clsx';
import { ComponentProps, FC, ReactNode } from 'react';

import styles from './Text.module.scss';

import { Color } from '@/app/types/theme';
import { getColorCssValue } from '@/app/utils/theme';

export type TextProps = Omit<ComponentProps<'span'>, 'color'> & {
  type?: `h${2 | 3 | 4 | 5}` | `r${1 | 2 | 3 | 4 | 5}`;
  align?: 'left' | 'center' | 'right';
  whiteSpace?: 'normal' | 'pre' | 'preWrap' | 'nowrap';
  transform?: 'none' | 'capitalize' | 'lowercase' | 'uppercase';
  fontStyle?: 'italic';
  color?: Color;
  lineCount?: number;
  ellipsis?: boolean;
  isMono?: boolean;
  children: ReactNode;
};

export const Text: FC<TextProps> = (props) => {
  const {
    className,
    ref,
    type,
    align,
    whiteSpace,
    transform,
    fontStyle,
    color,
    lineCount,
    ellipsis: propsEllipsis,
    isMono,
    style,
    ...typographyProps
  } = props;

  const ellipsis = propsEllipsis ?? typeof lineCount === 'number';
  const colorCssValue = getColorCssValue(color);

  return (
    <span
      className={clsx(
        styles.root,
        styles[`type_${type}`],
        align && styles[`align_${align}`],
        whiteSpace && styles[`whiteSpace_${whiteSpace}`],
        transform && styles[`transform_${transform}`],
        fontStyle && styles[`fontStyle_${fontStyle}`],
        {
          [styles.lineClamp]: typeof lineCount === 'number' && lineCount !== 1,
          [styles.oneLine]: lineCount === 1,
          [styles.withEllipsis]: ellipsis,
          [styles.isMono]: isMono,
        },
        className,
      )}
      ref={ref as never}
      style={{
        '--line-clamp': lineCount,
        color: colorCssValue,
        ...style,
      }}
      {...typographyProps}
    />
  );
};
