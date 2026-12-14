import colors from 'colors/safe';
import fs from 'fs-extra';
import { asyncGeneratorWithIndex } from 'shared/utils/asyncGenerator';
import { getMapsDirectory, parseMap, saveSolution, saveSolutions } from 'shared/utils/game/gridFiles';
import { Solver } from 'shared/utils/game/solver/Solver';
import { Threading } from 'shared/utils/game/solver/Threading';

const files = await fs.readdir(getMapsDirectory());

const LONG_LEVELS = [
  '4x5x2', // 26s
  '5x8x3', // 1m 12s
  '6x6x3', // 1m 39s
  '6x7x3', // 28s
  '6x8x2', // 52s
  '6x9x2', // 25s
  '6x10x2', // 29s
  '6x10x3', // 1m 9s
];

console.time('Solve all maps');

const threading = new Threading();

await threading.init();

for (const name of files) {
  const grid = await parseMap(name);

  if (LONG_LEVELS.includes(name)) {
    continue;
  }

  console.log();
  console.log(colors.red(name));

  const solver = new Solver(grid);

  await saveSolutions(name, []);

  for await (const { value: solution, index } of asyncGeneratorWithIndex(solver.solve({ threading }))) {
    await saveSolution(name, solution, index);
  }
}

await threading.terminate();

console.timeEnd('Solve all maps');
