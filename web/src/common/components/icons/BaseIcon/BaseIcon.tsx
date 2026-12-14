/* eslint-disable react-hooks/todo */
import clsx from 'clsx';
import { ComponentProps, EventHandler, FC, SyntheticEvent } from 'react';

import styles from './BaseIcon.module.scss';

import { getCssSizeValue } from '@/common/utils/css';

export type BaseIconOuterProps = Omit<
  ComponentProps<'svg'>,
  'ref' | 'width' | 'height' | 'viewBox' | 'color' | 'strokeLinecap' | 'strokeLinejoin' | 'children' | 'onClick'
> & {
  size?: number | string;
  color?: string;
  hoverColor?: string;
  onClick?: EventHandler<SyntheticEvent<SVGSVGElement>>;
};

type BaseIconProps = BaseIconOuterProps &
  Pick<ComponentProps<'svg'>, 'strokeLinecap' | 'strokeLinejoin' | 'viewBox' | 'children'> & {
    iconType?: 'fill' | 'stroke' | 'fillAndStroke' | 'none';
    originalSize?: number;
    width?: number;
    height?: number;
  };

export const DEFAULT_WIDTH = 24;
export const DEFAULT_HEIGHT = 24;

export const BaseIcon: FC<BaseIconProps> = (props) => {
  const {
    className,
    iconType = 'fill',
    originalSize,
    size,
    color,
    hoverColor,
    width = originalSize ?? DEFAULT_WIDTH,
    height = originalSize ?? DEFAULT_HEIGHT,
    viewBox,
    strokeWidth = iconType === 'stroke' || iconType === 'fillAndStroke' ? 1.5 : undefined,
    strokeLinecap = iconType === 'stroke' || iconType === 'fillAndStroke' ? 'round' : undefined,
    strokeLinejoin = iconType === 'stroke' || iconType === 'fillAndStroke' ? 'round' : undefined,
    children,
    onClick,
    ...restProps
  } = props;

  return (
    <svg
      className={clsx(
        styles.root,
        styles[`type_${iconType}`],
        {
          [styles.interactable]: props.hoverColor || onClick,
          [styles.clickable]: onClick,
        },
        className,
      )}
      style={{
        '--icon-size': getCssSizeValue(size),
        '--icon-color': color,
        '--icon-hover-color': hoverColor,
      }}
      width={width}
      height={height}
      tabIndex={onClick ? 0 : undefined}
      viewBox={viewBox ?? `0 0 ${width} ${height}`}
      strokeWidth={strokeWidth}
      strokeLinecap={strokeLinecap}
      strokeLinejoin={strokeLinejoin}
      onClick={onClick}
      onKeyDown={
        onClick &&
        ((e) => {
          if (e.key === 'Enter') {
            onClick(e);
          }
        })
      }
      {...restProps}
    >
      {children}
    </svg>
  );
};
