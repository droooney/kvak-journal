import { search } from '@inquirer/prompts';
import fs from 'fs-extra';
import { asyncGeneratorWithIndex } from 'shared/utils/asyncGenerator';
import { getMapFilePath, getMapsDirectory, parseMap, saveSolution, saveSolutions } from 'shared/utils/game/gridFiles';
import { Solver } from 'shared/utils/game/solver/Solver';

const name = await search({
  message: 'Choose the map',
  source: async (input = '') => {
    const files = await fs.readdir(getMapsDirectory());

    input = input.toLowerCase();

    return files.filter((name) => name.toLowerCase().includes(input) || name.replace(/\D/g, '').includes(input));
  },
});

let abortController: AbortController | null = null;

const solve = async () => {
  try {
    abortController?.abort(new Error('New level data'));

    abortController = new AbortController();

    const grid = await parseMap(name);

    console.clear();
    console.log('Start solving');

    const solver = new Solver(grid);

    await saveSolutions(name, []);

    for await (const { value: solution, index } of asyncGeneratorWithIndex(solver.solve())) {
      await saveSolution(name, solution, index);
    }
  } catch (err) {
    console.log(err);
  }
};

fs.watchFile(getMapFilePath(name), solve);

await solve();
