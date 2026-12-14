import { ReactNode } from 'react';
import { BiomeType, Grid, ObjectType } from 'shared/types/game';

import { ClickActionType, EditMode } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/Solution';
import {
  LevelBorder,
  LevelCell,
  LevelCellFill,
  LevelState,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/types';

type TutorialBaseInteractiveElement = {
  isFocused?: boolean;
  turnOffPulse?: boolean;
};

type TutorialGridInteractiveElement = TutorialBaseInteractiveElement & {
  type: 'grid';
};

type TutorialButtonsInteractiveElement = TutorialBaseInteractiveElement & {
  type: 'buttons';
};

type TutorialColorInteractiveElement = TutorialBaseInteractiveElement & {
  type: 'color';
  color: string;
};

type TutorialBiomeInteractiveElement = TutorialBaseInteractiveElement & {
  type: 'biome';
  biome: BiomeType;
};

type TutorialEditModeActionInteractiveElement = TutorialBaseInteractiveElement & {
  type: 'editModeAction';
  mode: EditMode;
};

type TutorialClickActionInteractiveElement = TutorialBaseInteractiveElement & {
  type: 'clickAction';
  actionType: ClickActionType;
};

export type MapPolygonPoint = {
  x: number;
  y: number;
  outlineDirectionX: 'left' | 'right';
  outlineDirectionY: 'up' | 'down';
  rotation: 'clockwise' | 'counterclockwise';
};

export type TutorialMapPolygonInteractiveElement = TutorialBaseInteractiveElement & {
  type: 'mapPolygon';
  points: MapPolygonPoint[];
};

type TutorialLevelsInteractiveElement = TutorialBaseInteractiveElement & {
  type: 'levels';
};

type TutorialRulesInteractiveElement = TutorialBaseInteractiveElement & {
  type: 'rules';
};

type TutorialBiomeRulesInteractiveElement = TutorialBaseInteractiveElement & {
  type: 'biomeRules';
  biomeType: BiomeType | null;
};

type TutorialObjectRulesInteractiveElement = TutorialBaseInteractiveElement & {
  type: 'objectRules';
  objectType: ObjectType;
};

type TutorialColorsInteractiveElement = TutorialBaseInteractiveElement & {
  type: 'colors';
};

type TutorialBiomesInteractiveElement = TutorialBaseInteractiveElement & {
  type: 'biomes';
};

export type TutorialInteractiveElement =
  | TutorialGridInteractiveElement
  | TutorialButtonsInteractiveElement
  | TutorialColorInteractiveElement
  | TutorialBiomeInteractiveElement
  | TutorialEditModeActionInteractiveElement
  | TutorialClickActionInteractiveElement
  | TutorialMapPolygonInteractiveElement
  | TutorialLevelsInteractiveElement
  | TutorialRulesInteractiveElement
  | TutorialBiomeRulesInteractiveElement
  | TutorialObjectRulesInteractiveElement
  | TutorialColorsInteractiveElement
  | TutorialBiomesInteractiveElement;

export type TutorialOptions = {
  state: LevelState;
  grid: Grid;
  editMode: EditMode;
  selectedFill: LevelCellFill;
};

export type TutorialKvakusha = {
  text: ReactNode;
  position: {
    x: number | string;
    y: number | string;
  };
  textBoxPosition: 'bottom-left' | 'bottom-middle' | 'bottom-right' | 'left-bottom' | 'right-bottom' | 'top-middle';
};

export type AllowedBiomesPoolToEdit = {
  cell: LevelCell;
  biomes: BiomeType[];
};

export type TutorialStep = {
  kvakusha?: TutorialKvakusha;
  allowedEditModes?: EditMode[];
  allowedActions?: ClickActionType[];
  allowedFills?: LevelCellFill[];
  allowedBiomePoolsToEdit?: AllowedBiomesPoolToEdit[] | ((options: TutorialOptions) => AllowedBiomesPoolToEdit[]);
  allowedCellsToModify?: LevelCell[];
  allowedBordersToModify?: LevelBorder[];
  allowedCellsToFinishAreaBorders?: LevelCell[];
  isDesktopOnly?: boolean;
  activeElements?: TutorialInteractiveElement[] | ((options: TutorialOptions) => TutorialInteractiveElement[]);
  checkIsDone?: (options: TutorialOptions) => boolean;
};
