import colors from 'colors/safe';
import fs from 'fs-extra';
import times from 'lodash/times';
import { LEVELS_IN_SET, SETS_IN_ZONES } from 'shared/constants/game';
import { Grid } from 'shared/types/game';
import { getMapsDirectory, parseMap } from 'shared/utils/game/gridFiles';
import { Solver } from 'shared/utils/game/solver/Solver';

const files = await fs.readdir(getMapsDirectory());

type Level = {
  number: number;
  difficulty: number;
};

type LevelsSet = {
  number: number;
  levels: Level[];
};

type LevelsZone = {
  number: number;
  sets: LevelsSet[];
};

const zones: LevelsZone[] = [];
let levelCount = 0;

for (const name of files) {
  let grid: Grid;
  let solution: Grid;

  try {
    [grid, solution] = await Promise.all([parseMap(name), parseMap(name, true)]);
  } catch {
    continue;
  }

  const solutionSolver = new Solver(solution);

  if (!solutionSolver.prepareForSolutionCheck()) {
    throw new Error(`${grid.zone}x${grid.set}x${grid.level}: Solution not filled`);
  }

  const errors = Array.from(solutionSolver.validateGrid());

  if (errors.length) {
    console.log(errors);

    throw new Error(`${grid.zone}x${grid.set}x${grid.level}: Error in solution`);
  }

  let zone = zones.find((zone) => zone.number === grid.zone);

  if (!zone) {
    zone = {
      number: grid.zone,
      sets: [],
    };

    zones.push(zone);
  }

  let set = zone.sets.find((set) => set.number === grid.set);

  if (!set) {
    set = {
      number: grid.set,
      levels: [],
    };

    zone.sets.push(set);
  }

  const level = set.levels.find((level) => level.number === grid.level);

  if (level) {
    continue;
  }

  set.levels.push({
    difficulty: grid.difficulty,
    number: grid.level,
  });
  set.levels.sort((a, b) => a.number - b.number);

  levelCount++;
}

for (const zone of zones) {
  console.log(colors.red(`Zone ${zone.number}`));

  zone.sets.sort(({ number: number1 }, { number: number2 }) => number1 - number2);

  const maxSetString = `${colors.green(`Set ${SETS_IN_ZONES[zone.number] ?? 0}`)}: `;

  for (const set of zone.sets) {
    const levelsString = colors.bold(
      times(LEVELS_IN_SET, (index) => {
        const level = set.levels.find(({ number }) => number === index + 1);

        return level ? colors.blue(String(level.difficulty)) : colors.magenta('?');
      }).join(' / '),
    );

    console.log(`  ${`${colors.green(`Set ${set.number}`)}: `.padEnd(maxSetString.length, ' ')}${levelsString}`);
  }
}

console.log();
console.log(`Level count: ${colors.blue(String(levelCount))}`);
