import lodashGroupBy from 'lodash/groupBy';
import minBy from 'lodash/minBy';

import { ArrayElement } from '../types/common';

export function at<T>(array: T[], index: number): T | undefined {
  return index in array ? array[index] : undefined;
}

export type FilterTuple<T, F> = T extends [infer Head, ...infer Rest]
  ? Head extends F
    ? [Head, ...FilterTuple<Rest, F>]
    : FilterTuple<Rest, F>
  : [];

export function filterTuple<T extends unknown[], Filter extends (value: ArrayElement<T>) => unknown>(
  tuple: T,
  filter: Filter,
): Filter extends (value: ArrayElement<T>) => value is infer F & ArrayElement<T> ? FilterTuple<T, F> : T {
  return tuple.filter(filter as any) as any;
}

export function isIn<
  Value extends string | number | symbol | boolean | null | undefined,
  Values extends readonly Value[],
>(value: Value, values: Values): value is Values[number] {
  return (values as readonly unknown[]).includes(value);
}

export const groupBy: <T, G extends string>(array: T[], callback: (value: T) => G) => Partial<Record<G, T[]>> =
  lodashGroupBy;

export function toSpliced<T>(array: T[], start: number, deleteCount: number, ...items: T[]): T[] {
  const newArray = Array.from(array);

  newArray.splice(start, deleteCount, ...items);

  return newArray;
}

export function repeatArrays<T>(array: T[], count: number): T[] {
  const result: T[] = [];

  for (let i = 0; i < count; i++) {
    result.push(...array);
  }

  return result;
}

export function findClosest(values: number[], value: number): number | undefined {
  return minBy(values, (v) => Math.abs(v - value));
}

export function setArrayIndex<T>(
  array: T[],
  index: number,
  item: NoInfer<T> | ((currentValue: NoInfer<T>) => NoInfer<T>),
): T[] {
  if (!(index in array) && index !== array.length) {
    return array;
  }

  const currentItem = array[index];
  const newItem = typeof item === 'function' ? (item as (currentValue: NoInfer<T>) => NoInfer<T>)(array[index]) : item;

  if (currentItem === newItem) {
    return array;
  }

  return [...array.slice(0, index), newItem, ...array.slice(index + 1)];
}

export function deleteArrayIndex<T>(array: T[], index: number): T[] {
  if (!(index in array)) {
    return array;
  }

  return [...array.slice(0, index), ...array.slice(index + 1)];
}

export function pushArray<T>(array: T[], item: NoInfer<T>): T[] {
  return setArrayIndex(array, array.length, item);
}

export function findResultInArray<T, U>(
  array: T[],
  callback: (item: NoInfer<T>, index: number) => U | undefined,
): U | undefined {
  for (const [index, item] of array.entries()) {
    const result = callback(item, index);

    if (result !== undefined) {
      return result;
    }
  }
}

export function arraysContainSameItems<T>(array1: T[], array2: T[]): boolean {
  if (array1.length !== array2.length) {
    return false;
  }

  const array2Copy = [...array2];

  for (const item of array1) {
    const index = array2Copy.indexOf(item);

    if (index === -1) {
      return false;
    }

    array2Copy.splice(index, 1);
  }

  return true;
}
