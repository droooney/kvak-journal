import path from 'node:path';

import colors from 'colors/safe';
import { config, parse } from 'dotenv';
import fs from 'fs-extra';

export function importEnv(directory: string = path.resolve('.')): void {
  config({
    path: path.resolve(directory, '.env'),
  });

  Object.keys(parse(fs.readFileSync(path.resolve(directory, '.example.env')))).forEach((key) => {
    if (!process.env[key]) {
      console.error(`${colors.blue(colors.bold(key))} env variable not set`);

      process.exit(1);
    }
  });
}
