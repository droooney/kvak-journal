import { isDefined } from '@/common/utils/is';

export function getCssSizeValue<Value extends number | string | null | undefined>(
  value: Value,
): Value extends null | undefined ? undefined : string {
  // @ts-ignore
  return isDefined(value) ? (typeof value === 'number' ? `${value}px` : value) : undefined;
}
