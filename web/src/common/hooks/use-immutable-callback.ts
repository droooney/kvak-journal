import { useCallback, useRef } from 'react';

export function useImmutableCallback<Func extends (...props: any[]) => any>(callback: Func): Func {
  const connectedRef = useRef(callback);

  connectedRef.current = callback;

  // eslint-disable-next-line react-hooks/use-memo
  return useCallback(((...args: any[]) => connectedRef.current(...args)) as any, []);
}
