import times from 'lodash/times';
import { Grid } from 'types/animalGame';
import { asyncGeneratorFromCallback, combineAsyncGenerators } from 'utilities/asyncGenerator';
import { Assumption, SolveContext, Solver, SolverCopy } from 'utilities/game/solver/Solver';
import { ChildMessage, ParentMessage } from 'utilities/game/solver/worker';
import { listerForMessages, TypedParentPort, TypedWorker } from 'utilities/workers';

export type ExecuteThreadedAssumptionOptions = {
  solver: Solver;
  context: SolveContext;
  assumption: Assumption;
  isLastAssumption: boolean;
};

export type ExecuteAssumptionsOptions = {
  solver: Solver;
  context: SolveContext;
  assumptions: Assumption[];
};

export class Threading {
  static async create(): Promise<Threading> {
    const threading = new Threading();

    await threading.init();

    return threading;
  }

  isMainThread = true;
  isThreadingSupported = false;
  workers = new Map<number, TypedWorker<ParentMessage, ChildMessage>>();
  freeWorkers: TypedWorker<ParentMessage, ChildMessage>[] = [];
  workerRequestQueue: ((value: TypedWorker<ParentMessage, ChildMessage>) => void)[] = [];

  async *executeAssumption(options: ExecuteThreadedAssumptionOptions): AsyncGenerator<Grid> {
    const { solver, context, assumption, isLastAssumption } = options;

    async function* solveInThisThread(this: Threading): AsyncGenerator<Grid> {
      const assumptionActions = solver.executeAssumption(assumption);

      if (!assumptionActions) {
        return;
      }

      yield* solver.solveInternal(context);

      solver.revertActions(assumptionActions);
    }

    if (typeof window !== 'undefined' || !this.isThreadingSupported) {
      yield* solveInThisThread.call(this);

      return;
    }

    const assumptionActions = solver.executeAssumption(assumption);

    if (!assumptionActions) {
      return;
    }

    const solverCopy = structuredClone(solver.copy());

    solver.revertActions(assumptionActions);

    if (!this.isMainThread) {
      const { parentPort: workerParentPort } = await import('worker_threads');
      const parentPort: TypedParentPort<ParentMessage, ChildMessage> | null = workerParentPort;

      if (!parentPort) {
        return;
      }

      if (isLastAssumption) {
        yield* solveInThisThread.call(this);

        return;
      }

      parentPort.postMessage({
        type: 'delegate',
        solver: solverCopy,
      });

      return;
    }

    const delegateToWorker = async function* (
      this: Threading,
      options: {
        worker: TypedWorker<ParentMessage, ChildMessage>;
        solver: SolverCopy;
        onWaitForDelegation?: () => void;
        onDelegation?: () => void;
        onStartJob?: (worker: TypedWorker<ParentMessage, ChildMessage>) => void;
        onFinishJob?: (worker: TypedWorker<ParentMessage, ChildMessage>) => void;
      },
    ): AsyncGenerator<Grid> {
      yield* asyncGeneratorFromCallback((flush) => {
        const { worker, solver, onWaitForDelegation, onDelegation, onStartJob, onFinishJob } = options;

        worker.postMessage({
          type: 'solve',
          solver,
        });

        let jobsCount = 0;
        let waitingForDelegationCount = 0;

        const handleWaitForDelegation = () => {
          onWaitForDelegation?.();

          waitingForDelegationCount++;
        };

        const handleDelegation = () => {
          onDelegation?.();

          waitingForDelegationCount--;
        };

        const handleStartJob = (startedWorker: TypedWorker<ParentMessage, ChildMessage>) => {
          onStartJob?.(startedWorker);

          jobsCount++;
        };

        const handleFinishJob = (finishedWorker: TypedWorker<ParentMessage, ChildMessage>) => {
          jobsCount--;

          if (jobsCount === 0 && waitingForDelegationCount === 0) {
            flush({
              value: undefined,
              done: true,
            });
          }

          onFinishJob?.(finishedWorker);
        };

        (async () => {
          handleStartJob(worker);

          for await (const message of listerForMessages(worker)) {
            if (message.type === 'solution') {
              flush({
                value: message.solution,
                done: false,
              });

              continue;
            }

            if (message.type === 'delegate') {
              (async () => {
                handleWaitForDelegation();

                const freeWorker = await this.waitForFreeWorker();

                handleDelegation();

                flush(
                  delegateToWorker.call(this, {
                    worker: freeWorker,
                    solver: message.solver,
                    onWaitForDelegation: handleWaitForDelegation,
                    onDelegation: handleDelegation,
                    onStartJob: handleStartJob,
                    onFinishJob: handleFinishJob,
                  }),
                );
              })().catch((err) => {
                console.log('Sub generator error', err);
              });

              continue;
            }

            if (message.type === 'free') {
              break;
            }
          }

          const workerRequest = this.workerRequestQueue.shift();

          if (workerRequest) {
            workerRequest(worker);
          } else {
            this.freeWorkers.push(worker);
          }

          handleFinishJob(worker);
        })();
      });
    };

    const freeWorker = await this.waitForFreeWorker();

    yield* delegateToWorker.call(this, {
      worker: freeWorker,
      solver: solverCopy,
    });
  }

  async *getSolutions(options: ExecuteAssumptionsOptions): AsyncGenerator<Grid> {
    const { solver, context, assumptions } = options;

    if (!this.isThreadingSupported) {
      for (const [assumptionIndex, assumption] of assumptions.entries()) {
        yield* this.executeAssumption({
          solver,
          context,
          assumption,
          isLastAssumption: assumptionIndex === assumptions.length - 1,
        });
      }

      return;
    }

    yield* combineAsyncGenerators(
      assumptions.entries().map(([assumptionIndex, assumption]) =>
        context.threading.executeAssumption({
          solver,
          context,
          assumption,
          isLastAssumption: assumptionIndex === assumptions.length - 1,
        }),
      ),
    );
  }

  async init(): Promise<void> {
    if (typeof window !== 'undefined') {
      return;
    }

    const [{ isMainThread, Worker }, { availableParallelism }, path, { fileURLToPath }] = await Promise.all([
      import('worker_threads'),
      import('os'),
      import('path'),
      import('url'),
    ]);

    const threadsCount = availableParallelism();

    this.isMainThread = isMainThread;
    this.isThreadingSupported = threadsCount > 1;

    if (isMainThread && this.isThreadingSupported) {
      times(threadsCount - 1, () => {
        const worker: TypedWorker<ParentMessage, ChildMessage> = new Worker(
          path.resolve(import.meta.dirname ?? fileURLToPath(path.dirname(import.meta.url)), './setupWorker.ts'),
        );

        worker.on('error', (err) => {
          console.log('worker error', err);
        });

        worker.on('messageerror', (err) => {
          console.log('worker message error', err);
        });

        this.workers.set(worker.threadId, worker);
        this.freeWorkers.push(worker);
      });

      await Promise.all(
        this.workers.values().map(async (worker) => {
          for await (const message of listerForMessages(worker)) {
            if (message.type === 'ready') {
              break;
            }
          }
        }),
      );
    }
  }

  async terminate(): Promise<void> {
    await Promise.all(this.workers.values().map((worker) => worker.terminate()));
  }

  async waitForFreeWorker(): Promise<TypedWorker<ParentMessage, ChildMessage>> {
    const freeWorker = this.freeWorkers.pop();

    if (freeWorker) {
      return freeWorker;
    }

    const { promise, resolve } = Promise.withResolvers<TypedWorker<ParentMessage, ChildMessage>>();

    this.workerRequestQueue.push(resolve);

    return promise;
  }
}
