import clsx from 'clsx';
import { ComponentProps, FC, ReactNode } from 'react';

import styles from './Button.module.scss';

import { useSfx } from '@/app/hooks/use-sfx';

export type ButtonProps = ComponentProps<'button'> & {
  variant?: 'primary' | 'outlined';
  size?: 'small' | 'medium';
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  withClickSfx?: boolean;
};

export const Button: FC<ButtonProps> = (props) => {
  const {
    className,
    variant = 'primary',
    size = 'medium',
    iconLeft,
    iconRight,
    withClickSfx = true,
    children,
    onClick,
    ...buttonProps
  } = props;

  const tap2Sfx = useSfx('tap2');

  return (
    <button
      className={clsx(styles.root, styles[`variant_${variant}`], styles[`size_${size}`], className)}
      onClick={(e) => {
        onClick?.(e);

        if (withClickSfx) {
          tap2Sfx.play();
        }
      }}
      {...buttonProps}
    >
      {iconLeft}
      {children}
      {iconRight}
    </button>
  );
};
