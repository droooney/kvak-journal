import { ReactNode, RefCallback, RefObject } from 'react';

declare module 'react' {
  export interface CSSProperties {
    [variable: `--${string}`]: string | number | undefined;
  }
}

export type WithClassName = {
  className?: string;
};

export type WithChildren = {
  children?: ReactNode;
};

export type ReactSimpleNode = string | number | false | null | undefined | ReactSimpleNode[];

export type HtmlElementRef<T> = RefCallback<T> | RefObject<T | null> | null;

export type ValueRef<T> = ((value: T) => unknown) | RefObject<T> | null;
