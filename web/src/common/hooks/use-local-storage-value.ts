import { useCallback, useState } from 'react';
import { ZodType } from 'zod';

import { useGlobalListener } from '@/common/hooks/use-global-listener';
import { getWindow } from '@/common/utils/dom';

export type UseLocalStorageValueOptions<T, DefaultT extends T | null, Lazy extends boolean | undefined> = {
  key: string;
  schema: ZodType<T>;
  lazy?: Lazy;
  onChange?: (newValue: CurrentValue<T, DefaultT>, oldValue: CurrentValue<T, DefaultT>) => void;
} & (DefaultT extends T ? { defaultValue: DefaultT } : { defaultValue?: DefaultT });

export type CurrentValue<T, DefaultT extends T | null> = DefaultT extends T ? T : T | null;

export type SetValue<T, DefaultT extends T | null> = (
  value: T | ((currentValue: CurrentValue<T, DefaultT>) => T | null) | null,
) => void;

export type UseLocalStorageValue<T, DefaultT extends T | null, Lazy extends boolean | undefined> = {
  value: [Lazy] extends [true] ? null : CurrentValue<T, DefaultT>;
  getValue: () => CurrentValue<T, DefaultT>;
  setValue: SetValue<T, DefaultT>;
  deleteValue: () => void;
};

export function useLocalStorageValue<T, DefaultT extends T | null, Lazy extends boolean | undefined>(
  options: UseLocalStorageValueOptions<T, DefaultT, Lazy>,
): UseLocalStorageValue<T, DefaultT, Lazy> {
  const { key, schema, defaultValue = null, lazy = false, onChange } = options;

  const parseValue = useCallback(
    (value: string | null) => {
      if (!value) {
        return defaultValue as CurrentValue<T, DefaultT>;
      }

      try {
        return schema.parse(JSON.parse(value)) as CurrentValue<T, DefaultT>;
      } catch {
        return defaultValue as CurrentValue<T, DefaultT>;
      }
    },
    [defaultValue, schema],
  );

  const getValue = useCallback<UseLocalStorageValue<T, DefaultT, Lazy>['getValue']>(() => {
    const window = getWindow();

    if (!window) {
      return defaultValue as CurrentValue<T, DefaultT>;
    }

    return parseValue(window.localStorage.getItem(key));
  }, [defaultValue, key, parseValue]);

  const getRenderedValue = useCallback(() => {
    return lazy ? null : getValue();
  }, [getValue, lazy]);

  const [val, setVal] = useState(getRenderedValue);

  const deleteValue = useCallback(() => {
    const oldValue = window.localStorage.getItem(key);

    localStorage.removeItem(key);

    window.dispatchEvent(
      new StorageEvent('storage', {
        key,
        newValue: null,
        oldValue,
      }),
    );
  }, [key]);

  const setValue = useCallback<UseLocalStorageValue<T, DefaultT, Lazy>['setValue']>(
    (value) => {
      const computedValue = typeof value === 'function' ? (value as (oldValue: T) => T)(getValue() as T) : value;

      if (computedValue === null) {
        return deleteValue();
      }

      const oldValue = window.localStorage.getItem(key);
      const newValue = JSON.stringify(computedValue);

      if (oldValue === newValue) {
        return;
      }

      localStorage.setItem(key, newValue);

      window.dispatchEvent(
        new StorageEvent('storage', {
          key,
          newValue,
          oldValue,
        }),
      );
    },
    [deleteValue, getValue, key],
  );

  useGlobalListener('storage', getWindow(), (e) => {
    if (e.key === key) {
      setVal(getRenderedValue());
      onChange?.(getValue(), parseValue(e.oldValue));
    }
  });

  return {
    value: (lazy ? null : val) as any,
    getValue,
    setValue,
    deleteValue,
  };
}
