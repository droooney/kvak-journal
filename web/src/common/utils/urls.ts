import { forEach } from 'lodash';

import { isArray, isDefined } from '@/common/utils/is';

export type SearchParams = Partial<Record<string, string | string[]>>;

export type SetSearchParams = Partial<Record<string, string | string[] | number | null>>;

export function normalizeSearchParams(params: SetSearchParams): SearchParams {
  const searchParams: SearchParams = {};

  for (const key in params) {
    const value = params[key];

    if (!isDefined(value)) {
      continue;
    }

    searchParams[key] = typeof value === 'number' ? String(value) : value;
  }

  return searchParams;
}

export function getSearchParams(searchParams: URLSearchParams): SearchParams {
  const params: SearchParams = {};

  for (const param of searchParams.keys()) {
    const values = searchParams.getAll(param);

    if (values.length) {
      params[param] = values.length === 1 ? values.at(0) : values;
    }
  }

  return params;
}

export function getStandardUrlSearchParams(params: SetSearchParams | null | undefined): URLSearchParams {
  const searchParams = new URLSearchParams();

  forEach(params, (value, key) => {
    if (!isDefined(value)) {
      return;
    }

    (isArray(value) ? value : [value]).forEach((value) => {
      searchParams.append(key, String(value));
    });
  });

  return searchParams;
}

export function getUrl(base: string, params?: SetSearchParams): string {
  const searchParams = getStandardUrlSearchParams(params);

  const queryString = searchParams.toString();

  return `${base}${queryString ? `?${queryString}` : ''}`;
}

export function openUrlInNewTab(url: string): void {
  window.open(url, '_blank');
}
