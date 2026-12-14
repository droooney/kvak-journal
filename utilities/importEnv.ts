import path from 'node:path';

import colors from 'colors/safe';
import { config, parse } from 'dotenv';
import fs from 'fs-extra';

config({
  path: path.resolve('.env'),
});

Object.keys(parse(fs.readFileSync(path.resolve('.example.env')))).forEach((key) => {
  if (!process.env[key]) {
    console.error(`${colors.blue(colors.bold(key))} env variable not set`);

    process.exit(1);
  }
});
