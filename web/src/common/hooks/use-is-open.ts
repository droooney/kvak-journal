import { useMemo } from 'react';

import { useBoolean } from '@/common/hooks/use-boolean';

export type UseIsOpen = {
  isOpen: boolean;
  componentProps: {
    open: boolean;
    isControlledByUrl: boolean;
    onClose: () => void;
  };
  open: () => void;
  close: () => void;
  setValue: (value: boolean) => void;
};

export const useIsOpen = (initialIsOpen = false): UseIsOpen => {
  const { value, setTrue, setFalse, setValue } = useBoolean(initialIsOpen);

  return useMemo(
    () => ({
      isOpen: value,
      open: setTrue,
      close: setFalse,
      setValue,
      componentProps: {
        open: value,
        isControlledByUrl: false,
        onClose: setFalse,
      },
    }),
    [setFalse, setTrue, setValue, value],
  );
};
