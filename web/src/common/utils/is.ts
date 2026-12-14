import { Defined, Truthy } from '@/common/types/common';

export function isDefined<T>(value: T): value is Defined<T> {
  return value != null;
}

export const isTruthy: <T>(value: T) => value is Truthy<T> = Boolean as never;

export const isArray: (value: unknown) => value is readonly unknown[] = Array.isArray;

export function isArrayEvery<T, R extends T>(array: T[], check: (value: T) => value is R): array is R[] {
  return array.every(check);
}
