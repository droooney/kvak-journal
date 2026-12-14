import { PointerEvent as ReactPointerEvent, TouchEvent as ReactTouchEvent } from 'react';

import { MaybeFalsy } from '@/common/types/common';
import { isDefined } from '@/common/utils/is';

type Unsubscribe = () => void;

const SCROLLABLE_VALUES = ['auto', 'scroll'];

export function getWindow(): Window | null {
  return typeof window === 'undefined' ? null : window;
}

export function getDocument(): Document | null {
  return typeof document === 'undefined' ? null : document;
}

export function addEventListener<Element extends Window, Map extends WindowEventMap, Event extends keyof Map>(
  element: Element,
  event: Event,
  listener: (event: Map[Event]) => unknown,
  options?: boolean | AddEventListenerOptions,
): Unsubscribe;
export function addEventListener<Element extends Document, Map extends DocumentEventMap, Event extends keyof Map>(
  element: Element,
  event: Event,
  listener: (event: Map[Event]) => unknown,
  options?: boolean | AddEventListenerOptions,
): Unsubscribe;
export function addEventListener<Element extends HTMLElement, Map extends HTMLElementEventMap, Event extends keyof Map>(
  element: Element,
  event: Event,
  listener: (event: Map[Event]) => unknown,
  options?: boolean | AddEventListenerOptions,
): Unsubscribe;

export function addEventListener<
  Element extends Window | Document | HTMLElement,
  Map extends WindowEventMap | DocumentEventMap | HTMLElementEventMap,
  Event extends keyof Map & string,
>(
  element: Element,
  event: Event,
  listener: (event: Map[Event]) => unknown,
  options?: boolean | AddEventListenerOptions,
): Unsubscribe {
  // @ts-ignore
  element.addEventListener(event, listener, options);

  return () => {
    // @ts-ignore
    element.removeEventListener(event, listener, options);
  };
}

export function addResizeListener(element: Element, listener: ResizeObserverCallback): Unsubscribe {
  const observer = new ResizeObserver(listener);

  observer.observe(element);

  return () => {
    observer.disconnect();
  };
}

export function combineUnsubscribes(unsubscribes: MaybeFalsy<Unsubscribe>[]): Unsubscribe {
  return () => {
    unsubscribes.forEach((unsubscribe) => {
      if (unsubscribe) {
        unsubscribe();
      }
    });
  };
}

export function isInsideDialog(): boolean {
  return isDefined(document.activeElement?.closest('dialog'));
}

export function getEventClientPoint(event: PointerEvent | ReactPointerEvent | TouchEvent | ReactTouchEvent): {
  x: number;
  y: number;
} {
  const eventOrTouch = 'touches' in event ? event.changedTouches[0] : event;

  return {
    x: eventOrTouch.clientX,
    y: eventOrTouch.clientY,
  };
}

export function isInsideScrollableElement(event: WheelEvent, direction: 'x' | 'y' = 'y'): boolean {
  let element = event.target;

  while (element instanceof Element) {
    if (
      element instanceof HTMLElement &&
      (direction === 'y' ? element.scrollHeight !== element.clientHeight : element.scrollWidth !== element.clientWidth)
    ) {
      const style = window.getComputedStyle(element);

      if (SCROLLABLE_VALUES.includes(direction === 'y' ? style.overflowY : style.overflowX)) {
        return true;
      }
    }

    element = element.parentElement;
  }

  return false;
}
