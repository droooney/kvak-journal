import invert from 'lodash/invert';
import isEqual from 'lodash/isEqual';
import mapValues from 'lodash/mapValues';
import lodashOmit from 'lodash/omit';
import lodashPick from 'lodash/pick';
import pickBy from 'lodash/pickBy';

import { Defined } from '@/common/types/common';
import { isArray } from '@/common/utils/is';

export const mapObject: <T extends object, Mapped extends Partial<Record<keyof T, unknown>>>(
  object: T,
  callback: <K extends keyof T>(value: T[K], key: K) => Mapped[K],
) => Mapped = mapValues;

/**
 * Функция принимает объект и функцию, которая для каждого значения объекта возвращает Promise.
 * Все Promise выполняются параллельно и в результате возвращается объект,
 * содержащий результаты выполнения всех Promise.
 * Ключи результирующего объекта совпадают с ключами исходного объекта.
 *
 * @example
 * const numbers = { a: 1, b: 2, c: 3 };
 * const doubleAsync = async (n: number) => {
 *   await delay(n * SECOND):
 *
 *   return n * 2
 * }
 *
 * const result = await mapValuesPromises(numbers, doubleAsync);
 * // result = { a: 2, b: 4, c: 6 } через 3 секунды
 */
export async function mapValuesPromises<T extends Record<string, any>, R>(
  obj: T,
  getPromise: (value: T[keyof T]) => Promise<R>,
): Promise<Record<keyof T, R>> {
  const entries = Object.entries(obj) as [keyof T, T[keyof T]][];

  const results = await Promise.all(entries.map(([, value]) => getPromise(value)));

  return entries.reduce(
    (acc, [key], index) => {
      acc[key] = results[index];

      return acc;
    },
    {} as Record<keyof T, R>,
  );
}

export const invertObject = invert as <O extends { [K in number | string]: number | string }>(
  object: O,
) => {
  [K in keyof O as O[K]]: K;
};

export function joinPath(path: (string | number)[]): string {
  return path.join('.');
}

export function splitPath(path: string): string[] {
  return path.split('.');
}

type RecordType<T> = string extends keyof T ? { nested: T[string] } : void;

// TODO: add support for tuples
export type Path<O> = O extends readonly (infer V)[]
  ? `${number}` | `${number}.${Path<V>}`
  : O extends object
    ? {
        [K in Exclude<keyof O & string, 'prototype'>]: `${K}` | `${K}.${Path<O[K]>}`;
      }[Exclude<keyof O & string, 'prototype'>]
    : never;

// TODO: add support for tuples
export type ArbitraryPath<O> = O extends readonly (infer V)[]
  ? '*' | `*.${ArbitraryPath<V>}`
  : RecordType<O> extends { nested: infer N }
    ? '*' | `*.${ArbitraryPath<N>}`
    : O extends object
      ? {
          [K in Exclude<keyof O & string, 'prototype'>]: `${K}` | `${K}.${ArbitraryPath<O[K]>}`;
        }[Exclude<keyof O & string, 'prototype'>]
      : never;

// TODO: add support for tuples
type PropertyType<O, P extends string> =
  O extends Defined<readonly (infer V)[]>
    ? P extends `${number}`
      ? V
      : never
    : RecordType<O> extends { nested: infer N }
      ? N
      : P extends keyof Defined<O>
        ? Defined<O>[P]
        : never;

// TODO: add support for tuples
type ArbitraryPropertyType<O, P extends string> =
  O extends Defined<readonly (infer V)[]>
    ? P extends '*'
      ? V
      : never
    : RecordType<O> extends { nested: infer N }
      ? P extends '*'
        ? N
        : never
      : P extends keyof Defined<O>
        ? Defined<O>[P]
        : never;

export type TypeByPath<O, P extends string> = P extends `${infer Head}.${infer Tail}`
  ? TypeByPath<PropertyType<O, Head>, Tail>
  : PropertyType<O, P>;

export type TypeByArbitraryPath<O, P extends string> = P extends `${infer Head}.${infer Tail}`
  ? TypeByArbitraryPath<ArbitraryPropertyType<O, Head>, Tail>
  : ArbitraryPropertyType<O, P>;

export const NOT_FOUND = Symbol('NOT_FOUND');

export type NotFound = typeof NOT_FOUND;

export function getValueAtPath<O, P extends Path<O>>(object: O, path: P): TypeByPath<O, P> | NotFound {
  let value: unknown = object;

  for (const key of splitPath(path)) {
    if (typeof value !== 'object' || !value || !(key in value)) {
      return NOT_FOUND;
    }

    value = value[key as keyof typeof value];
  }

  return value as never;
}

export function setValueAtPath<O, P extends Path<O>>(
  object: O,
  path: P,
  value: TypeByPath<O, P> | ((value: TypeByPath<O, P>) => TypeByPath<O, P>),
): O {
  const [head, ...tail] = splitPath(path);

  const getNestedValue = (object: unknown) => {
    return tail.length > 0
      ? setValueAtPath(object, joinPath(tail) as never, value as never)
      : typeof value === 'function'
        ? (value as any)(object)
        : value;
  };

  if (isArray(object)) {
    const index = parseInt(head);

    if (!(index in object)) {
      return object;
    }

    return [...object.slice(0, index), getNestedValue(object[index]), ...object.slice(index + 1)] as O;
  }

  if (!object || typeof object !== 'object' || (!(head in object) && tail.length > 0)) {
    return object;
  }

  return {
    ...object,
    [head]: getNestedValue(object[head as keyof typeof object]),
  };
}

export function anyPathMatchesArbitraryPath(path: string, arbitraryKeysPath: string): boolean {
  const split = splitPath(path);
  const arbitraryIndexesSplit = splitPath(arbitraryKeysPath);

  if (split.length !== arbitraryIndexesSplit.length) {
    return false;
  }

  return split.every((part, index) => {
    const arbitraryPart = arbitraryIndexesSplit[index];

    return part === arbitraryPart || arbitraryPart === '*';
  });
}

export function isShallowEqual(object1: object, object2: object): boolean {
  for (const key in object1) {
    if (!(key in object2) || object1[key as keyof typeof object1] !== object2[key as keyof typeof object2]) {
      return false;
    }
  }

  for (const key in object2) {
    if (!(key in object1) || object1[key as keyof typeof object1] !== object2[key as keyof typeof object2]) {
      return false;
    }
  }

  return true;
}

export function diff<T extends object>(
  updated: T,
  original: NoInfer<{
    [K in keyof T]?: T[K] | null;
  }>,
): Partial<T> {
  return pickBy(updated, (value, key) => !isEqual(value, original[key as keyof T]));
}

export const pick: <T extends object, U extends readonly (keyof T)[]>(object: T, keys: U) => Pick<T, U[number]> =
  lodashPick;

export const omit: <T extends object, U extends readonly (keyof T)[]>(object: T, keys: U) => Omit<T, U[number]> =
  lodashOmit;

export const keys: <T extends object>(object: T) => (keyof T)[] = Object.keys;

export const entries: <T extends object>(object: T) => [keyof T, T[keyof T]][] = Object.entries;

export function isKeyOf<T extends object>(object: T, key: unknown): key is keyof T {
  return (typeof key === 'string' || typeof key === 'number' || typeof key === 'symbol') && key in object;
}

export function objectForEach<T extends object>(
  object: T,
  callback: <K extends keyof T>(value: T[K], key: K) => unknown,
): void {
  for (const key in object) {
    callback(object[key as keyof T], key as keyof T);
  }
}
