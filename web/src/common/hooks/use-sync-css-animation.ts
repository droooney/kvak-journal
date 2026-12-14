import { useRef } from 'react';

import { useGlobalListener } from '@/common/hooks/use-global-listener';
import { getDocument } from '@/common/utils/dom';
import { isDefined } from '@/common/utils/is';

export type UseSyncCssAnimationOptions = {
  animationName: string | string[];
  elementMatches?: (element: Element) => boolean;
};

/**
 * Хук синхронизирует все css анимации в документе с названием animationName.
 * Можно передать опциональную функцию elementMatches для фильтрации элементов, которые надо синхронизировать.
 */
export function useSyncCssAnimation(options: UseSyncCssAnimationOptions): void {
  const { animationName, elementMatches = () => true } = options;

  const firstStartTimeRef = useRef<CSSNumberish | null>(null);

  const matchesAnimationName = (name: string) =>
    typeof animationName === 'string' ? name === animationName : animationName.includes(name);

  const listener = (event: AnimationEvent) => {
    if (!(event.target instanceof Element) || !elementMatches(event.target)) {
      return;
    }

    event.target.getAnimations().forEach((animation) => {
      if (!(animation instanceof CSSAnimation) || !matchesAnimationName(animation.animationName)) {
        return;
      }

      if (isDefined(firstStartTimeRef.current)) {
        animation.startTime = firstStartTimeRef.current;
      } else {
        firstStartTimeRef.current = animation.startTime;
      }
    });
  };

  useGlobalListener('animationstart', getDocument(), listener);
  useGlobalListener('animationiteration', getDocument(), listener);
}
