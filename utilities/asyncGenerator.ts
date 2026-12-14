export async function* asyncGeneratorWithIndex<T>(generator: AsyncGenerator<T>): AsyncGenerator<{
  value: T;
  index: number;
}> {
  let index = 0;

  for await (const value of generator) {
    yield {
      value,
      index: index++,
    };
  }
}

export async function* combineAsyncGenerators<T>(iterable: Iterable<AsyncGenerator<T>>): AsyncGenerator<T> {
  const asyncGenerators = Array.from(iterable, (o) => o[Symbol.asyncIterator]());

  yield* asyncGeneratorFromCallback((flush) => {
    let generatorsLeft = asyncGenerators.length;

    for (const generator of asyncGenerators) {
      (async () => {
        for await (const value of generator) {
          flush({
            value,
            done: false,
          });
        }

        if (!--generatorsLeft) {
          flush({
            value: undefined,
            done: true,
          });
        }
      })();
    }
  });
}

export async function* asyncGeneratorFromCallback<T>(
  callback: (flush: (result: IteratorResult<T> | AsyncGenerator<T>) => void) => (() => unknown) | undefined,
): AsyncGenerator<T> {
  const results: IteratorResult<T>[] = [];
  const errors: unknown[] = [];
  const childAsyncGenerators = new Set<AsyncGenerator<T>>();
  const consumers: {
    resolve: (value: IteratorResult<T>) => void;
    reject: (error: unknown) => void;
  }[] = [];

  const clear = callback((result) => {
    if (Symbol.asyncIterator in result) {
      childAsyncGenerators.add(result);

      (async () => {
        try {
          for await (const value of result) {
            const consumer = consumers.shift();
            const result: IteratorResult<T> = {
              value,
              done: false,
            };

            if (consumer) {
              consumer.resolve(result);
            } else {
              results.push(result);
            }
          }
        } catch (err) {
          const consumer = consumers.shift();

          if (consumer) {
            consumer.reject(err);
          } else {
            errors.push(err);
          }
        }
      })();
    } else {
      const consumer = consumers.shift();

      if (consumer) {
        consumer.resolve(result);
      } else {
        results.push(result);
      }
    }
  });

  try {
    while (true) {
      const lastError = errors.shift();

      if (lastError) {
        throw lastError;
      }

      const lastResult = results.shift();

      if (lastResult) {
        if (lastResult.done) {
          return lastResult.value;
        }

        yield lastResult.value;
      } else {
        const { promise, resolve, reject } = Promise.withResolvers<IteratorResult<T>>();

        consumers.push({
          resolve,
          reject,
        });

        const result = await promise;

        if (result.done) {
          return result.value;
        }

        yield result.value;
      }
    }
  } finally {
    clear?.();
  }
}

export async function waitForAsyncGenerator(asyncGenerator: AsyncGenerator): Promise<void> {
  for await (const _value of asyncGenerator) {
  }
}
