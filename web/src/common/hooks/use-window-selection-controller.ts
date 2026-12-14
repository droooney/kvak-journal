import times from 'lodash/times';
import { useCallback, useRef } from 'react';

import { useGlobalListener } from '@/common/hooks/use-global-listener';
import { getDocument } from '@/common/utils/dom';

export type UseWindowSelectionController = {
  freeze: () => void;
  unfreeze: () => void;
};

export function useWindowSelectionController(): UseWindowSelectionController {
  const isFrozenRef = useRef(false);
  const savedRangesRef = useRef<Range[]>([]);

  useGlobalListener('selectionchange', getDocument(), (e) => {
    if (isFrozenRef.current) {
      window.getSelection()?.removeAllRanges();
    }
  });

  return {
    freeze: useCallback(() => {
      const selection = window.getSelection();

      isFrozenRef.current = true;
      savedRangesRef.current = selection ? times(selection.rangeCount, (index) => selection.getRangeAt(index)) : [];
    }, []),
    unfreeze: useCallback(() => {
      if (!isFrozenRef.current) {
        return;
      }

      isFrozenRef.current = false;

      const selection = window.getSelection();

      savedRangesRef.current.forEach((range) => {
        selection?.addRange(range);
      });
    }, []),
  };
}
