import clsx from 'clsx';
import { ReactNode } from 'react';

import styles from './OptionsSlider.module.scss';

import { Text } from '@/app/components/Text';
import { useSfx } from '@/app/hooks/use-sfx';
import { Flex } from '@/common/components/Flex';
import { ChevronLeftIcon } from '@/common/components/icons/ChevronLeftIcon';
import { ChevronRightIcon } from '@/common/components/icons/ChevronRightIcon';
import { WithClassName } from '@/common/types/react';

export type Option<Value> = {
  value: Value;
  label: ReactNode;
};

type OptionsSliderProps<Value> = WithClassName & {
  options: Option<Value>[];
  value: NoInfer<Value>;
  onChange: (value: NoInfer<Value>) => void;
};

export const OptionsSlider = <Value extends string | number>(props: OptionsSliderProps<Value>) => {
  const { className, options, value, onChange } = props;

  const tap2Sfx = useSfx('tap2');

  const valueIndex = options.findIndex((option) => option.value === value);
  const prevValue = valueIndex === -1 ? null : options.at((valueIndex - 1 + options.length) % options.length);
  const nextValue = valueIndex === -1 ? null : options.at((valueIndex + 1) % options.length);

  return (
    <Flex className={clsx(styles.root, className)} gap={1} alignItems="center" justifyContent="spaceBetween">
      <ChevronLeftIcon
        hoverColor="var(--text-muted)"
        onClick={
          prevValue
            ? () => {
                tap2Sfx.play();

                onChange(prevValue.value);
              }
            : undefined
        }
      />

      <Text type="r4">{valueIndex === -1 ? null : options.at(valueIndex)?.label}</Text>

      <ChevronRightIcon
        hoverColor="var(--text-muted)"
        onClick={
          nextValue
            ? () => {
                tap2Sfx.play();

                onChange(nextValue.value);
              }
            : undefined
        }
      />
    </Flex>
  );
};
