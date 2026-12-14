import Cookies from 'js-cookie';
import { useCallback, useLayoutEffect, useState } from 'react';
import { ZodType } from 'zod';

import { UseLocalStorageValue } from '@/common/hooks/use-local-storage-value';
import { getWindow } from '@/common/utils/dom';

export type UseCookieOptions<T, DefaultT extends T | null, Lazy extends boolean | undefined> = {
  name: string;
  schema: ZodType<T>;
  lazy?: Lazy;
  onChange?: (newValue: CurrentValue<T, DefaultT>, oldValue: CurrentValue<T, DefaultT>) => void;
} & (DefaultT extends T ? { defaultValue: DefaultT } : { defaultValue?: DefaultT });

export type CurrentValue<T, DefaultT extends T | null> = DefaultT extends T ? T : T | null;

export type SetValue<T, DefaultT extends T | null> = (
  value: T | ((currentValue: CurrentValue<T, DefaultT>) => T | null) | null,
) => void;

export type UseCookie<T, DefaultT extends T | null, Lazy extends boolean | undefined> = {
  value: [Lazy] extends [true] ? null : CurrentValue<T, DefaultT>;
  getValue: () => CurrentValue<T, DefaultT>;
  setValue: SetValue<T, DefaultT>;
  deleteValue: () => void;
};

export function useCookie<T extends string, DefaultT extends T | null, Lazy extends boolean | undefined>(
  options: UseCookieOptions<T, DefaultT, Lazy>,
): UseCookie<T, DefaultT, Lazy> {
  const { name, schema, defaultValue = null, lazy = false, onChange } = options;

  const parseValue = useCallback(
    (value: string | null) => {
      if (!value) {
        return defaultValue as CurrentValue<T, DefaultT>;
      }

      try {
        return schema.parse(value) as CurrentValue<T, DefaultT>;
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

    return parseValue(Cookies.get(name) ?? null);
  }, [defaultValue, name, parseValue]);

  const getRenderedValue = useCallback(() => {
    return lazy ? null : getValue();
  }, [getValue, lazy]);

  const [val, setVal] = useState(getRenderedValue);

  const deleteValue = useCallback(() => {
    Cookies.remove(name);
  }, [name]);

  const setValue = useCallback<UseLocalStorageValue<T, DefaultT, Lazy>['setValue']>(
    (value) => {
      const computedValue = typeof value === 'function' ? (value as (oldValue: T) => T)(getValue() as T) : value;

      if (computedValue === null) {
        return deleteValue();
      }

      const oldValue = getValue();

      if (oldValue === computedValue) {
        return;
      }

      Cookies.set(name, computedValue);
    },
    [deleteValue, getValue, name],
  );

  useLayoutEffect(() => {
    const listener = (e: CookieChangeEvent) => {
      if (e.changed.some((cookie) => cookie.name === name) || e.deleted.some((cookie) => cookie.name === name)) {
        setVal(getRenderedValue());
        onChange?.(getValue(), parseValue(Cookies.get(name) ?? null));
      }
    };

    cookieStore.addEventListener('change', listener);

    return () => {
      cookieStore.removeEventListener('change', listener);
    };
  }, [getRenderedValue, getValue, name, onChange, parseValue]);

  return {
    value: (lazy ? null : val) as any,
    getValue,
    setValue,
    deleteValue,
  };
}
