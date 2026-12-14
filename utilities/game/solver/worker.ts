import { parentPort as workerParentPort } from 'worker_threads';

import { Grid } from 'types/animalGame';
import { Solver, SolverCopy } from 'utilities/game/solver/Solver';
import { Threading } from 'utilities/game/solver/Threading';
import { TypedParentPort } from 'utilities/workers';

export type ParentSolveMessage = {
  type: 'solve';
  solver: SolverCopy;
};

export type ParentMessage = ParentSolveMessage;

export type ChildReadyMessage = {
  type: 'ready';
};

export type ChildSolutionMessage = {
  type: 'solution';
  solution: Grid;
};

export type ChildFreeMessage = {
  type: 'free';
};

export type ChildDelegateMessage = {
  type: 'delegate';
  solver: SolverCopy;
};

export type ChildMessage = ChildReadyMessage | ChildSolutionMessage | ChildFreeMessage | ChildDelegateMessage;

const parentPort: TypedParentPort<ParentMessage, ChildMessage> | null = workerParentPort;
const threading = new Threading();

await threading.init();

parentPort?.on('message', async (message) => {
  if (message.type === 'solve') {
    const solver = Solver.fromCopy(message.solver);

    for await (const solution of solver.solve({ threading })) {
      parentPort?.postMessage({
        type: 'solution',
        solution,
      });
    }

    parentPort?.postMessage({
      type: 'free',
    });
  }
});

parentPort?.postMessage({
  type: 'ready',
});
