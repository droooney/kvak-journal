import { useState } from 'react';

import { useGlobalListener } from '@/common/hooks/use-global-listener';
import { getDocument, getWindow } from '@/common/utils/dom';

export function useWindowFocus(): boolean {
  const hasFocus = () => getDocument()?.hasFocus() ?? false;

  const [isFocused, setIsFocused] = useState(hasFocus);

  useGlobalListener('focus', getWindow(), () => {
    setIsFocused(hasFocus);
  });

  useGlobalListener('blur', getWindow(), () => {
    setIsFocused(hasFocus);
  });

  return isFocused;
}
