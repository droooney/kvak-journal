'use client';

import clsx from 'clsx';
import { ChangeEvent, FC, KeyboardEvent, ReactNode, useCallback } from 'react';

import styles from './Checkbox.module.scss';

import { Text } from '@/app/components/Text';
import { useSfx } from '@/app/hooks/use-sfx';
import { CheckIcon } from '@/common/components/icons/CheckIcon';
import { WithClassName } from '@/common/types/react';
import { isDefined } from '@/common/utils/is';

export type CheckboxProps = WithClassName & {
  inputId?: string;
  inputName?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  label?: ReactNode;
  onChange?: (newValue: boolean, event: KeyboardEvent | ChangeEvent<HTMLInputElement>) => unknown;
};

export const Checkbox: FC<CheckboxProps> = (props) => {
  const { className, inputId, inputName, checked, defaultChecked, disabled, label, onChange } = props;

  const tap2Sfx = useSfx('tap2');

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      tap2Sfx.play();

      onChange?.(e.target.checked, e);
    },
    [onChange, tap2Sfx],
  );

  const handleToggle = useCallback(
    (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || !isDefined(checked)) {
        return;
      }

      tap2Sfx.play();

      onChange?.(!checked, e);
    },
    [checked, onChange, tap2Sfx],
  );

  return (
    <label className={clsx(styles.root, { [styles.disabled]: disabled }, className)}>
      <input
        className={styles.input}
        id={inputId}
        name={inputName}
        type="checkbox"
        disabled={disabled}
        checked={checked}
        defaultChecked={defaultChecked}
        onChange={handleChange}
      />

      <div className={styles.checkboxContainer}>
        <div className={styles.checkbox} tabIndex={0} onKeyDown={handleToggle}>
          {checked && <CheckIcon className={styles.icon} />}
        </div>
      </div>

      {label && <Text className={styles.label}>{label}</Text>}
    </label>
  );
};
