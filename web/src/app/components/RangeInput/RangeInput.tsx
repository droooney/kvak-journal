import clsx from 'clsx';
import { FC, PointerEvent as ReactPointerEvent, useRef } from 'react';

import styles from './RangeInput.module.scss';

import { Text } from '@/app/components/Text';
import { useSfx } from '@/app/hooks/use-sfx';
import { useGlobalListener } from '@/common/hooks/use-global-listener';
import { useWindowSelectionController } from '@/common/hooks/use-window-selection-controller';
import { WithClassName } from '@/common/types/react';
import { getEventClientPoint, getWindow } from '@/common/utils/dom';

type RangeInputProps = WithClassName & {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => unknown;
};

export const RangeInput: FC<RangeInputProps> = (props) => {
  const { className, value, min, max, step, onChange } = props;

  const scaleRef = useRef<HTMLDivElement | null>(null);
  const pointerDownRef = useRef(false);

  const windowSelectionController = useWindowSelectionController();

  const tap2Sfx = useSfx('tap2');

  const handlePointerMove = (e: PointerEvent | TouchEvent | ReactPointerEvent) => {
    if (!pointerDownRef.current) {
      return;
    }

    const scaleBox = scaleRef.current?.getBoundingClientRect();

    if (!scaleBox) {
      return;
    }

    const adjustedClientX = Math.max(scaleBox.x, Math.min(scaleBox.x + scaleBox.width, getEventClientPoint(e).x));
    const relativeValue = (adjustedClientX - scaleBox.x) / scaleBox.width;
    const newValue = min + relativeValue * (max - min);
    const remainder = newValue % step;

    if (remainder === 0) {
      onChange(newValue);
    } else {
      const prevStepValue = Math.max(min, newValue - remainder);
      const nextStepValue = Math.min(max, newValue + (step - remainder));

      onChange(newValue - prevStepValue < nextStepValue - newValue ? prevStepValue : nextStepValue);
    }
  };

  useGlobalListener('pointermove', getWindow(), handlePointerMove);
  useGlobalListener('touchmove', getWindow(), handlePointerMove);
  useGlobalListener('pointerup', getWindow(), () => {
    if (!pointerDownRef.current) {
      return;
    }

    tap2Sfx.play();

    pointerDownRef.current = false;

    windowSelectionController.unfreeze();
  });
  useGlobalListener('touchend', getWindow(), (e) => {
    if (!pointerDownRef.current || e.touches.length !== 0) {
      return;
    }

    tap2Sfx.play();

    pointerDownRef.current = false;

    windowSelectionController.unfreeze();
  });

  return (
    <div
      className={clsx(styles.root, className)}
      style={{
        '--range-relative-value': (value - min) / (max - min),
      }}
    >
      <div
        ref={scaleRef}
        className={styles.scale}
        onPointerDown={(e) => {
          pointerDownRef.current = true;

          windowSelectionController.freeze();

          handlePointerMove(e);
        }}
      />

      <Text className={styles.value} type="r4">
        {value}
      </Text>
    </div>
  );
};
