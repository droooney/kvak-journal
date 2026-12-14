import { MessagePort, Worker } from 'node:worker_threads';

import { asyncGeneratorFromCallback } from 'utilities/asyncGenerator';

export type TypedWorker<ParentMessage, ChildMessage> = Omit<Worker, 'on' | 'postMessage'> & {
  on(event: 'message', listener: (message: ChildMessage) => void): void;
  on(event: 'messageerror', listener: (error: Error) => void): void;
  on(event: 'online', listener: () => void): void;
  on(event: 'error', listener: (error: Error) => void): void;
  postMessage(data: ParentMessage): void;
};

export type TypedParentPort<ParentMessage, ChildMessage> = Omit<MessagePort, 'on' | 'postMessage'> & {
  on(event: 'message', listener: (message: ParentMessage) => void): void;
  on(event: 'messageerror', listener: (error: Error) => void): void;
  postMessage(data: ChildMessage): void;
};

export async function waitForWorkerOnline(worker: TypedWorker<any, any>) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();

  try {
    worker.on('online', resolve);
    worker.on('error', reject);

    await promise;
  } finally {
    worker.off('online', resolve);
    worker.off('error', reject);
  }

  await promise;
}

export async function waitForMessage<T>(source: TypedWorker<any, T> | TypedParentPort<T, any>): Promise<T> {
  const { promise, resolve, reject } = Promise.withResolvers<T>();

  try {
    source.on('message', resolve);
    source.on('messageerror', reject);

    await promise;
  } finally {
    source.off('message', resolve);
    source.off('messageerror', reject);
  }

  return promise;
}

export async function* listerForMessages<T>(source: TypedWorker<any, T> | TypedParentPort<T, any>): AsyncGenerator<T> {
  yield* asyncGeneratorFromCallback<T>((flush) => {
    const listener = (message: T) => {
      flush({
        value: message,
        done: false,
      });
    };

    source.on('message', listener);

    return () => {
      source.off('message', listener);
    };
  });
}
