import { useState } from 'react';

import { useGlobalListener } from '@/common/hooks/use-global-listener';
import { useMediaQuery } from '@/common/hooks/use-media-query';
import { getDocument } from '@/common/utils/dom';

export type FullscreenInfo = {
  isSupported: boolean;
  isEnabled: boolean;
  isBrowserFullscreen: boolean;
  element: Element | null;
};

export function useFullscreenInfo(): FullscreenInfo {
  const [fullscreenElement, setFullscreenElement] = useState(getDocument()?.fullscreenElement ?? null);

  const isEnabled = useMediaQuery('(display-mode: fullscreen)');

  useGlobalListener('fullscreenchange', getDocument(), () => {
    setFullscreenElement(document.fullscreenElement);
  });

  return {
    isSupported: getDocument()?.fullscreenEnabled ?? false,
    isEnabled,
    isBrowserFullscreen: isEnabled && !fullscreenElement,
    element: fullscreenElement,
  };
}
