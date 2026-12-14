import cp, { ExecOptions } from 'node:child_process';

import { Dayjs } from 'dayjs';
import CustomError, { ErrorCode } from 'utilities/CustomError';
import { prepareErrorForLogging } from 'utilities/error';

export type Task = () => unknown;

export function runMain(main: Task): void {
  (async () => {
    await main();
  })().catch((err) => {
    console.log(prepareErrorForLogging(err));

    process.exit(1);
  });
}

export function runTask(task: Task): void {
  (async () => {
    await task();
  })().catch((err) => {
    console.log(prepareErrorForLogging(err));
  });
}

export function scheduleTask(date: Dayjs | Date | number, task: Task): () => void {
  const ms = date.valueOf() - Date.now();

  if (ms < 0) {
    return () => {};
  }

  const timeout = setTimeout(() => {
    runTask(task);
  }, ms);

  return () => {
    clearTimeout(timeout);
  };
}

export async function exec(command: string, options?: ExecOptions): Promise<string> {
  return new Promise((resolve, reject) => {
    cp.exec(
      command,
      {
        cwd: process.cwd(),
        ...options,
      },
      (error, stdout, stderr) => {
        if (!error) {
          return resolve(String(stdout));
        }

        reject(
          new CustomError(ErrorCode.COMMAND_ERROR, 'Ошибка выполнения команды', {
            cause: error,
            message: `Ошибка выполнения команды ${JSON.stringify(command)}: ${stderr}`,
          }),
        );
      },
    );
  });
}
