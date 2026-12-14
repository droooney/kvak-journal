export type UseTransformValueOptions<T, U> = {
  value: T;
  setValue: (value: T) => unknown;
  transform: (value: NoInfer<T>) => U;
  inverseTransform: (value: NoInfer<U>) => NoInfer<T>;
};

export function useTransformValue<T, U>(
  options: UseTransformValueOptions<T, U>,
): [U, (value: U | ((prevValue: U) => U)) => void] {
  const { value, setValue, transform, inverseTransform } = options;

  const transformedValue = transform(value);

  return [
    transformedValue,
    (newValue) => {
      setValue(
        inverseTransform(
          typeof newValue === 'function' ? (newValue as (prevValue: U) => U)(transformedValue) : newValue,
        ),
      );
    },
  ];
}
