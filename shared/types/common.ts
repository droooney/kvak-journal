export type MaybePromise<T> = T | Promise<T>;

export type ArrayElement<T> = T extends readonly (infer U)[] ? U : never;

export type RequiredKeys<T, K extends keyof T> = T & Pick<Required<T>, K>;

export type OptionalKeys<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type Defined<T> = Exclude<T, null | undefined | void>;

export type Truthy<T> = Defined<Exclude<T, false | 0 | ''>>;

export type DeepPartial<T> = T extends object
  ? {
      [K in keyof T]?: DeepPartial<T[K]>;
    }
  : T;

export type Writeable<T> = {
  -readonly [P in keyof T]: T[P];
};

/**
 * Нужен, чтобы все поля объекта были выведены, когда наводишь на тип в IDE
 */
export type Prettify<T> = {
  [K in keyof T]: T[K];
} & {};

/**
 * Нужен, чтобы все поля объекта были выведены (во всю глубину), когда наводишь на тип в IDE
 */
export type DeepPrettify<T> = {
  [K in keyof T]: T[K] extends object ? DeepPrettify<T[K]> : T[K];
} & {};

export type IsNever<T> = [T] extends [never] ? true : false;

export type UnionToIntersection<U> = (U extends any ? (k: U) => void : never) extends (k: infer I) => void ? I : never;

export type MaybeFalsy<T> = T | null | undefined | false | 0 | '';

export type OneOrOther<T, U> =
  | Prettify<
      {
        [K in Exclude<keyof U, keyof T>]?: never;
      } & T
    >
  | Prettify<
      {
        [K in Exclude<keyof T, keyof U>]?: never;
      } & U
    >;
