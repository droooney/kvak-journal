import { FC, useLayoutEffect, useRef } from 'react';

import { WithClassName } from '@/common/types/react';
import { addEventListener, combineUnsubscribes } from '@/common/utils/dom';

type CustomColorInputProps = WithClassName & {
  color: string;
  onInput?: (color: string) => unknown;
  onChange?: (color: string) => unknown;
};

export const CustomColorInput: FC<CustomColorInputProps> = (props) => {
  const { className, color, onInput, onChange } = props;

  const inputRef = useRef<HTMLInputElement | null>(null);

  useLayoutEffect(() => {
    const input = inputRef.current;

    if (!input) {
      return;
    }

    return combineUnsubscribes([
      addEventListener(input, 'input', () => {
        onInput?.(input.value);
      }),
      addEventListener(input, 'change', () => {
        onChange?.(input.value);
      }),
    ]);
  }, [onChange, onInput]);

  return <input ref={inputRef} className={className} type="color" defaultValue={color} />;
};
