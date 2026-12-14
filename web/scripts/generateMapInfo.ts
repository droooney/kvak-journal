import path from 'node:path';

import { XMLParser } from 'fast-xml-parser';
import fs from 'fs-extra';
import { SETS_IN_ZONES } from 'shared/constants/game';
import { Xml } from 'shared/types/xml';
import { traverseXml } from 'shared/utils/game/xml';

const generatedDir = path.resolve('./src/generated');

await fs.ensureDir(path.resolve('./src/generated'));

const mapSvg = await fs.readFile(path.resolve('./src/images/Map.svg'), 'utf8');

const parser = new XMLParser({
  ignoreAttributes: false,
  preserveOrder: true,
});

const parsedXml = Xml.parse(parser.parse(mapSvg));

const zonesInfo: {
  mapPath: string;
  setsCoordinates: {
    x: number;
    y: number;
  }[];
}[] = [];

traverseXml(parsedXml, (element, type) => {
  if (type === 'path') {
    zonesInfo.push({
      mapPath: element[':@']?.['@_d'] ?? '',
      setsCoordinates: [],
    });
  } else if (type === 'circle') {
    const zone = zonesInfo.find((zone, zoneIndex) => zone.setsCoordinates.length < (SETS_IN_ZONES[zoneIndex + 1] ?? 0));

    zone?.setsCoordinates.push({
      x: Number(element[':@']?.['@_cx']),
      y: Number(element[':@']?.['@_cy']),
    });
  }
});

const generatedMapInfoCode = `export const IMAGE_ZONES_INFO = ${JSON.stringify(zonesInfo, null, 2)};
`;

await fs.writeFile(path.resolve(generatedDir, 'mapInfo.ts'), generatedMapInfoCode);
