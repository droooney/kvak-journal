'use client';

import clsx from 'clsx';
import { isEqual, isMatch } from 'lodash';
import Image from 'next/image';
import {
  FC,
  PointerEvent as ReactPointerEvent,
  ReactNode,
  TouchEvent as ReactTouchEvent,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { NEIGHBOR_OFFSETS } from 'shared/constants/game';
import { BiomeType, Grid, ObjectType } from 'shared/types/game';
import { getCellCoordinate, getGridSize } from 'shared/utils/game/grid';
import { ExampleGrids } from 'shared/utils/game/gridFiles';
import { SimpleSolution, Solver } from 'shared/utils/game/solver/Solver';
import z from 'zod';

import styles from './Solution.module.scss';

import { LevelGrid } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/LevelGrid';
import {
  BIOMES_POOL_DATA_ATTRIBUTE,
  CellFillProps,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/components/LevelGrid/components/CellFill';
import { Rules } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/Rules';
import { CustomColorInput } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/Solution/components/CustomColorInput';
import { TutorialKvakusha } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/Solution/components/TutorialKvakusha';
import { DEFAULT_COLORS } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/Solution/constants';
import { TUTORIAL_STEPS } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/Solution/tutorial/constants';
import {
  TutorialInteractiveElement,
  TutorialOptions,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/components/Solution/tutorial/types';
import { getPolygonOutlinePaths } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/Solution/tutorial/utils';
import { StartingRules } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/StartingRules';
import { BIOME_NAMES } from '@/app/(pages)/level/[zone]/[set]/components/Level/constants';
import {
  LevelArea,
  LevelBorder,
  LevelBorderType,
  LevelCell,
  LevelCellFill,
  LevelState,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/types';
import {
  getBorderBetweenCells,
  getCellArea,
  getCellAreaIndex,
  isInsideArea,
  splitCellsToAreas,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/utils/level';
import {
  drawBordersAroundArea,
  getGridFromState,
  getStateFromGrid,
  getStateFromSolution,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/utils/state';
import { LevelInfo } from '@/app/(pages)/level/[zone]/[set]/page';
import { ButtonLink } from '@/app/components/ButtonLink';
import { Dialog } from '@/app/components/Dialog';
import { SettingsDialogContent } from '@/app/components/SettingsDialogContent';
import { Text } from '@/app/components/Text';
import { BIOME_IMAGES } from '@/app/constants/images';
import { urls } from '@/app/constants/urls';
import { useDialog } from '@/app/hooks/use-dialog';
import { useSettings } from '@/app/hooks/use-settings';
import { useSfx } from '@/app/hooks/use-sfx';
import { Flex } from '@/common/components/Flex';
import { ArrowBackUpIcon } from '@/common/components/icons/ArrowBackUpIcon';
import { ArrowForwardUpIcon } from '@/common/components/icons/ArrowForwardUpIcon';
import { BookIcon } from '@/common/components/icons/BookIcon';
import { BrushIcon } from '@/common/components/icons/BrushIcon';
import { CalculatorIcon } from '@/common/components/icons/CalculatorIcon';
import { ChartCohortIcon } from '@/common/components/icons/ChartCohortIcon';
import { EraserIcon } from '@/common/components/icons/EraserIcon';
import { FrameIcon } from '@/common/components/icons/FrameIcon';
import { HelpIcon } from '@/common/components/icons/HelpIcon';
import { LeftMouseButtonIcon } from '@/common/components/icons/LeftMouseButtonIcon';
import { MapIcon } from '@/common/components/icons/MapIcon';
import { PawIcon } from '@/common/components/icons/PawIcon';
import { PencilIcon } from '@/common/components/icons/PencilIcon';
import { RightMouseButtonIcon } from '@/common/components/icons/RightMouseButtonIcon';
import { RotateClockwiseIcon } from '@/common/components/icons/RotateClockwiseIcon';
import { SettingsIcon } from '@/common/components/icons/SettingsIcon';
import { StarIcon } from '@/common/components/icons/StarIcon';
import { XIcon } from '@/common/components/icons/XIcon';
import { useDeviceInfo } from '@/common/hooks/use-device-info';
import { useGlobalListener } from '@/common/hooks/use-global-listener';
import { useImmutableCallback } from '@/common/hooks/use-immutable-callback';
import { useLocalStorageValue } from '@/common/hooks/use-local-storage-value';
import { useSyncCssAnimation } from '@/common/hooks/use-sync-css-animation';
import { useWindowSelectionController } from '@/common/hooks/use-window-selection-controller';
import { HtmlElementRef, WithClassName } from '@/common/types/react';
import { getCssSizeValue } from '@/common/utils/css';
import {
  addEventListener,
  getEventClientPoint,
  getWindow,
  isInsideDialog,
  isInsideScrollableElement,
} from '@/common/utils/dom';
import { isDefined } from '@/common/utils/is';

export type SolutionProps = WithClassName & {
  levelId: string;
  isSetSolved: boolean;
  isTutorial: boolean;
  grid: Grid;
  exampleGrids: ExampleGrids;
  levels: LevelInfo[];
  hasAccessToSolutionRequest: boolean;
  onChangeLevel: (levelNumber: number) => void;
  onRequestSolution: () => Promise<SimpleSolution>;
  onSolveLevel: (solution: SimpleSolution) => unknown;
  onOpenStory: () => unknown;
};

export type EditMode = 'draw' | 'border' | 'erase';

type BaseAction = {
  icon: ReactNode;
  hint: ReactNode;
  disabled?: boolean;
  isMobileOnly?: boolean;
  isDesktopOnly?: boolean;
};

type EditModeAction = BaseAction & {
  type: 'editMode';
  mode: EditMode;
};

export type ClickActionType = 'hint' | 'undo' | 'redo' | 'restart' | 'help' | 'story' | 'settings' | 'solve' | 'rules';

type ClickAction = BaseAction & {
  type: 'click';
  actionType: ClickActionType;
  count?: number;
  onClick: () => unknown;
};

type Action = EditModeAction | ClickAction;

const BORDER_HOVER_THRESHOLD = 0.15;
const KEYBOARD_FIRE_RATE = 200;
const UNDO_KEYS = ['Z', 'z', 'я', 'Я'];
const REDO_KEYS = ['X', 'x', 'ч', 'Ч'];
const RESTART_KEYS = ['R', 'r', 'к', 'К'];

export const Solution: FC<SolutionProps> = (props) => {
  const {
    className,
    levelId,
    isSetSolved,
    isTutorial: propsIsTutorial,
    grid,
    exampleGrids,
    levels,
    hasAccessToSolutionRequest,
    onChangeLevel,
    onRequestSolution,
    onSolveLevel,
    onOpenStory,
  } = props;

  const { value: savedState, setValue: setSavedState } = useLocalStorageValue({
    key: `levelData/${levelId}/lastState`,
    schema: LevelState,
  });

  const { value: customColors, setValue: setCustomColors } = useLocalStorageValue({
    key: 'levelData/customColors',
    schema: z.array(z.string()),
    defaultValue: DEFAULT_COLORS,
  });

  const { value: tutorialPassed, setValue: setTutorialPassed } = useLocalStorageValue({
    key: 'levelData/tutorialPassed',
    schema: z.boolean(),
    defaultValue: false,
  });

  const { settings, setSetting } = useSettings();

  const isTutorial = propsIsTutorial && !tutorialPassed;
  const startingState = getStateFromGrid(grid);

  const [isHydrated, setIsHydrated] = useState(false);
  const [editMode, setEditMode] = useState<EditMode | null>(isTutorial ? null : 'draw');
  const [states, setStates] = useState([(isTutorial ? null : savedState) ?? startingState]);
  const [currentStateIndex, setCurrentStateIndex] = useState(0);
  const [currentState, setCurrentState] = useState(states.at(0) ?? startingState);
  const [hoveredBorder, setHoveredBorder] = useState<LevelBorder | null>(null);
  const [hoveredCell, setHoveredCell] = useState<LevelCell | null>(null);
  const [selectedFill, setSelectedFill] = useState<LevelCellFill>(
    isTutorial
      ? {
          type: 'color',
          color: 'none',
        }
      : {
          type: 'biome',
          biome: grid.biomesPool.values().next().value ?? BiomeType.enum.Grass,
        },
  );
  const [clickedButton, setClickedButton] = useState<'primary' | 'secondary' | null>(null);
  const [isAreaInfoShown, setIsAreaInfoShown] = useState(false);
  const [tutorialStepIndex, setTutorialStepIndex] = useState(-1);
  const settingsDialog = useDialog();
  const helpDialog = useDialog();
  const startTutorialDialog = useDialog({
    initialOpen: isTutorial,
  });
  const rulesDialog = useDialog();
  const controlsHiddenDialog = useDialog();

  const gridSize = getGridSize(grid);
  const currentStatesState = states.at(currentStateIndex) ?? null;
  const isInTemporaryState = currentStatesState !== currentState;
  const currentTutorialStep = tutorialStepIndex === -1 ? null : TUTORIAL_STEPS.at(tutorialStepIndex);
  const editModeAllowed =
    !isTutorial || ((editMode && currentTutorialStep?.allowedEditModes?.includes(editMode)) ?? false);
  const canRestart = !isEqual(currentState, startingState);

  const tutorialOptions = useMemo(
    (): TutorialOptions | null =>
      currentStatesState &&
      editMode && {
        state: currentStatesState,
        grid,
        editMode,
        selectedFill,
      },
    [currentStatesState, editMode, grid, selectedFill],
  );

  const currentTutorialActiveElements = useMemo(
    () =>
      typeof currentTutorialStep?.activeElements === 'function'
        ? tutorialOptions
          ? currentTutorialStep.activeElements(tutorialOptions)
          : []
        : (currentTutorialStep?.activeElements ?? []),
    [currentTutorialStep, tutorialOptions],
  );

  const currentTutorialAllowedFills = useMemo(
    () => currentTutorialStep?.allowedFills ?? [],
    [currentTutorialStep?.allowedFills],
  );

  const currentTutorialAllowedCellsToModify = useMemo(
    () => currentTutorialStep?.allowedCellsToModify ?? [],
    [currentTutorialStep?.allowedCellsToModify],
  );

  const currentTutorialAllowedBordersToModify = useMemo(
    () => currentTutorialStep?.allowedBordersToModify ?? [],
    [currentTutorialStep?.allowedBordersToModify],
  );

  const currentTutorialAllowedCellsToFinishAreaBorders = useMemo(
    () => currentTutorialStep?.allowedCellsToFinishAreaBorders ?? [],
    [currentTutorialStep?.allowedCellsToFinishAreaBorders],
  );

  const currentTutorialAllowedBiomePoolsToEdit = useMemo(
    () =>
      typeof currentTutorialStep?.allowedBiomePoolsToEdit === 'function'
        ? tutorialOptions
          ? currentTutorialStep.allowedBiomePoolsToEdit(tutorialOptions)
          : []
        : (currentTutorialStep?.allowedBiomePoolsToEdit ?? []),
    [currentTutorialStep, tutorialOptions],
  );

  const solution = useMemo((): SimpleSolution | null => {
    const solver = new Solver(getGridFromState(grid, currentState));

    if (!solver.prepareForSolutionCheck() || !solver.validate()) {
      return null;
    }

    return solver.getSimpleSolution();
  }, [currentState, grid]);

  const errors = useMemo(() => {
    const solver = new Solver(getGridFromState(grid, currentState));

    solver.mergeSameTypeNeighborAreas();
    solver.finishSurroundedAreas();

    const errors = Array.from(solver.validateGrid());

    return errors.map((error) => {
      if (error.type !== 'ObjectError' || error.cell.object !== ObjectType.enum.Sheet) {
        return error;
      }

      return {
        ...error,
        cell: solver.frogCell,
      };
    });
  }, [currentState, grid]);

  const biomesWithErrors = errors.reduce((biomesWithErrors, error) => {
    if (error.type === 'AreaError') {
      biomesWithErrors.add(BiomeType.enum.Empty);
    } else if (error.type === 'BiomeError') {
      biomesWithErrors.add(error.biomeType);
    }

    return biomesWithErrors;
  }, new Set<BiomeType>());

  const objectsWithErrors = errors.reduce((objectsWithErrors, error) => {
    if (error.type === 'ObjectError' && error.cell.object) {
      objectsWithErrors.add(error.cell.object);
    }

    return objectsWithErrors;
  }, new Set<ObjectType>());

  const hoveredAreaInfo = useMemo(() => {
    if (!hoveredCell) {
      return {
        cellsCount: 0,
        objectsCount: 0,
      };
    }

    const hoveredArea = getCellArea({
      state: currentState,
      cell: hoveredCell,
    });

    const areaCells = hoveredArea?.cells ?? [hoveredCell];

    return {
      cellsCount: areaCells.length,
      objectsCount: areaCells.filter((cell) => grid.map.get(getCellCoordinate(cell))?.object).length,
    };
  }, [currentState, grid.map, hoveredCell]);

  const levelObjects = useMemo(() => {
    const levelObjects = new Set<ObjectType>();

    for (const { object } of grid.map.values()) {
      if (object) {
        levelObjects.add(object);
      }
    }

    return levelObjects;
  }, [grid.map]);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<SVGSVGElement | null>(null);
  const rulesRef = useRef<HTMLDivElement | null>(null);
  const keyboardActionIntervalRef = useRef<number | undefined>(undefined);
  const clickedCellRef = useRef<LevelCell | null>(null);
  const prevSolutionRef = useRef<SimpleSolution | null>(solution);
  const beforeEraseModeRef = useRef<EditMode | null>(null);

  const tap1Sfx = useSfx('tap1');
  const tap2Sfx = useSfx('tap2');
  const tap3Sfx = useSfx('tap3');
  const click1Sfx = useSfx('click1');

  const { isDesktop } = useDeviceInfo();
  const windowSelectionController = useWindowSelectionController();

  const getTutorialActiveElement = (element: TutorialInteractiveElement) => {
    if (!isTutorial) {
      return null;
    }

    return currentTutorialActiveElements.find((elem) => isMatch(elem, element)) ?? null;
  };

  const isFillAllowed = (fill: LevelCellFill): boolean => {
    if (!isTutorial) {
      return true;
    }

    return currentTutorialAllowedFills.some((f) => isEqual(fill, f));
  };

  const isCellAllowedToModify = (cell: LevelCell): boolean => {
    if (!isTutorial) {
      return true;
    }

    return currentTutorialAllowedCellsToModify.some((c) => isEqual(cell, c));
  };

  const isBorderAllowedToModify = (border: LevelBorder): boolean => {
    if (!isTutorial) {
      return true;
    }

    return currentTutorialAllowedBordersToModify.some((b) => isEqual(border, b));
  };

  const getTutorialElementClasses = (element: TutorialInteractiveElement): string => {
    const match = getTutorialActiveElement(element);

    return clsx({
      [styles.activeForTutorial]: match,
      [styles.focusedForTutorial]: match?.isFocused,
      [styles.turnOffPulse]: match?.turnOffPulse,
    });
  };

  const goToNextTutorialStep = useCallback(() => {
    let nextTutorialStepIndex = tutorialStepIndex;

    while (true) {
      const nextTutorialStep = TUTORIAL_STEPS.at(++nextTutorialStepIndex);

      if (!nextTutorialStep) {
        setTutorialPassed(true);

        return;
      }

      if (nextTutorialStep.isDesktopOnly && !isDesktop) {
        continue;
      }

      if (!tutorialOptions || !nextTutorialStep.checkIsDone?.(tutorialOptions)) {
        setTutorialStepIndex(nextTutorialStepIndex);

        return;
      }
    }
  }, [isDesktop, setTutorialPassed, tutorialOptions, tutorialStepIndex]);

  const borderBelongsToGrid = (border: LevelBorder) => {
    return border.type === LevelBorderType.enum.horizontal
      ? grid.map.has(
          getCellCoordinate({
            x: border.x,
            y: border.y,
          }),
        ) &&
          grid.map.has(
            getCellCoordinate({
              x: border.x,
              y: border.y - 1,
            }),
          )
      : grid.map.has(
          getCellCoordinate({
            x: border.x,
            y: border.y,
          }),
        ) &&
          grid.map.has(
            getCellCoordinate({
              x: border.x - 1,
              y: border.y,
            }),
          );
  };

  const cellBelongsToGrid = (cell: LevelCell) => {
    return Array.from(grid.map.values()).some(({ y, x }) => y === cell.y && x === cell.x);
  };

  const localGetCellAreaIndex = (cell: LevelCell, state = currentState): number => {
    return getCellAreaIndex({
      cell,
      state,
    });
  };

  const localGetCellArea = (cell: LevelCell, state = currentState): LevelArea | null => {
    return getCellArea({
      cell,
      state,
    });
  };

  const getEventBorder = (
    event: PointerEvent | ReactPointerEvent | TouchEvent | ReactTouchEvent,
  ): LevelBorder | null => {
    if (!gridRef.current) {
      return null;
    }

    const eventClientPoint = getEventClientPoint(event);
    const gridBox = gridRef.current.getBoundingClientRect();
    const realCellSize = gridBox.width / gridSize.width;
    const layerX = eventClientPoint.x - gridBox.x;
    const layerY = eventClientPoint.y - gridBox.y;

    let proportionX = (layerX % realCellSize) / realCellSize;
    let proportionY = (layerY % realCellSize) / realCellSize;

    if (proportionX > 0.5) {
      proportionX = 1 - proportionX;
    }

    if (proportionY > 0.5) {
      proportionY = 1 - proportionY;
    }

    const nearVerticalLine = proportionX > 1 - BORDER_HOVER_THRESHOLD || proportionX < BORDER_HOVER_THRESHOLD;
    const nearHorizontalLine = proportionY > 1 - BORDER_HOVER_THRESHOLD || proportionY < BORDER_HOVER_THRESHOLD;

    let border: LevelBorder | null = null;

    if (nearHorizontalLine && proportionY <= proportionX) {
      border = {
        x: Math.floor(layerX / realCellSize),
        y: Math.round(layerY / realCellSize),
        type: LevelBorderType.enum.horizontal,
      };
    } else if (nearVerticalLine && proportionX <= proportionY) {
      border = {
        x: Math.round(layerX / realCellSize),
        y: Math.floor(layerY / realCellSize),
        type: LevelBorderType.enum.vertical,
      };
    }

    if (border && !borderBelongsToGrid(border)) {
      border = null;
    }

    return border;
  };

  const getEventCell = (event: PointerEvent | ReactPointerEvent | TouchEvent | ReactTouchEvent): LevelCell | null => {
    if (!gridRef.current) {
      return null;
    }

    const eventClientPoint = getEventClientPoint(event);
    const gridBox = gridRef.current.getBoundingClientRect();
    const realCellSize = gridBox.width / gridSize.width;
    const layerX = eventClientPoint.x - gridBox.x;
    const layerY = eventClientPoint.y - gridBox.y;

    let cell: LevelCell | null = {
      y: Math.floor(layerY / realCellSize),
      x: Math.floor(layerX / realCellSize),
    };

    if (cell && !cellBelongsToGrid(cell)) {
      cell = null;
    }

    return cell;
  };

  const localIsInsideArea = (border: LevelBorder, state = currentState): boolean => {
    return isInsideArea({
      border,
      state,
      grid,
    });
  };

  const isInsideDialogOrTutorialElements = (event: PointerEvent | ReactPointerEvent | TouchEvent | ReactTouchEvent) =>
    isInsideDialog() ||
    (event.target instanceof Element &&
      event.target.closest(`dialog, .${styles.tutorialOverlay}, .${styles.tutorialKvakusha}`));

  const changeCurrentStateIndex = (newCurrentIndex: number): boolean => {
    if (!(newCurrentIndex in states)) {
      return false;
    }

    const newCurrentState = states.at(newCurrentIndex);

    if (!newCurrentState) {
      return false;
    }

    setCurrentStateIndex(newCurrentIndex);
    setCurrentState(newCurrentState);

    return true;
  };

  const pushState = useCallback(
    (state: LevelState) => {
      setCurrentState(state);
      setCurrentStateIndex(currentStateIndex + 1);
      setStates((states) => [...states.slice(0, currentStateIndex + 1), state]);
    },
    [currentStateIndex],
  );

  const removeBorderInsideAreas = (state: LevelState): LevelState => {
    return {
      ...state,
      borders: state.borders.filter((border) => !localIsInsideArea(border, state)),
    };
  };

  const fillCellInState = useImmutableCallback(
    (
      cell: LevelCell,
      state: LevelState,
      {
        fill: optionsFill,
        mergeIntoAreaIndex,
      }: {
        fill?: LevelCellFill;
        mergeIntoAreaIndex?: number;
      } = {},
    ): LevelState | null => {
      const mergeIntoArea =
        isDefined(mergeIntoAreaIndex) && mergeIntoAreaIndex !== -1 ? state.areas.at(mergeIntoAreaIndex) : null;
      const fill = optionsFill ?? mergeIntoArea?.fill ?? selectedFill;
      const areaIndex = localGetCellAreaIndex(cell, state);
      const area = (areaIndex === -1 ? null : state.areas.at(areaIndex)) ?? {
        cells: [cell],
        fill,
      };
      const areasToMerge = state.areas.filter(
        (otherArea, index) =>
          index === mergeIntoAreaIndex ||
          (isEqual(otherArea.fill, fill) &&
            fill.type === 'biome' &&
            otherArea !== area &&
            otherArea.cells.some(({ y, x }) =>
              NEIGHBOR_OFFSETS.some(({ y: offsetY, x: offsetX }) =>
                [...area.cells, cell].some((cell) => {
                  const isNeighborCell = cell.y + offsetY === y && cell.x + offsetX === x;

                  if (!isNeighborCell) {
                    return false;
                  }

                  const borderBetweenCells = getBorderBetweenCells({ y, x }, cell);

                  return state.borders.every((border) => !isEqual(border, borderBetweenCells));
                }),
              ),
            )),
      );

      if (areaIndex !== -1 && areasToMerge.length === 0 && isEqual(area.fill, fill)) {
        return null;
      }

      tap1Sfx.play();

      const newArea: LevelArea = {
        fill,
        cells: [...area.cells, ...areasToMerge.flatMap(({ cells }) => cells)],
        biomesPool: mergeIntoArea ? mergeIntoArea.biomesPool : area.biomesPool,
      };

      return removeBorderInsideAreas({
        ...state,
        areas: [...state.areas.filter((otherArea) => otherArea !== area && !areasToMerge.includes(otherArea)), newArea],
      });
    },
  );

  const removeCellFromState = (cell: LevelCell, state: LevelState): LevelState | null => {
    const areaIndex = localGetCellAreaIndex(cell, state);
    const area = areaIndex === -1 ? null : state.areas.at(areaIndex);

    if (!area) {
      return null;
    }

    tap1Sfx.play();

    const cellIndex = area.cells.findIndex(({ y, x }) => y === cell.y && x === cell.x);
    const newAreas: LevelArea[] = splitCellsToAreas([
      ...area.cells.slice(0, cellIndex),
      ...area.cells.slice(cellIndex + 1),
    ]).map((cells) => ({
      cells,
      fill: area.fill,
      biomesPool: area.biomesPool,
    }));
    const firstArea = newAreas.at(0);

    if (!firstArea || newAreas.length > 1) {
      return {
        ...state,
        areas: [...currentState.areas.slice(0, areaIndex), ...state.areas.slice(areaIndex + 1), ...newAreas],
      };
    }

    return {
      ...state,
      areas: state.areas.with(areaIndex, firstArea),
    };
  };

  const removeBorderFromState = (border: LevelBorder, state: LevelState): LevelState | null => {
    const borderIndex = state.borders.findIndex((b) => isEqual(border, b));

    if (borderIndex === -1) {
      return null;
    }

    tap3Sfx.play();

    return {
      ...state,
      borders: [...currentState.borders.slice(0, borderIndex), ...currentState.borders.slice(borderIndex + 1)],
    };
  };

  const removeCellAndBorderFromState = (
    cell: LevelCell,
    border: LevelBorder | null,
    state: LevelState,
  ): LevelState | null => {
    const stateAfterRemoveCell = removeCellFromState(cell, state) ?? state;
    const newState = (border && removeBorderFromState(border, stateAfterRemoveCell)) ?? stateAfterRemoveCell;

    return newState === state ? null : newState;
  };

  const replaceColorInState = (oldColor: string, newColor: string): LevelState | null => {
    let replacedAreas = false;
    const newAreas: LevelArea[] = currentState.areas.map((area) => {
      if (area.fill?.type !== 'color' || area.fill.color !== oldColor) {
        return area;
      }

      replacedAreas = true;

      return {
        ...area,
        fill: {
          type: 'color',
          color: newColor,
        },
      };
    });

    if (!replacedAreas) {
      return null;
    }

    return {
      ...currentState,
      areas: newAreas,
    };
  };

  const finishAreaBorders = (state: LevelState, area: LevelArea): LevelState | null => {
    const newState = drawBordersAroundArea({
      area,
      state,
      grid,
    });

    if (!newState) {
      return null;
    }

    tap3Sfx.play();

    return newState;
  };

  const undo = () => {
    if (changeCurrentStateIndex(currentStateIndex - 1)) {
      click1Sfx.play();
    }
  };

  const redo = () => {
    if (changeCurrentStateIndex(currentStateIndex + 1)) {
      click1Sfx.play();
    }
  };

  const restart = () => {
    if (canRestart) {
      click1Sfx.play();

      pushState(startingState);
    }
  };

  const fireKey = useImmutableCallback((key) => {
    if (UNDO_KEYS.includes(key) && (!isTutorial || currentTutorialStep?.allowedActions?.includes('undo'))) {
      undo();

      return;
    }

    if (REDO_KEYS.includes(key) && (!isTutorial || currentTutorialStep?.allowedActions?.includes('redo'))) {
      redo();

      return;
    }

    if (RESTART_KEYS.includes(key) && (!isTutorial || currentTutorialStep?.allowedActions?.includes('restart'))) {
      restart();

      return;
    }
  });

  const handleToggleBiomeInPool: CellFillProps['onToggleBiomeInPool'] = (cell, biome) => {
    const areaIndex = localGetCellAreaIndex(cell);
    const area =
      areaIndex === -1
        ? {
            cells: [cell],
          }
        : currentState.areas.at(areaIndex);

    if (!area) {
      return;
    }

    tap2Sfx.play();

    const biomesPool = area.biomesPool ?? Array.from(grid.biomesPool);
    const newBiomesPool = biomesPool.includes(biome)
      ? biomesPool.filter((poolBiome) => poolBiome !== biome)
      : [...biomesPool, biome];
    const firstBiome = newBiomesPool.at(0);

    const newArea: LevelArea = {
      ...area,
      fill:
        newBiomesPool.length === 1 && firstBiome
          ? {
              type: 'biome',
              biome: firstBiome,
            }
          : area.fill,
      biomesPool: newBiomesPool.length === grid.biomesPool.size ? undefined : newBiomesPool,
    };

    pushState({
      ...currentState,
      areas: areaIndex === -1 ? [...currentState.areas, newArea] : currentState.areas.with(areaIndex, newArea),
    });
  };

  const handleGridHover = useImmutableCallback((event: PointerEvent | TouchEvent) => {
    if (isInsideDialogOrTutorialElements(event)) {
      setHoveredCell(null);
      setHoveredBorder(null);

      return;
    }

    event.preventDefault();

    const eventClientPoint = getEventClientPoint(event);
    const root = rootRef.current;

    if (root) {
      root.style.setProperty('--cursor-position-x', getCssSizeValue(eventClientPoint.x));
      root.style.setProperty('--cursor-position-y', getCssSizeValue(eventClientPoint.y));
    }

    if (editMode === 'draw') {
      const cell = getEventCell(event);

      setHoveredCell((hoveredCell) => (isEqual(hoveredCell, cell) ? hoveredCell : cell));

      const clickedCell = clickedCellRef.current;

      if (!clickedButton || !clickedCell || !cell) {
        return;
      }

      setCurrentState((currentState) => {
        const cellArea = localGetCellArea(cell, currentState);

        if (!isCellAllowedToModify(cell)) {
          return currentState;
        }

        let newState: LevelState | null = null;

        const clickedCellArea = localGetCellArea(clickedCell, currentState);

        if (cellArea !== clickedCellArea) {
          newState = fillCellInState(cell, currentState, {
            mergeIntoAreaIndex: localGetCellAreaIndex(clickedCell, currentState),
          });
        }

        return newState ?? currentState;
      });

      return;
    }

    if (editMode === 'border') {
      let border = getEventBorder(event);

      if (border && !isBorderAllowedToModify(border)) {
        border = null;
      }

      setHoveredBorder((hoveredBorder) => (isEqual(hoveredBorder, border) ? hoveredBorder : border));
      setHoveredCell((hoveredCell) => {
        if (border) {
          return null;
        }

        const cell = getEventCell(event);

        return isEqual(hoveredCell, cell) ? hoveredCell : cell;
      });

      return;
    }

    if (editMode === 'erase') {
      const cell = getEventCell(event);
      let border = getEventBorder(event);

      setHoveredCell((hoveredCell) => (isEqual(hoveredCell, cell) ? hoveredCell : cell));

      if (!clickedCellRef.current || !cell || !isCellAllowedToModify(cell)) {
        return;
      }

      if (border && !isBorderAllowedToModify(border)) {
        border = null;
      }

      setCurrentState((currentState) => {
        const newState = removeCellAndBorderFromState(cell, border, currentState);

        if (newState) {
          setCurrentState(newState);
        }

        return newState ?? currentState;
      });

      return;
    }

    if (editMode === 'selectHintCell') {
      const cell = getEventCell(event);

      setHoveredCell((hoveredCell) => (isEqual(hoveredCell, cell) ? hoveredCell : cell));

      return;
    }
  });

  const handleGridPointerDown = (event: ReactPointerEvent) => {
    const clickedButton = event.buttons & 1 ? 'primary' : event.buttons & 2 ? 'secondary' : null;

    setClickedButton(clickedButton);

    if (
      keyboardActionIntervalRef.current ||
      clickedCellRef.current ||
      isInsideDialogOrTutorialElements(event) ||
      !editModeAllowed ||
      (event.target instanceof Element && event.target.closest(`[${BIOMES_POOL_DATA_ATTRIBUTE}]`))
    ) {
      return;
    }

    let newEditMode = editMode;

    if (
      (editMode === 'draw' || editMode === 'border' || editMode === 'erase') &&
      clickedButton === 'secondary' &&
      (!isTutorial || currentTutorialStep?.allowedEditModes?.includes('erase'))
    ) {
      newEditMode = 'erase';
      beforeEraseModeRef.current = editMode;

      setEditMode(newEditMode);
    }

    windowSelectionController.freeze();

    if (newEditMode === 'draw') {
      const cell = getEventCell(event);

      if (!cell) {
        return;
      }

      const isAllowedToModify = isCellAllowedToModify(cell);
      const cellArea = localGetCellArea(cell);

      if (isAllowedToModify || !cellArea?.fill || isFillAllowed(cellArea.fill)) {
        clickedCellRef.current = cell;
      }

      if (!isAllowedToModify) {
        return;
      }

      let newState: LevelState | null = null;

      if (clickedButton === 'primary' && !cellArea?.fill) {
        newState = fillCellInState(cell, currentState);
      }

      if (newState) {
        setCurrentState(newState);
      }

      return;
    }

    if (newEditMode === 'border') {
      const border = getEventBorder(event);

      if (!border || !isBorderAllowedToModify(border)) {
        return;
      }

      const borderIndex = currentState.borders.findIndex(
        ({ x, y, type }) => x === border.x && y === border.y && type === border.type,
      );

      tap3Sfx.play();

      pushState({
        ...currentState,
        borders:
          borderIndex === -1
            ? [...currentState.borders, border]
            : [...currentState.borders.slice(0, borderIndex), ...currentState.borders.slice(borderIndex + 1)],
      });

      return;
    }

    if (newEditMode === 'erase') {
      const cell = getEventCell(event);
      let border = getEventBorder(event);

      if (!cell || !isCellAllowedToModify(cell)) {
        return;
      }

      if (border && !isBorderAllowedToModify(border)) {
        border = null;
      }

      clickedCellRef.current = cell;

      const newState = removeCellAndBorderFromState(cell, border, currentState);

      if (newState) {
        setCurrentState(newState);
      }

      return;
    }

    if (newEditMode === 'selectHintCell') {
      const cell = getEventCell(event);

      if (!cell) {
        return;
      }

      clickedCellRef.current = cell;

      return;
    }
  };

  const handleGridPointerUp = useImmutableCallback(async (event: MouseEvent) => {
    windowSelectionController.unfreeze();

    const clickedCell = clickedCellRef.current;

    clickedCellRef.current = null;

    setClickedButton(null);

    if (editMode === 'erase' && clickedButton === 'secondary') {
      setEditMode(beforeEraseModeRef.current);
    }

    if (isInTemporaryState) {
      pushState(currentState);
    } else if (
      hoveredCell &&
      event.shiftKey &&
      (!isTutorial || currentTutorialAllowedCellsToFinishAreaBorders.some((cell) => isEqual(cell, hoveredCell)))
    ) {
      const hoveredAreaIndex = localGetCellAreaIndex(hoveredCell);
      const hoveredArea: LevelArea = (hoveredAreaIndex === -1 ? null : currentState.areas.at(hoveredAreaIndex)) ?? {
        cells: [hoveredCell],
      };

      const newState = finishAreaBorders(currentState, hoveredArea);

      if (newState) {
        pushState(newState);
      }
    } else if (
      editMode === 'draw' &&
      clickedCell &&
      clickedButton === 'primary' &&
      isCellAllowedToModify(clickedCell)
    ) {
      const newState = fillCellInState(clickedCell, currentState);

      if (newState) {
        pushState(newState);
      }
    }
  });

  const handleGridKeydown = (event: KeyboardEvent) => {
    if (keyboardActionIntervalRef.current || clickedCellRef.current || isInsideDialog()) {
      return;
    }

    if (event.key === 'Control') {
      setIsAreaInfoShown(true);
    }

    const { key } = event;

    const fire = () => {
      fireKey(key);
    };

    keyboardActionIntervalRef.current = window.setInterval(fire, KEYBOARD_FIRE_RATE);

    fire();
  };

  const handleGridKeyup = (event: KeyboardEvent) => {
    if (event.key === 'Control') {
      setIsAreaInfoShown(false);
    }

    window.clearInterval(keyboardActionIntervalRef.current);

    keyboardActionIntervalRef.current = undefined;
  };

  const handleWheel = (event: WheelEvent) => {
    if (
      keyboardActionIntervalRef.current ||
      clickedCellRef.current ||
      isInsideDialog() ||
      isTutorial ||
      isInsideScrollableElement(event)
    ) {
      return;
    }

    setSelectedFill((selectedFill) => {
      const fills: LevelCellFill[] = [
        ...customColors.map(
          (color) =>
            ({
              type: 'color',
              color,
            }) as const,
        ),
        ...Array.from(grid.biomesPool).map(
          (biome) =>
            ({
              type: 'biome',
              biome,
            }) as const,
        ),
      ];
      const selectedFillIndex = fills.findIndex((fill) => isEqual(fill, selectedFill));

      if (selectedFillIndex === -1) {
        return selectedFill;
      }

      const nextSelectedFill = fills.at((selectedFillIndex + Math.sign(event.deltaY) + fills.length) % fills.length);

      if (!nextSelectedFill) {
        return selectedFill;
      }

      tap2Sfx.play();

      return nextSelectedFill;
    });
  };

  const actions: Action[] = [
    {
      type: 'editMode',
      mode: 'draw',
      icon: <BrushIcon />,
      hint: 'Окрасить область',
    },
    {
      type: 'editMode',
      mode: 'border',
      icon: <FrameIcon />,
      hint: 'Обозначить границы',
    },
    {
      type: 'editMode',
      mode: 'erase',
      icon: <EraserIcon />,
      hint: (
        <span>
          Очистка области (<RightMouseButtonIcon />)
        </span>
      ),
    },
    {
      type: 'click',
      actionType: 'settings',
      icon: <SettingsIcon />,
      hint: 'Настройки',
      onClick: () => {
        settingsDialog.open();
      },
    },
    {
      type: 'click',
      actionType: 'undo',
      icon: <ArrowBackUpIcon />,
      hint: `Назад${isTutorial ? '' : ` (${UNDO_KEYS[0]})`}`,
      disabled: currentStateIndex === 0,
      onClick: undo,
    },
    {
      type: 'click',
      actionType: 'redo',
      icon: <ArrowForwardUpIcon />,
      hint: `Вперед${isTutorial ? '' : ` (${REDO_KEYS[0]})`}`,
      disabled: currentStateIndex === states.length - 1,
      onClick: redo,
    },
    {
      type: 'click',
      actionType: 'restart',
      icon: <RotateClockwiseIcon />,
      hint: `Начать заново${isTutorial ? '' : ` (${RESTART_KEYS[0]})`}`,
      disabled: !canRestart,
      onClick: restart,
    },
    ...(isSetSolved
      ? ([
          {
            type: 'click',
            actionType: 'story',
            icon: <BookIcon />,
            hint: 'Прочитать отрывок',
            onClick: onOpenStory,
          },
        ] as const)
      : ([
          {
            type: 'click',
            actionType: 'rules',
            icon: <HelpIcon />,
            hint: 'Правила',
            isMobileOnly: true,
            onClick: () => {
              rulesDialog.open();
            },
          },
          {
            type: 'click',
            actionType: 'help',
            icon: <HelpIcon />,
            hint: 'Помощь',
            isDesktopOnly: true,
            onClick: () => {
              helpDialog.open();
            },
          },
        ] as const)),
    ...(hasAccessToSolutionRequest
      ? ([
          {
            type: 'click',
            actionType: 'solve',
            icon: <CalculatorIcon />,
            hint: 'Решить',
            onClick: async () => {
              pushState(getStateFromSolution(grid, await onRequestSolution()));
            },
          },
        ] as const)
      : []),
  ];

  const backButton = (
    <ButtonLink className={styles.backButton} variant="outlined" href={urls.ROOT} iconLeft={<MapIcon />}>
      Карта
    </ButtonLink>
  );

  const renderRules = (ref?: HtmlElementRef<HTMLDivElement>) => (
    <Rules
      ref={ref}
      zoneNumber={grid.zone}
      biomesWithErrors={biomesWithErrors}
      objectsWithErrors={objectsWithErrors}
      getBiomeRulesClassName={(biomeType) =>
        getTutorialElementClasses({
          type: 'biomeRules',
          biomeType,
        })
      }
      getObjectRulesClassName={(objectType) =>
        getTutorialElementClasses({
          type: 'objectRules',
          objectType,
        })
      }
      filterObject={(objectType) => levelObjects.has(objectType)}
    />
  );

  useGlobalListener('keydown', getWindow(), handleGridKeydown);
  useGlobalListener('keyup', getWindow(), handleGridKeyup);
  useGlobalListener('pointermove', getWindow(), handleGridHover);
  useGlobalListener('pointerup', getWindow(), handleGridPointerUp);
  useGlobalListener('wheel', getWindow(), handleWheel);

  useSyncCssAnimation({
    animationName: [styles.polygonFocusOutline, styles.focusOutline],
  });

  useLayoutEffect(() => {
    return addEventListener(window, 'touchmove', handleGridHover, {
      passive: false,
    });
  }, [handleGridHover]);

  useLayoutEffect(() => {
    setIsHydrated(true);
  }, []);

  useLayoutEffect(() => {
    if (isInTemporaryState && !clickedButton) {
      pushState(currentState);
    }
  }, [clickedButton, currentState, isInTemporaryState, pushState]);

  useLayoutEffect(() => {
    setSavedState(currentStatesState);
  }, [currentStatesState, setSavedState]);

  useLayoutEffect(() => {
    if (!isTutorial || !tutorialOptions || !currentTutorialStep) {
      return;
    }

    const isDone = currentTutorialStep.checkIsDone?.(tutorialOptions);

    if (isDone) {
      goToNextTutorialStep();
    }
  }, [currentTutorialStep, goToNextTutorialStep, isTutorial, tutorialOptions]);

  useLayoutEffect(() => {
    if (isEqual(solution, prevSolutionRef.current) || isInTemporaryState) {
      return;
    }

    prevSolutionRef.current = solution;

    if (!solution) {
      return;
    }

    onSolveLevel(solution);
  }, [isInTemporaryState, onSolveLevel, solution]);

  useLayoutEffect(() => {
    const hasActiveRules = currentTutorialActiveElements.some(
      ({ type }) => type === 'biomeRules' || type === 'objectRules',
    );

    if (hasActiveRules) {
      rulesRef.current?.querySelector(`.${styles.focusedForTutorial}`)?.scrollIntoView({
        block: 'center',
      });
    }
  }, [currentTutorialActiveElements]);

  if (!isHydrated) {
    return null;
  }

  return (
    <div
      ref={rootRef}
      className={clsx(
        styles.root,
        {
          [styles.hasHoverAction]:
            (hoveredBorder || hoveredCell) &&
            (!isTutorial ||
              (['draw', 'border', 'erase'] as const).some((mode) =>
                currentTutorialStep?.allowedEditModes?.includes(mode),
              )),
          [styles.draw]: editMode === 'draw' && hoveredCell && editModeAllowed,
          [styles.erase]: editMode === 'erase' && hoveredCell && editModeAllowed,
        },
        className,
      )}
      style={{
        '--grid-width': gridSize.width,
        '--grid-height': gridSize.height,
      }}
      onContextMenu={(event) => {
        event.preventDefault();
      }}
    >
      <Flex className={styles.left} direction="column" alignItems="center" justifyContent="center">
        {backButton}

        <Flex
          className={clsx(
            styles.buttons,
            getTutorialElementClasses({
              type: 'buttons',
            }),
          )}
          direction="column"
          alignItems="center"
          justifyContent="center"
        >
          <div
            className={clsx(
              styles.colors,
              styles.squaresGrid,
              getTutorialElementClasses({
                type: 'colors',
              }),
            )}
          >
            {customColors.map((color, index) => {
              const isSelected = selectedFill.type === 'color' && selectedFill.color === color;
              const isClickable = !isSelected && isFillAllowed({ type: 'color', color });

              return (
                <div
                  key={index}
                  className={clsx(
                    styles.color,
                    {
                      [styles.active]: isSelected,
                      [styles.clickable]: isClickable,
                    },
                    getTutorialElementClasses({
                      type: 'color',
                      color,
                    }),
                  )}
                  style={{
                    '--color': color,
                  }}
                  onClick={
                    isClickable
                      ? (e) => {
                          if (e.target instanceof Element && e.target.closest('svg')) {
                            return;
                          }

                          tap2Sfx.play();

                          setEditMode('draw');
                          setSelectedFill({
                            type: 'color',
                            color,
                          });
                        }
                      : undefined
                  }
                >
                  {!isTutorial && (
                    <Flex className={styles.editIconContainer}>
                      <PencilIcon
                        className={styles.editIcon}
                        onClick={(e) => {
                          if (
                            e.currentTarget instanceof Element &&
                            e.currentTarget.nextElementSibling instanceof HTMLInputElement
                          ) {
                            tap2Sfx.play();

                            e.currentTarget.nextElementSibling.showPicker();
                          }
                        }}
                      />

                      <CustomColorInput
                        color={color}
                        onInput={(newColor) => {
                          const newState = replaceColorInState(color, newColor);

                          setCustomColors((colors) => colors.with(index, newColor));

                          if (newState) {
                            setCurrentState(newState);
                          }

                          if (isSelected) {
                            setSelectedFill({
                              type: 'color',
                              color: newColor,
                            });
                          }
                        }}
                        onChange={() => {
                          if (isInTemporaryState) {
                            pushState(currentState);
                          }
                        }}
                      />
                    </Flex>
                  )}
                </div>
              );
            })}
          </div>

          <div
            className={clsx(
              styles.biomes,
              styles.squaresGrid,
              getTutorialElementClasses({
                type: 'biomes',
              }),
            )}
          >
            {Array.from(grid.biomesPool).map((biomeType) => {
              const isSelected = selectedFill.type === 'biome' && selectedFill.biome === biomeType;
              const isClickable = !isSelected && isFillAllowed({ type: 'biome', biome: biomeType });

              return (
                <div
                  key={biomeType}
                  className={clsx(
                    styles.biome,
                    getTutorialElementClasses({
                      type: 'biome',
                      biome: biomeType,
                    }),
                  )}
                  onClick={
                    isClickable
                      ? () => {
                          tap2Sfx.play();

                          setEditMode('draw');
                          setSelectedFill({
                            type: 'biome',
                            biome: biomeType,
                          });
                        }
                      : undefined
                  }
                >
                  <div
                    className={clsx(styles.imageContainer, {
                      [styles.active]: isSelected,
                      [styles.clickable]: isClickable,
                    })}
                  >
                    <Image className={styles.image} src={BIOME_IMAGES[biomeType]} alt={biomeType} />
                  </div>

                  <div className={styles.hint}>{BIOME_NAMES[biomeType]}</div>
                </div>
              );
            })}
          </div>

          <div className={clsx(styles.actions, styles.squaresGrid)}>
            {actions.map((action) => {
              const key = action.type === 'editMode' ? action.mode : action.actionType;
              const isSelected = action.type === 'editMode' && editMode === action.mode;
              const isClickable =
                !isSelected &&
                !action.disabled &&
                (!isTutorial ||
                  (action.type === 'editMode'
                    ? currentTutorialStep?.allowedEditModes?.includes(action.mode)
                    : [...(currentTutorialStep?.allowedActions ?? []), 'settings', 'help'].includes(
                        action.actionType,
                      )));

              return (
                <Flex
                  key={key}
                  className={clsx(
                    styles.actionContainer,
                    {
                      [styles.isMobileOnly]: action.isMobileOnly,
                      [styles.isDesktopOnly]: action.isDesktopOnly,
                    },
                    getTutorialElementClasses(
                      action.type === 'editMode'
                        ? {
                            type: 'editModeAction',
                            mode: action.mode,
                          }
                        : {
                            type: 'clickAction',
                            actionType: action.actionType,
                          },
                    ),
                  )}
                  data-action-type={key}
                >
                  <button
                    className={clsx(styles.action, {
                      [styles.active]: isSelected,
                      [styles.clickable]: isClickable,
                    })}
                    disabled={action.disabled}
                    onClick={
                      isClickable
                        ? () => {
                            if (action.type === 'editMode') {
                              tap2Sfx.play();

                              setEditMode(action.mode);
                            } else {
                              action.onClick();
                            }
                          }
                        : undefined
                    }
                  >
                    {action.icon}
                  </button>

                  {action.type === 'click' && isDefined(action.count) && (
                    <Flex className={styles.actionCount} alignItems="center" justifyContent="center">
                      <Text>{action.count}</Text>
                    </Flex>
                  )}

                  <div className={styles.hint}>{action.hint}</div>
                </Flex>
              );
            })}
          </div>
        </Flex>
      </Flex>

      <Flex
        className={styles.gridContainer}
        alignItems="center"
        justifyContent="center"
        onPointerDown={handleGridPointerDown}
      >
        <LevelGrid
          ref={gridRef}
          className={clsx(
            styles.grid,
            getTutorialElementClasses({
              type: 'grid',
            }),
          )}
          grid={grid}
          state={currentState}
          errors={errors}
          needToShowBiomesPool={!isTutorial || currentTutorialAllowedBiomePoolsToEdit.length > 0}
          getIsCellHovered={({ x, y }) => {
            if (!isDefined(hoveredCell)) {
              return false;
            }

            if (x === hoveredCell.x && y === hoveredCell.y) {
              return true;
            }

            const area = localGetCellArea({ x, y });

            return (
              editMode !== 'erase' &&
              isDefined(area) &&
              area.cells.some((cell) => cell.x === hoveredCell.x && cell.y === hoveredCell.y)
            );
          }}
          getIsBorderHovered={(border) => isEqual(border, hoveredBorder)}
          getAllowedBiomesToToggle={({ x, y }) =>
            isTutorial
              ? (currentTutorialAllowedBiomePoolsToEdit.find(({ cell }) => cell.x === x && cell.y === y)?.biomes ?? [])
              : Array.from(grid.biomesPool)
          }
          onToggleBiomeInPool={handleToggleBiomeInPool}
        >
          {currentTutorialActiveElements.map((element, index) => {
            if (element.type !== 'mapPolygon' || !element.isFocused) {
              return;
            }

            const { narrowPath, widePath } = getPolygonOutlinePaths(element.points);

            return (
              <path
                key={index}
                className={clsx(styles.focusedPolygonForTutorial, {
                  [styles.turnOffPulse]: element.turnOffPulse,
                })}
                style={{
                  '--focus-outline-narrow-d': `path(${JSON.stringify(narrowPath)})`,
                  '--focus-outline-wide-d': `path(${JSON.stringify(widePath)})`,
                }}
              />
            );
          })}
        </LevelGrid>

        {isAreaInfoShown && hoveredCell && (
          <Flex className={styles.areaInfo} direction="column" gap={1}>
            <Flex gap={2} alignItems="center">
              <ChartCohortIcon />

              <Text>Клеток: {hoveredAreaInfo.cellsCount}</Text>
            </Flex>

            <Flex gap={2} alignItems="center">
              <PawIcon />

              <Text>Объектов: {hoveredAreaInfo.objectsCount}</Text>
            </Flex>
          </Flex>
        )}
      </Flex>

      <Flex className={styles.right} direction="column" justifyContent="center">
        <Flex className={styles.levelsAndBackButton}>
          {backButton}

          <Flex
            className={clsx(
              styles.levels,
              getTutorialElementClasses({
                type: 'levels',
              }),
            )}
            gap={3}
            alignItems="center"
          >
            {levels.map((level, index) => {
              const isAttempted = index === 0 || levels.at(index - 1)?.isSolved;
              const hasAccessToLevel = level.isSolved || isAttempted;

              return (
                <Flex
                  key={level.grid.level}
                  className={clsx(styles.level, {
                    [styles.active]: level.grid.level === grid.level,
                    [styles.isSolved]: level.isSolved,
                    [styles.isAttempted]: isAttempted && !levels.at(index + 1)?.isSolved,
                    [styles.hasAccessToLevel]: hasAccessToLevel,
                  })}
                  direction="column"
                  alignItems="center"
                  justifyContent="center"
                  onClick={
                    hasAccessToLevel
                      ? () => {
                          tap2Sfx.play();

                          onChangeLevel(level.grid.level);
                        }
                      : undefined
                  }
                >
                  <Text className={styles.number}>{level.grid.level}</Text>

                  <Flex className={styles.difficulty} alignItems="center">
                    <Text>{level.grid.difficulty}</Text>

                    <StarIcon />
                  </Flex>
                </Flex>
              );
            })}
          </Flex>
        </Flex>

        <div
          className={clsx(
            styles.card,
            styles.rulesCard,
            getTutorialElementClasses({
              type: 'rules',
            }),
          )}
        >
          <div className={styles.rules}>{renderRules(rulesRef)}</div>
        </div>

        {!isTutorial && settings.showControlsPanel && (
          <div className={clsx(styles.card, styles.controlsCard)}>
            <Flex className={styles.controls} direction="column" gap={4}>
              <Flex alignItems="center" justifyContent="spaceBetween">
                <Text type="h3">Управление</Text>

                <XIcon
                  hoverColor="var(--text-muted)"
                  onClick={() => {
                    tap2Sfx.play();

                    setSetting('showControlsPanel', false);
                    controlsHiddenDialog.open({
                      withSfx: false,
                    });
                  }}
                />
              </Flex>

              <Flex direction="column" gap={2}>
                <ul>
                  <li>
                    <Text>
                      Для быстрой очистки окраски или границ зажмите
                      <span title="Правая клавиша мыши">
                        <RightMouseButtonIcon />
                      </span>
                    </Text>
                  </li>

                  <li>
                    <Text>
                      Для заполнения границ вокруг области нажмите <b>Shift</b> +
                      <span title="Левая клавиша мыши">
                        <LeftMouseButtonIcon />
                      </span>
                    </Text>
                  </li>

                  <li>
                    <Text>
                      Для просмотра информации об области зажмите <b>Ctrl</b> и наведите на область
                    </Text>
                  </li>

                  <li>
                    <Text>Для быстрого переключения окраски используйте колесо мыши</Text>
                  </li>
                </ul>
              </Flex>
            </Flex>
          </div>
        )}
      </Flex>

      {isTutorial && (
        <>
          <div className={styles.tutorialOverlay} />

          {currentTutorialStep?.kvakusha && (
            <TutorialKvakusha
              className={styles.tutorialKvakusha}
              kvakusha={currentTutorialStep.kvakusha}
              isGridActive={isDefined(getTutorialActiveElement({ type: 'grid' }))}
              isLastStep={tutorialStepIndex === TUTORIAL_STEPS.length - 1}
              goToNextStep={currentTutorialStep.checkIsDone ? undefined : goToNextTutorialStep}
            />
          )}
        </>
      )}

      <Dialog title="Настройки" width={600} {...settingsDialog.componentProps}>
        <SettingsDialogContent />
      </Dialog>

      <Dialog title="Помощь" width={600} height={800} {...helpDialog.componentProps}>
        <StartingRules
          exampleGrids={exampleGrids}
          finishActionContent="Закрыть"
          onFinish={() => {
            helpDialog.close({
              withSfx: false,
            });
          }}
        />
      </Dialog>

      <Dialog title="Помощь" width={600} height={800} open={startTutorialDialog.isOpen}>
        <StartingRules
          exampleGrids={exampleGrids}
          hasBackToMapButton
          onFinish={() => {
            startTutorialDialog.close({
              withSfx: false,
            });

            setTimeout(() => {
              setTutorialStepIndex(0);
            }, 200);
          }}
        />
      </Dialog>

      <Dialog title="Правила" width={600} height={800} {...rulesDialog.componentProps}>
        {renderRules()}
      </Dialog>

      <Dialog title="Памятка скрыта" width={450} {...controlsHiddenDialog.componentProps}>
        <Text>Вы можете снова включить памятку в настройках</Text>
      </Dialog>
    </div>
  );
};
