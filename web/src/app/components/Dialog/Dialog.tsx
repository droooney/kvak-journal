'use client';

import clsx from 'clsx';
import { FC, ReactNode, useLayoutEffect, useRef, useState } from 'react';

import styles from './Dialog.module.scss';

import { Text } from '@/app/components/Text';
import { getColorCssValue } from '@/app/utils/theme';
import { Flex } from '@/common/components/Flex';
import { XIcon } from '@/common/components/icons/XIcon';
import { usePrevious } from '@/common/hooks/use-previous';
import { WithChildren, WithClassName } from '@/common/types/react';
import { getCssSizeValue } from '@/common/utils/css';

export type DialogProps = WithClassName &
  WithChildren & {
    open: boolean;
    title?: ReactNode;
    width?: number | string;
    height?: number | string;
    maxHeight?: number | string;
    onClose?: () => unknown;
  };

export const Dialog: FC<DialogProps> = (props) => {
  const { className, children, open, title, width, height, maxHeight, onClose } = props;

  const [content, setContent] = useState(open ? children : null);

  const rootRef = useRef<HTMLDialogElement | null>(null);

  const prevOpen = usePrevious(open, null);

  useLayoutEffect(() => {
    if (open) {
      setContent(children);
    }
  }, [children, open]);

  useLayoutEffect(() => {
    if (open) {
      rootRef.current?.showModal();
    } else {
      rootRef.current?.close();
    }
  }, [open]);

  useLayoutEffect(() => {
    const { activeElement } = document;

    if (
      (!open || prevOpen === null) &&
      activeElement?.closest('dialog') === rootRef.current &&
      (activeElement instanceof HTMLElement || activeElement instanceof SVGElement)
    ) {
      activeElement?.blur();
    }
  }, [open, prevOpen]);

  return (
    <dialog
      className={clsx(styles.root, className)}
      style={{
        '--dialog-width': getCssSizeValue(width),
        '--dialog-height': getCssSizeValue(height),
        '--dialog-max-height': getCssSizeValue(maxHeight),
      }}
      ref={rootRef}
      onClose={(e) => {
        if (e.target === e.currentTarget) {
          onClose?.();
        }
      }}
      onClick={(event) => {
        if (event.target === rootRef.current) {
          onClose?.();
        }
      }}
    >
      <Flex
        className={styles.container}
        direction="column"
        gap={6}
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget && e.propertyName === 'opacity' && !open) {
            setContent(null);
          }
        }}
      >
        {(title || onClose) && (
          <Flex className={styles.title} alignItems="center" justifyContent="spaceBetween" gap={4}>
            {title && <Text type="h2">{title}</Text>}

            {onClose && (
              <XIcon className={styles.closeIcon} hoverColor={getColorCssValue('muted')} onClick={() => onClose()} />
            )}
          </Flex>
        )}

        <Flex className={styles.content} direction="column" data-dialog-content>
          {content}
        </Flex>
      </Flex>
    </dialog>
  );
};
