import { BiomeType, ObjectType } from 'shared/types/game';

export const CELL_SIZE = 100;

export const ERROR_PATTERN_WIDTH = CELL_SIZE / 2;
export const ERROR_PATTERN_HEIGHT = CELL_SIZE / 3;

export const ERROR_PATTERN_ID = 'error-pattern';
export const OBJECT_SHADOW_ID = 'object-shadow';

export type Restriction = string | Partial<Record<number, string>>;

export const OBJECT_NAMES: Record<ObjectType, string> = {
  [ObjectType.enum.Sheet]: 'Страница дневника',
  [ObjectType.enum.Frog]: 'Квак',
  [ObjectType.enum.Fish]: 'Рыба',
  [ObjectType.enum.Bird]: 'Птица',
  [ObjectType.enum.Zebra]: 'Зебра',
  [ObjectType.enum.Lion]: 'Лев',
  [ObjectType.enum.Snake]: 'Змея',
  [ObjectType.enum.Crocodile]: 'Крокодил',
  [ObjectType.enum.Penguin]: 'Пингвин',
};

export const OBJECT_RESTRICTIONS: Record<ObjectType, Restriction[]> = {
  [ObjectType.enum.Sheet]: [],
  [ObjectType.enum.Frog]: [
    'Всегда в одной области со Страницей дневника',
    {
      1: 'Может обитать в любом типе области, кроме Пустыни',
      6: 'Может обитать в любом типе области, кроме Пустыни и Льдов',
    },
    {
      1: 'Не может быть в одной области с Птицей',
      4: 'Не может быть в одной области с Птицей и Змеей',
      5: 'Не может быть в одной области с Птицей, Змеей и Крокодилом',
    },
  ],
  [ObjectType.enum.Fish]: [
    {
      1: 'Может обитать только в Воде',
      4: 'Может обитать в Воде и Болоте',
      6: 'Может обитать в Воде, Болоте и Льдах',
    },
    {
      4: 'Все области, граничащие с областью с Рыбой, в которых может обитать Рыба, обязательно содержат Рыбу',
    },
  ],
  [ObjectType.enum.Bird]: [
    'Может обитать в любом типе области, кроме Воды',
    {
      1: 'Должна быть в области, граничащей с областью с Рыбой',
      4: 'Должна быть в области с Рыбой или в области, граничащей с областью с Рыбой',
    },
  ],
  [ObjectType.enum.Zebra]: [
    'Может обитать в Лугах, Саванне и Пустыне',
    'Как минимум 3 соседних с клеткой Зебры клетки должны быть в этой же области',
  ],
  [ObjectType.enum.Lion]: [
    {
      3: 'Может обитать в Лугах, Саванне и Пустыне',
    },
    {
      3: 'Должен быть в области с Зеброй',
    },
  ],
  [ObjectType.enum.Snake]: [
    {
      4: 'Может обитать в любом типе области',
      6: 'Может обитать в любом типе области, кроме Льдов',
    },
    {
      4: 'В области со Змеей, помимо других Змей, должно находиться ровно 1 другое животное',
    },
  ],
  [ObjectType.enum.Crocodile]: [
    {
      5: 'Может обитать в Воде, Болоте, Лугах и Лесу',
    },
    {
      5: 'Должен быть в области, граничащей с областью, содержащей как минимум 3 разных типа животных',
    },
  ],
  [ObjectType.enum.Penguin]: [
    {
      6: 'Может обитать только во Льдах',
    },
    {
      6: 'В области с Пингвином должно быть больше Рыб, чем Пингвинов',
    },
  ],
};

export const BIOME_NAMES: Record<BiomeType, string> = {
  [BiomeType.enum.Water]: 'Вода',
  [BiomeType.enum.Savanna]: 'Саванна',
  [BiomeType.enum.Desert]: 'Пустыня',
  [BiomeType.enum.Grass]: 'Луга',
  [BiomeType.enum.Forest]: 'Лес',
  [BiomeType.enum.Swamp]: 'Болото',
  [BiomeType.enum.Mountain]: 'Горы',
  [BiomeType.enum.Snow]: 'Льды',
  [BiomeType.enum.Empty]: '',
  [BiomeType.enum.Helper1]: '',
  [BiomeType.enum.Helper2]: '',
  [BiomeType.enum.Helper3]: '',
};

export const BIOME_RESTRICTIONS: Record<BiomeType, Restriction> = {
  [BiomeType.enum.Water]: 'Ровно 1 клетка области должна граничить с краем поля (в том числе и внутренним)',
  [BiomeType.enum.Savanna]: 'Размер области — всегда ровно 4 клетки',
  [BiomeType.enum.Desert]: 'В области находится ровно 2 животных',
  [BiomeType.enum.Grass]: 'Область всегда имеет форму прямоугольника (1х1 тоже является прямоугольником)',
  [BiomeType.enum.Forest]: {
    3: 'Область не содержит повторяющихся типов животных',
  },
  [BiomeType.enum.Swamp]: {
    4: 'Размер области ровно в 3 раза больше, чем количество объектов (животные и Страница дневника) в ней',
  },
  [BiomeType.enum.Mountain]: {
    5: 'Область не содержит фигур из тетриса "Т" и "О" (другими словами не содержит разветвлений и утолщений)',
  },
  [BiomeType.enum.Snow]: {
    6: 'Область граничит ровно с одной другой областью',
  },
  [BiomeType.enum.Empty]: '',
  [BiomeType.enum.Helper1]: '',
  [BiomeType.enum.Helper2]: '',
  [BiomeType.enum.Helper3]: '',
};
