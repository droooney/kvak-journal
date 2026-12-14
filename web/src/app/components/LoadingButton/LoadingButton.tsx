import { FC } from 'react';

import styles from './LoadingButton.module.scss';

import { Button, ButtonProps } from '@/app/components/Button';
import { OneVisible } from '@/common/components/OneVisible';
import { Spinner } from '@/common/components/Spinner';

export type LoadingButtonProps = ButtonProps & {
  isLoading: boolean;
};

export const LoadingButton: FC<LoadingButtonProps> = (props) => {
  const { isLoading, variant, iconLeft, children, onClick, ...buttonProps } = props;

  return (
    <Button
      variant={variant}
      iconLeft={isLoading && iconLeft ? <Spinner /> : iconLeft}
      onClick={isLoading ? undefined : onClick}
      {...buttonProps}
    >
      {iconLeft ? (
        children
      ) : (
        <OneVisible
          activeItem={isLoading ? 'spinner' : 'children'}
          alignItems="center"
          justifyItems="center"
          items={{
            spinner: {
              className: styles.spinnerContainer,
              content: <Spinner />,
            },
            children: {
              content: children,
            },
          }}
        />
      )}
    </Button>
  );
};
