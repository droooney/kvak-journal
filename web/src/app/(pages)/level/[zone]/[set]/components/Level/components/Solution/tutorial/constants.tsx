import { isEqual } from 'lodash';
import { BiomeType, ObjectType } from 'shared/types/game';

import { DEFAULT_COLORS } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/Solution/constants';
import {
  TutorialMapPolygonInteractiveElement,
  TutorialStep,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/components/Solution/tutorial/types';
import {
  getCellMapPolygon,
  isFilledWithWater,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/components/Solution/tutorial/utils';
import { LevelBorder, LevelCell, LevelState } from '@/app/(pages)/level/[zone]/[set]/components/Level/types';
import {
  areaContainsCells,
  getCellArea,
  getTopLeftCornerCell,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/utils/level';
import { drawBordersAroundArea } from '@/app/(pages)/level/[zone]/[set]/components/Level/utils/state';
import { RightMouseButtonIcon } from '@/common/components/icons/RightMouseButtonIcon';
import { isDefined } from '@/common/utils/is';

const ZEBRA_CELL: LevelCell = { x: 1, y: 3 };
const KVAK_CELL: LevelCell = { x: 0, y: 2 };
const ZEBRA_CELL_NEIGHBORS: LevelCell[] = [
  { x: 0, y: 3 },
  { x: 2, y: 3 },
  { x: 1, y: 2 },
];
const KVAK_AREA_CELLS_TO_SHEET: LevelCell[] = [
  { x: 0, y: 1 },
  { x: 1, y: 1 },
];
const FISH_CELLS: LevelCell[] = [
  { x: 2, y: 0 },
  { x: 2, y: 2 },
];
const KVAK_BIRD_BORDER: LevelBorder = {
  type: 'horizontal',
  x: 0,
  y: 1,
};
const LAST_KVAK_AREA_CELL: LevelCell = { x: 2, y: 1 };
const LOWER_BIRD_CELL: LevelCell = { x: 3, y: 3 };

const KVAKUSHA_GRID_LEFT_POSITION = {
  position: {
    x: '35%',
    y: '35%',
  },
  textBoxPosition: 'right-bottom',
} as const;

const KVAKUSHA_GRID_RIGHT_POSITION = {
  position: {
    x: '65%',
    y: '35%',
  },
  textBoxPosition: 'left-bottom',
} as const;

const KVAKUSHA_LEFT_PANEL_POSITION = {
  position: {
    x: 'calc(10% + 10px)',
    y: '70%',
  },
  textBoxPosition: 'top-middle',
} as const;

const ZEBRA_AND_NEIGHBOR_CELLS_POLYGON: TutorialMapPolygonInteractiveElement = {
  type: 'mapPolygon',
  points: [
    { x: 0, y: 3, outlineDirectionX: 'left', outlineDirectionY: 'up', rotation: 'clockwise' },
    { x: 1, y: 3, outlineDirectionX: 'left', outlineDirectionY: 'up', rotation: 'counterclockwise' },
    { x: 1, y: 2, outlineDirectionX: 'left', outlineDirectionY: 'up', rotation: 'clockwise' },
    { x: 2, y: 2, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'clockwise' },
    { x: 2, y: 3, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'counterclockwise' },
    { x: 3, y: 3, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'clockwise' },
    { x: 3, y: 4, outlineDirectionX: 'right', outlineDirectionY: 'down', rotation: 'clockwise' },
    { x: 0, y: 4, outlineDirectionX: 'left', outlineDirectionY: 'down', rotation: 'clockwise' },
  ],
  isFocused: true,
};

const KVAK_AREA_POLYGON: TutorialMapPolygonInteractiveElement = {
  type: 'mapPolygon',
  points: [
    { x: 0, y: 1, outlineDirectionX: 'left', outlineDirectionY: 'up', rotation: 'clockwise' },
    { x: 2, y: 1, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'clockwise' },
    { x: 2, y: 2, outlineDirectionX: 'right', outlineDirectionY: 'down', rotation: 'clockwise' },
    { x: 1, y: 2, outlineDirectionX: 'right', outlineDirectionY: 'down', rotation: 'counterclockwise' },
    { x: 1, y: 3, outlineDirectionX: 'right', outlineDirectionY: 'down', rotation: 'clockwise' },
    { x: 0, y: 3, outlineDirectionX: 'left', outlineDirectionY: 'down', rotation: 'clockwise' },
  ],
  isFocused: true,
};

const getZebraArea = (state: LevelState) =>
  getCellArea({
    cell: ZEBRA_CELL,
    state,
  });

const getKvakArea = (state: LevelState) =>
  getCellArea({
    cell: KVAK_CELL,
    state,
  });

const getZebraAreaWithNeighbors = (state: LevelState) => {
  const zebraArea = getZebraArea(state);

  return isDefined(zebraArea) && areaContainsCells(zebraArea, ZEBRA_CELL_NEIGHBORS) ? zebraArea : null;
};

const getZebraAreaBiomesPoolToEdit = (state: LevelState, biomeType: BiomeType) => {
  const zebraArea = getZebraArea(state);

  if (!zebraArea) {
    return [];
  }

  const topLeftCornerCell = getTopLeftCornerCell(zebraArea);

  if (!topLeftCornerCell) {
    return [];
  }

  return [
    {
      cell: topLeftCornerCell,
      biomes: [biomeType],
    },
  ];
};

export const TUTORIAL_STEPS: TutorialStep[] = [
  // Приветствие
  {
    kvakusha: {
      ...KVAKUSHA_GRID_RIGHT_POSITION,
      text: 'Это снова я, Квакуша! Я немного помогу тебе освоиться в правилах и управлении, чтобы дальше тебе было чуть проще!',
    },
  },

  // Объяснение блока уровней #1
  {
    kvakusha: {
      ...KVAKUSHA_GRID_LEFT_POSITION,
      text: 'Каждая зона состоит из 3 уровней. Чтобы пройти зону, нужно пройти все 3 уровня. Следующий уровень становится доступен только после прохождения текущего.',
    },
    activeElements: [
      {
        type: 'levels',
        isFocused: true,
        turnOffPulse: true,
      },
    ],
  },

  // Объяснение блока уровней #2
  {
    kvakusha: {
      ...KVAKUSHA_GRID_LEFT_POSITION,
      text: 'Звездами обозначена предполагаемая сложность уровня. Это субъективная оценка моего отца, сильно не обращай на нее внимания, ха-ха!',
    },
    activeElements: [
      {
        type: 'levels',
        isFocused: true,
        turnOffPulse: true,
      },
    ],
  },

  // Объяснение блока правил
  {
    kvakusha: {
      ...KVAKUSHA_GRID_LEFT_POSITION,
      text: 'В этой панели написаны правила областей и животных. Если какое-то из правил не будет выполнено, уровень не получится пройти.',
    },
    isDesktopOnly: true,
    activeElements: [
      {
        type: 'rules',
        isFocused: true,
        turnOffPulse: true,
      },
    ],
  },

  // Объяснение блока управления игрой
  {
    kvakusha: {
      ...KVAKUSHA_GRID_RIGHT_POSITION,
      text: 'В этой области располагаются все элементы управления игрой. О них я подробнее расскажу позже. А теперь давай приступим к раскраске поля!',
    },
    activeElements: [
      {
        type: 'buttons',
        isFocused: true,
        turnOffPulse: true,
      },
    ],
  },

  // Объяснение блока палитры
  {
    kvakusha: {
      ...KVAKUSHA_GRID_RIGHT_POSITION,
      text: 'Это — палитра типов областей, которыми нужно окрасить уровень.',
    },
    activeElements: [
      {
        type: 'biomes',
        isFocused: true,
        turnOffPulse: true,
      },
    ],
  },

  // Ждем выбора Воды
  {
    kvakusha: {
      ...KVAKUSHA_GRID_RIGHT_POSITION,
      text: (
        <>
          Выбери тип области <b>Вода</b> в панели с палитрой.
        </>
      ),
    },
    allowedFills: [
      {
        type: 'biome',
        biome: BiomeType.enum.Water,
      },
    ],
    activeElements: [
      {
        type: 'biome',
        biome: BiomeType.enum.Water,
        isFocused: true,
      },
    ],
    checkIsDone: ({ editMode, selectedFill }) =>
      editMode === 'draw' && selectedFill.type === 'biome' && selectedFill.biome === BiomeType.enum.Water,
  },

  // Объяснение автоматического выбора Кисти
  {
    kvakusha: {
      ...KVAKUSHA_GRID_RIGHT_POSITION,
      text: (
        <>
          Это автоматически выбрало инструмент <b>Кисть</b> для окраски областей. Теперь воспользуемся этим, чтобы
          покрасить клетки на игровом поле.
        </>
      ),
    },
    activeElements: [
      {
        type: 'editModeAction',
        mode: 'draw',
        isFocused: true,
        turnOffPulse: true,
      },
    ],
  },

  // Ждем, пока окрасят обеих Рыб в Воду
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Поскольку <b>Рыбы</b> могут обитать только в <b>Воде</b>, клетки с <b>Рыбой</b> обязаны быть <b>Водой</b>.
          Окрась выделенные клетки <b>Водой</b>. Для этого просто кликни по выбранным клеткам.
        </>
      ),
    },
    allowedEditModes: ['draw'],
    allowedFills: [
      {
        type: 'biome',
        biome: BiomeType.enum.Water,
      },
    ],
    allowedCellsToModify: FISH_CELLS,
    activeElements: ({ state }) => [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        type: 'objectRules',
        objectType: ObjectType.enum.Fish,
        isFocused: true,
        turnOffPulse: true,
      },
      ...FISH_CELLS.map((cell) => (isFilledWithWater(cell, state) ? null : getCellMapPolygon(cell))).filter(isDefined),
    ],
    checkIsDone: ({ state }) => FISH_CELLS.every((cell) => isFilledWithWater(cell, state)),
  },

  // Объяснение правил Зебры
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Превосходно! Теперь обрати внимание на эту <b>Зебру</b>. Как минимум 3 соседних клетки рядом с <b>Зеброй</b>{' '}
          обязаны быть в той же области, что и <b>Зебра</b>.
        </>
      ),
    },
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        type: 'objectRules',
        objectType: ObjectType.enum.Zebra,
        isFocused: true,
        turnOffPulse: true,
      },
      {
        ...getCellMapPolygon(ZEBRA_CELL),
        turnOffPulse: true,
      },
    ],
  },

  // Объяснение цветов областей
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Пока мы не знаем, какой это тип области, но знаем, что эти 4 клетки находятся в одной области. Для индикации
          этого можно использовать простые цвета в панели с палитрой.
        </>
      ),
    },
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        type: 'objectRules',
        objectType: ObjectType.enum.Zebra,
        isFocused: true,
        turnOffPulse: true,
      },
      {
        ...ZEBRA_AND_NEIGHBOR_CELLS_POLYGON,
        turnOffPulse: true,
      },
    ],
  },

  // Ждем выбора первого цвета
  {
    kvakusha: {
      ...KVAKUSHA_GRID_RIGHT_POSITION,
      text: (
        <>
          Выбери цвет в панели для окраски области с <b>Зеброй</b>.
        </>
      ),
    },
    allowedFills: [
      {
        type: 'color',
        color: DEFAULT_COLORS[0],
      },
    ],
    activeElements: [
      {
        type: 'rules',
      },
      {
        type: 'color',
        color: DEFAULT_COLORS[0],
        isFocused: true,
      },
      {
        type: 'objectRules',
        objectType: ObjectType.enum.Zebra,
        isFocused: true,
        turnOffPulse: true,
      },
    ],
    checkIsDone: ({ editMode, selectedFill }) =>
      editMode === 'draw' && selectedFill.type === 'color' && selectedFill.color === DEFAULT_COLORS[0],
  },

  // Ждем окраски Зебры и соседних клеток
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Прекрасно! Теперь покрась эти клетки этим цветом. Для этого нажми на одну из клеток и с зажатой клавишей мыши
          поочередно наведи на оставшиеся клетки.
        </>
      ),
    },
    allowedEditModes: ['draw'],
    allowedFills: [
      {
        type: 'color',
        color: DEFAULT_COLORS[0],
      },
    ],
    allowedCellsToModify: [ZEBRA_CELL, ...ZEBRA_CELL_NEIGHBORS],
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        type: 'objectRules',
        objectType: ObjectType.enum.Zebra,
        isFocused: true,
        turnOffPulse: true,
      },
      ZEBRA_AND_NEIGHBOR_CELLS_POLYGON,
    ],
    checkIsDone: ({ state }) => {
      const zebraArea = getZebraAreaWithNeighbors(state);

      return isDefined(zebraArea) && zebraArea.fill?.type === 'color';
    },
  },

  // Предисловие исключения
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: <>Великолепно! Теперь мы можем начать исключать различные типы области для этой области!</>,
    },
  },

  // Ждем исключения Воды из Зебры
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          <b>Зебра</b> не может обитать в <b>Воде</b>, поэтому мы можем ее исключить. Для этого наведи на отмеченную
          клетку, наведи на цифру в левом верхнем углу и кликни по <b>Воде</b> внутри, исключив ее из списка.
        </>
      ),
    },
    allowedBiomePoolsToEdit: ({ state }) => getZebraAreaBiomesPoolToEdit(state, BiomeType.enum.Water),
    activeElements: ({ state }) => {
      const zebraArea = getZebraArea(state);

      return [
        {
          type: 'grid',
        },
        {
          type: 'rules',
        },
        {
          type: 'objectRules',
          objectType: ObjectType.enum.Zebra,
          isFocused: true,
          turnOffPulse: true,
        },
        getCellMapPolygon((zebraArea && getTopLeftCornerCell(zebraArea)) ?? { x: 1, y: 3 }),
      ];
    },
    checkIsDone: ({ state }) => {
      const zebraArea = getZebraArea(state);

      return isDefined(zebraArea?.biomesPool) && !zebraArea.biomesPool.includes(BiomeType.enum.Water);
    },
  },

  // Ждем исключения Лугов из Зебры
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Замечательно! Также эта область не может быть <b>Лугами</b>, потому что отмеченная клетка мешает области быть
          прямоугольником. Исключи аналогичным образом <b>Луга</b>.
        </>
      ),
    },
    allowedBiomePoolsToEdit: ({ state }) => getZebraAreaBiomesPoolToEdit(state, BiomeType.enum.Grass),
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        type: 'biomeRules',
        biomeType: BiomeType.enum.Grass,
        isFocused: true,
        turnOffPulse: true,
      },
      {
        ...getCellMapPolygon({ x: 2, y: 2 }),
        turnOffPulse: true,
      },
    ],
    checkIsDone: ({ state }) => {
      const zebraArea = getZebraArea(state);

      return isDefined(zebraArea?.biomesPool) && !zebraArea.biomesPool.includes(BiomeType.enum.Grass);
    },
  },

  // Ждем добавления Квака к Зебре
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Чудесно! Теперь давай потренируемся делать предположения. Предположим, что <b>Квак</b> находится в одной
          области с <b>Зеброй</b>. Присоедини его, нажав на область с <b>Зеброй</b> и с зажатой клавишей мыши наведи на
          клетку с <b>Кваком</b>.
        </>
      ),
    },
    allowedEditModes: ['draw'],
    allowedFills: [
      {
        type: 'color',
        color: DEFAULT_COLORS[0],
      },
    ],
    allowedCellsToModify: [KVAK_CELL],
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
    ],
    checkIsDone: ({ state }) => {
      const zebraArea = getZebraArea(state);

      return !zebraArea || areaContainsCells(zebraArea, [KVAK_CELL]);
    },
  },

  // Ждем исключения Саванны из Зебры
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Потрясающе! Теперь эта область занимает больше 4 клеток, поэтому не может быть <b>Саванной</b>, давай исключим
          и ее. Чтобы посмотреть количество клеток и объектов в области можно навести на область и зажать <b>Ctrl</b>.
        </>
      ),
    },
    allowedBiomePoolsToEdit: ({ state }) => getZebraAreaBiomesPoolToEdit(state, BiomeType.enum.Savanna),
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        type: 'biomeRules',
        biomeType: BiomeType.enum.Savanna,
        isFocused: true,
        turnOffPulse: true,
      },
      {
        type: 'mapPolygon',
        points: [
          { x: 0, y: 2, outlineDirectionX: 'left', outlineDirectionY: 'up', rotation: 'clockwise' },
          { x: 2, y: 2, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'clockwise' },
          { x: 2, y: 3, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'counterclockwise' },
          { x: 3, y: 3, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'clockwise' },
          { x: 3, y: 4, outlineDirectionX: 'right', outlineDirectionY: 'down', rotation: 'clockwise' },
          { x: 0, y: 4, outlineDirectionX: 'left', outlineDirectionY: 'down', rotation: 'clockwise' },
        ],
        isFocused: true,
        turnOffPulse: true,
      },
    ],
    checkIsDone: ({ state }) => {
      const zebraArea = getZebraArea(state);

      return isDefined(zebraArea?.biomesPool) && !zebraArea.biomesPool.includes(BiomeType.enum.Savanna);
    },
  },

  // Противоречие после предположения о Кваке
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Восхитительно! Теперь для области осталась только <b>Пустыня</b>, но <b>Квак</b> не может обитать в{' '}
          <b>Пустыне</b>, поэтому наше предположение оказалось неверным.
        </>
      ),
    },
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        type: 'objectRules',
        objectType: ObjectType.enum.Frog,
        isFocused: true,
        turnOffPulse: true,
      },
      {
        type: 'mapPolygon',
        points: [
          { x: 0, y: 2, outlineDirectionX: 'left', outlineDirectionY: 'up', rotation: 'clockwise' },
          { x: 2, y: 2, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'clockwise' },
          { x: 2, y: 3, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'counterclockwise' },
          { x: 3, y: 3, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'clockwise' },
          { x: 3, y: 4, outlineDirectionX: 'right', outlineDirectionY: 'down', rotation: 'clockwise' },
          { x: 0, y: 4, outlineDirectionX: 'left', outlineDirectionY: 'down', rotation: 'clockwise' },
        ],
        isFocused: true,
        turnOffPulse: true,
      },
    ],
  },

  // Предисловие к возврату
  {
    kvakusha: {
      ...KVAKUSHA_GRID_RIGHT_POSITION,
      text: (
        <>
          Когда такое происходит, используй кнопку <b>Назад</b>. Давай отмотаем все на несколько ходов назад до тех пор,
          когда <b>Квак</b> не был в одной области с <b>Зеброй</b>.
        </>
      ),
    },
    activeElements: [
      {
        type: 'rules',
      },
      {
        type: 'clickAction',
        actionType: 'undo',
        isFocused: true,
        turnOffPulse: true,
      },
    ],
  },

  // Ждем возврат
  {
    allowedActions: ['undo'],
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        type: 'clickAction',
        actionType: 'undo',
        isFocused: true,
      },
    ],
    checkIsDone: ({ state }) => !getKvakArea(state),
  },

  // Своя область с Кваком, ждем выбора нового цвета
  {
    kvakusha: {
      ...KVAKUSHA_GRID_RIGHT_POSITION,
      text: (
        <>
          Ты все схватываешь на лету! Теперь у нас есть возможность достичь прогресса с областью <b>Квака</b>. Давай
          выберем новый цвет для его области.
        </>
      ),
    },
    allowedFills: [
      {
        type: 'color',
        color: DEFAULT_COLORS[1],
      },
    ],
    activeElements: [
      {
        type: 'rules',
      },
      {
        type: 'color',
        color: DEFAULT_COLORS[1],
        isFocused: true,
      },
    ],
    checkIsDone: ({ editMode, selectedFill }) =>
      editMode === 'draw' && selectedFill.type === 'color' && selectedFill.color === DEFAULT_COLORS[1],
  },

  // Ждем окраски Квака и Страницы
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Чудно! <b>Квак</b> должен быть в одной области со <b>Страницей дневника</b>, поэтому мы смело можем объединить
          эти 3 клетки.
        </>
      ),
    },
    allowedEditModes: ['draw'],
    allowedFills: [
      {
        type: 'color',
        color: DEFAULT_COLORS[1],
      },
    ],
    allowedCellsToModify: [KVAK_CELL, ...KVAK_AREA_CELLS_TO_SHEET],
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        type: 'objectRules',
        objectType: ObjectType.enum.Frog,
        isFocused: true,
        turnOffPulse: true,
      },
      KVAK_AREA_POLYGON,
    ],
    checkIsDone: ({ state }) => {
      const kvakArea = getKvakArea(state);

      return isDefined(kvakArea) && areaContainsCells(kvakArea, KVAK_AREA_CELLS_TO_SHEET);
    },
  },

  // Предисловие Квака и Саванны #1
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: <>Блистательно! Теперь давай посмотрим, какого типа может быть его область.</>,
    },
    activeElements: [
      {
        type: 'rules',
      },
    ],
  },

  // Предисловие Квака и Саванны #2
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Область не может быть <b>Водой</b>, потому что в ней уже есть 2 клетки с краю поля, не может быть{' '}
          <b>Пустыней</b>, потому что в ней есть <b>Квак</b>, а также не может быть <b>Лугами</b>, потому что снова не
          получается прямоугольник.
        </>
      ),
    },
    activeElements: [
      {
        type: 'rules',
      },
      {
        type: 'grid',
      },
      {
        type: 'biomeRules',
        biomeType: BiomeType.enum.Water,
        isFocused: true,
        turnOffPulse: true,
      },
      {
        type: 'biomeRules',
        biomeType: BiomeType.enum.Grass,
        isFocused: true,
        turnOffPulse: true,
      },
      {
        type: 'objectRules',
        objectType: ObjectType.enum.Frog,
        isFocused: true,
        turnOffPulse: true,
      },
      {
        ...KVAK_AREA_POLYGON,
        turnOffPulse: true,
      },
    ],
  },

  // Ждем выбора Саванны
  {
    kvakusha: {
      ...KVAKUSHA_GRID_RIGHT_POSITION,
      text: (
        <>
          Значит остается только 1 вариант — <b>Саванна</b>. Выбери ее в палитре.
        </>
      ),
    },
    allowedFills: [
      {
        type: 'biome',
        biome: BiomeType.enum.Savanna,
      },
    ],
    activeElements: [
      {
        type: 'rules',
      },
      {
        type: 'biome',
        biome: BiomeType.enum.Savanna,
        isFocused: true,
      },
    ],
    checkIsDone: ({ editMode, selectedFill }) =>
      editMode === 'draw' && selectedFill.type === 'biome' && selectedFill.biome === BiomeType.enum.Savanna,
  },

  // Ждем окраски Квака Саванной
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Отлично! Теперь окрась область <b>Квака</b> в <b>Саванну</b>. Для этого можно просто по ней кликнуть.
        </>
      ),
    },
    allowedEditModes: ['draw'],
    allowedFills: [
      {
        type: 'biome',
        biome: BiomeType.enum.Savanna,
      },
    ],
    allowedCellsToModify: [KVAK_CELL, ...KVAK_AREA_CELLS_TO_SHEET],
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      KVAK_AREA_POLYGON,
    ],
    checkIsDone: ({ state }) => {
      const kvakArea = getKvakArea(state);

      return kvakArea?.fill?.type === 'biome' && kvakArea.fill.biome === BiomeType.enum.Savanna;
    },
  },

  // Предисловие Птицы и Квака
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Великолепно! Теперь к области <b>Квака</b> осталось добавить ровно 1 клетку, поскольку это <b>Саванна</b>.
          Обрати внимание на эту <b>Птицу</b>. Она не может быть в одной области с <b>Кваком</b>.
        </>
      ),
    },
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        type: 'biomeRules',
        biomeType: BiomeType.enum.Savanna,
        isFocused: true,
        turnOffPulse: true,
      },
      {
        type: 'objectRules',
        objectType: ObjectType.enum.Frog,
        isFocused: true,
        turnOffPulse: true,
      },
      {
        ...getCellMapPolygon({ x: 0, y: 0 }),
        turnOffPulse: true,
      },
    ],
  },

  // Ждем выбора Границы
  {
    kvakusha: {
      ...KVAKUSHA_GRID_RIGHT_POSITION,
      text: (
        <>
          Когда мы знаем, что соседние клетки принадлежат разным областям, мы можем воспользоваться инструментом{' '}
          <b>Граница</b>, чтобы отделить их друг от друга. Выбери его в панели.
        </>
      ),
    },
    allowedEditModes: ['border'],
    activeElements: [
      {
        type: 'rules',
      },
      {
        type: 'editModeAction',
        mode: 'border',
        isFocused: true,
      },
    ],
    checkIsDone: ({ editMode }) => editMode === 'border',
  },

  // Ждем Границу между областями
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: <>Прекрасно! Теперь наведи на границу между отмеченными клетками и кликни на нее.</>,
    },
    allowedEditModes: ['border'],
    allowedBordersToModify: [KVAK_BIRD_BORDER],
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        type: 'mapPolygon',
        points: [
          { x: 0, y: 0.95, outlineDirectionX: 'left', outlineDirectionY: 'up', rotation: 'clockwise' },
          { x: 1, y: 0.95, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'clockwise' },
          { x: 1, y: 1.05, outlineDirectionX: 'right', outlineDirectionY: 'down', rotation: 'clockwise' },
          { x: 0, y: 1.05, outlineDirectionX: 'left', outlineDirectionY: 'down', rotation: 'clockwise' },
        ],
        isFocused: true,
      },
    ],
    checkIsDone: ({ state }) => state.borders.some((border) => isEqual(border, KVAK_BIRD_BORDER)),
  },

  // Предисловие предположения #2
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Блистательно! Теперь осталось всего 2 кандидата для оставшейся клетки <b>Саванны</b>. Давай опять попробуем
          сделать предположение.
        </>
      ),
    },
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        type: 'mapPolygon',
        points: [
          { x: 1, y: 0, outlineDirectionX: 'left', outlineDirectionY: 'up', rotation: 'clockwise' },
          { x: 2, y: 0, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'clockwise' },
          { x: 2, y: 1, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'counterclockwise' },
          { x: 3, y: 1, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'clockwise' },
          { x: 3, y: 2, outlineDirectionX: 'right', outlineDirectionY: 'down', rotation: 'clockwise' },
          { x: 2, y: 2, outlineDirectionX: 'left', outlineDirectionY: 'down', rotation: 'clockwise' },
          { x: 2, y: 1, outlineDirectionX: 'left', outlineDirectionY: 'down', rotation: 'counterclockwise' },
          { x: 1, y: 1, outlineDirectionX: 'left', outlineDirectionY: 'down', rotation: 'clockwise' },
        ],
        isFocused: true,
        turnOffPulse: true,
      },
    ],
  },

  // Выбор Кисти
  {
    kvakusha: {
      ...KVAKUSHA_GRID_RIGHT_POSITION,
      text: (
        <>
          Выбери инструмент <b>Кисть</b>.
        </>
      ),
    },
    allowedEditModes: ['draw'],
    activeElements: [
      {
        type: 'rules',
      },
      {
        type: 'editModeAction',
        mode: 'draw',
        isFocused: true,
      },
    ],
    checkIsDone: ({ editMode }) => editMode === 'draw',
  },

  // Предположение #2
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Превосходно! Теперь присоедини отмеченную клетку к <b>Саванне</b>.
        </>
      ),
    },
    allowedEditModes: ['draw'],
    allowedFills: [
      {
        type: 'biome',
        biome: BiomeType.enum.Savanna,
      },
    ],
    allowedCellsToModify: [{ x: 1, y: 0 }],
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      getCellMapPolygon({ x: 1, y: 0 }),
    ],
    checkIsDone: ({ state }) => {
      const kvakArea = getKvakArea(state);

      return isDefined(kvakArea) && areaContainsCells(kvakArea, [{ x: 1, y: 0 }]);
    },
  },

  // Птица без Рыбы
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Теперь обрати внимание на эту <b>Птицу</b>: у нее нет соседних областей с <b>Рыбой</b>, а значит наше
          предположение опять оказалось неверным.
        </>
      ),
    },
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        ...getCellMapPolygon({ x: 0, y: 0 }),
        turnOffPulse: true,
      },
      {
        type: 'objectRules',
        objectType: ObjectType.enum.Bird,
        isFocused: true,
        turnOffPulse: true,
      },
    ],
  },

  // Предисловие к Ластику
  {
    kvakusha: {
      ...KVAKUSHA_GRID_RIGHT_POSITION,
      text: (
        <>
          Давай в этот раз вернем прежнее состояние с помощью <b>Ластика</b>. Выбери его в панели инструментов.
        </>
      ),
    },
    allowedEditModes: ['erase'],
    activeElements: [
      {
        type: 'rules',
      },
      {
        type: 'editModeAction',
        mode: 'erase',
        isFocused: true,
      },
    ],
    checkIsDone: ({ editMode }) => editMode === 'erase',
  },

  // Ждем удаления клетки из области
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Потрясающе! Теперь кликни по отмеченной клетке, чтобы удалить ее из области. Также в качестве альтернативы
          можно стирать клетки с помощью
          <span title="Правая клавиша мыши">
            <RightMouseButtonIcon />
          </span>
          .
        </>
      ),
    },
    allowedEditModes: ['erase'],
    allowedCellsToModify: [{ x: 1, y: 0 }],
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      getCellMapPolygon({ x: 1, y: 0 }),
    ],
    checkIsDone: ({ state }) => {
      const kvakArea = getKvakArea(state);

      return !isDefined(kvakArea) || !areaContainsCells(kvakArea, [{ x: 1, y: 0 }]);
    },
  },

  // Предисловие к завершению Саванны #1
  {
    kvakusha: {
      ...KVAKUSHA_GRID_RIGHT_POSITION,
      text: (
        <>
          Восхитительно! Давай теперь присоединим единственную возможную клетку к <b>Саванне</b>. Снова выбери{' '}
          <b>Кисть</b>.
        </>
      ),
    },
    allowedEditModes: ['draw'],
    activeElements: [
      {
        type: 'rules',
      },
      {
        type: 'editModeAction',
        mode: 'draw',
        isFocused: true,
      },
    ],
    checkIsDone: ({ editMode }) => editMode === 'draw',
  },

  // Завершение Саванны #1
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: <>И присоедини клетку.</>,
    },
    allowedEditModes: ['draw'],
    allowedFills: [
      {
        type: 'biome',
        biome: BiomeType.enum.Savanna,
      },
    ],
    allowedCellsToModify: [LAST_KVAK_AREA_CELL],
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      getCellMapPolygon(LAST_KVAK_AREA_CELL),
    ],
    checkIsDone: ({ state }) => {
      const kvakArea = getKvakArea(state);

      return isDefined(kvakArea) && areaContainsCells(kvakArea, [LAST_KVAK_AREA_CELL]);
    },
  },

  // Завершение Саванны #2
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Отлично! Теперь мы знаем, что <b>Саванна</b> полностью завершена. В таких ситуациях мы можем использовать
          инструмент быстрого выставления границ. Зажми <b>Shift</b> и кликни по <b>Саванне</b>.
        </>
      ),
    },
    allowedCellsToFinishAreaBorders: [KVAK_CELL, ...KVAK_AREA_CELLS_TO_SHEET, LAST_KVAK_AREA_CELL],
    isDesktopOnly: true,
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        type: 'mapPolygon',
        points: [
          { x: 0, y: 1, outlineDirectionX: 'left', outlineDirectionY: 'up', rotation: 'clockwise' },
          { x: 3, y: 1, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'clockwise' },
          { x: 3, y: 2, outlineDirectionX: 'right', outlineDirectionY: 'down', rotation: 'clockwise' },
          { x: 1, y: 2, outlineDirectionX: 'right', outlineDirectionY: 'down', rotation: 'counterclockwise' },
          { x: 1, y: 3, outlineDirectionX: 'right', outlineDirectionY: 'down', rotation: 'clockwise' },
          { x: 0, y: 3, outlineDirectionX: 'left', outlineDirectionY: 'down', rotation: 'clockwise' },
        ],
        isFocused: true,
      },
    ],
    checkIsDone: ({ state, grid }) => {
      const kvakArea = getKvakArea(state);

      return (
        isDefined(kvakArea) &&
        !drawBordersAroundArea({
          state,
          area: kvakArea,
          grid,
        })
      );
    },
  },

  // Расширение Воды направо
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Чудесно! Обещаю, осталось совсем немного. Обрати внимание на эту <b>Воду</b>. У нее должна быть 1 клетка с
          краю карты, давай ее добавим.
        </>
      ),
    },
    allowedEditModes: ['draw'],
    allowedFills: [
      {
        type: 'biome',
        biome: BiomeType.enum.Water,
      },
    ],
    allowedCellsToModify: [{ x: 3, y: 2 }],
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        type: 'biomeRules',
        biomeType: BiomeType.enum.Water,
        isFocused: true,
        turnOffPulse: true,
      },
      {
        type: 'mapPolygon',
        points: [
          { x: 2, y: 2, outlineDirectionX: 'left', outlineDirectionY: 'up', rotation: 'clockwise' },
          { x: 4, y: 2, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'clockwise' },
          { x: 4, y: 3, outlineDirectionX: 'right', outlineDirectionY: 'down', rotation: 'clockwise' },
          { x: 2, y: 3, outlineDirectionX: 'left', outlineDirectionY: 'down', rotation: 'clockwise' },
        ],
        isFocused: true,
      },
    ],
    checkIsDone: ({ state }) => {
      const waterArea = getCellArea({
        state,
        cell: { x: 2, y: 2 },
      });

      return isDefined(waterArea) && areaContainsCells(waterArea, [{ x: 3, y: 2 }]);
    },
  },

  // Исключение Саванны
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Потрясающе! Вернемся к области с <b>Зеброй</b>. Она больше не может быть <b>Саванной</b>, потому что у нее
          есть уже отдельная соседняя <b>Саванна</b>. Давай исключим ее.
        </>
      ),
    },
    allowedBiomePoolsToEdit: ({ state }) => getZebraAreaBiomesPoolToEdit(state, BiomeType.enum.Savanna),
    activeElements: ({ state }) => {
      const zebraArea = getZebraArea(state);

      return [
        {
          type: 'grid',
        },
        {
          type: 'rules',
        },
        getCellMapPolygon((zebraArea && getTopLeftCornerCell(zebraArea)) ?? { x: 1, y: 1 }),
      ];
    },
    checkIsDone: ({ state }) => {
      const zebraArea = getZebraArea(state);

      return isDefined(zebraArea?.biomesPool) && !zebraArea.biomesPool.includes(BiomeType.enum.Savanna);
    },
  },

  // Добавление Птицы
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Великолепно! В итоге область с <b>Зеброй</b> оказалась <b>Пустыней</b>. Но в <b>Пустыне</b> должно быть ровно
          2 животных. Единственный вариант — присоединить к ней эту <b>Птицу</b>.
        </>
      ),
    },
    allowedEditModes: ['draw'],
    allowedFills: [
      {
        type: 'biome',
        biome: BiomeType.enum.Desert,
      },
    ],
    allowedCellsToModify: [LOWER_BIRD_CELL],
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        type: 'biomeRules',
        biomeType: BiomeType.enum.Desert,
        isFocused: true,
        turnOffPulse: true,
      },
      getCellMapPolygon(LOWER_BIRD_CELL),
    ],
    checkIsDone: ({ state }) => {
      const zebraArea = getZebraArea(state);

      return isDefined(zebraArea) && areaContainsCells(zebraArea, [LOWER_BIRD_CELL]);
    },
  },

  // Угловая пустая клетка #1
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Замечательно! Наконец обрати внимание на отмеченную клетку. Она не может быть частью <b>Воды</b> слева,
          поскольку у <b>Воды</b> может быть только 1 клетка с краю поля.
        </>
      ),
    },
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        ...getCellMapPolygon({ x: 3, y: 0 }),
        turnOffPulse: true,
      },
    ],
  },

  // Угловая пустая клетка #2
  {
    kvakusha: {
      ...KVAKUSHA_LEFT_PANEL_POSITION,
      text: (
        <>
          Но и одна сама по себе она быть не может, поскольку не может быть областей без животных. Значит ее надо
          соединить с клеткой ниже.
        </>
      ),
    },
    activeElements: [
      {
        type: 'grid',
      },
      {
        type: 'rules',
      },
      {
        type: 'mapPolygon',
        points: [
          { x: 3, y: 0, outlineDirectionX: 'left', outlineDirectionY: 'up', rotation: 'clockwise' },
          { x: 4, y: 0, outlineDirectionX: 'right', outlineDirectionY: 'up', rotation: 'clockwise' },
          { x: 4, y: 2, outlineDirectionX: 'right', outlineDirectionY: 'down', rotation: 'clockwise' },
          { x: 3, y: 2, outlineDirectionX: 'left', outlineDirectionY: 'down', rotation: 'clockwise' },
        ],
        isFocused: true,
        turnOffPulse: true,
      },
      {
        type: 'biomeRules',
        biomeType: null,
        isFocused: true,
        turnOffPulse: true,
      },
    ],
  },

  // Окончание туториала #1
  {
    kvakusha: {
      ...KVAKUSHA_GRID_RIGHT_POSITION,
      text: 'Но думаю с этим ты уже справишься самостоятельно, ха-ха!',
    },
  },

  // Окончание туториала #2
  {
    kvakusha: {
      ...KVAKUSHA_GRID_RIGHT_POSITION,
      text: 'Поздравляю! Обучение пройдено безупречно, теперь ты можешь приступить к реальным вызовам!',
    },
  },
];
