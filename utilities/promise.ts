import sortBy from 'lodash/sortBy';
import { MaybePromise } from 'types/common';
import { isDefined } from 'utilities/is';

export async function delay(ms: number): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export async function timed<Result extends Exclude<unknown, null | undefined>>(
  ms: number,
  task: () => MaybePromise<Result>,
): Promise<Result | null> {
  const result = await Promise.race([(async () => task())(), delay(ms)]);

  return result ?? null;
}

export async function withRetries<Result>({
  retriesCount,
  timeout,
  task,
}: {
  retriesCount: number;
  timeout?: number;
  task: () => MaybePromise<Result>;
}): Promise<Result> {
  let error: unknown;

  for (let i = 0; i < retriesCount; i++) {
    if (i > 0 && isDefined(timeout)) {
      await delay(timeout);
    }

    try {
      return await task();
    } catch (err) {
      error = err;
    }
  }

  throw error;
}

type AsyncPoolItem<Result> = {
  job: AsyncJobWithPriority<Result>;
  onSuccess: (result: Result) => unknown;
  onError: (err: unknown) => unknown;
};

export type AsyncJob<Result> = () => Promise<Result>;

export type AsyncJobWithPriority<Result> = {
  priority: number;
  execute: AsyncJob<Result>;
};

export type AnyAsyncJob<Result> = AsyncJob<Result> | AsyncJobWithPriority<Result>;

export type AsyncJobPool = {
  addJob: <Result>(job: AnyAsyncJob<Result>) => Promise<Result>;
};

/**
 * @description Нужен для ситуаций, где нужно запустить несколько асинхронных действий параллельно,
 * но хочется ограничить одновременное количество одновременно запущенных действий
 */
export async function asyncJobPool<Result>({
  jobs,
  maxConcurrency,
}: {
  jobs: AnyAsyncJob<Result>[];
  maxConcurrency: number;
}): Promise<Result[]> {
  const runPool = new Set<symbol>();
  const waitingJobsQueue: AsyncPoolItem<Result>[] = [];

  const canAddJobToPool = () => {
    return runPool.size < maxConcurrency;
  };

  const runJob = (poolItem: AsyncPoolItem<Result>) => {
    const { job, onSuccess, onError } = poolItem;
    const runId = Symbol();

    runPool.add(runId);

    (async () => {
      try {
        const result = await job.execute();

        onSuccess(result);
      } catch (err) {
        onError(err);
      }

      runPool.delete(runId);

      if (canAddJobToPool()) {
        const maxPriority = Math.max(...waitingJobsQueue.map(({ job }) => job.priority));
        const maxPriorityJobIndex = waitingJobsQueue.findIndex(({ job }) => job.priority === maxPriority);

        if (maxPriorityJobIndex !== -1) {
          const job = waitingJobsQueue.splice(maxPriorityJobIndex, 1).at(0);

          if (job) {
            runJob(job);
          }
        }
      }
    })();

    runPool.add(runId);
  };

  const addJob = (job: AnyAsyncJob<Result>) => {
    return new Promise<Result>((resolve, reject) => {
      const poolItem: AsyncPoolItem<Result> = {
        job: typeof job === 'function' ? { priority: 0, execute: job } : job,
        onSuccess: resolve,
        onError: reject,
      };

      if (canAddJobToPool()) {
        runJob(poolItem);
      } else {
        waitingJobsQueue.push(poolItem);
      }
    });
  };

  return Promise.all(sortBy(jobs, (job) => (typeof job === 'function' ? 0 : job.priority)).map(addJob));
}
