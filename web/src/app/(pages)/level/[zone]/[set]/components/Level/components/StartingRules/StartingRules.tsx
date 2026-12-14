import clsx from 'clsx';
import Image from 'next/image';
import { FC, ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { BiomeType, Grid as GridType, ObjectType } from 'shared/types/game';
import { ExampleGrids } from 'shared/utils/game/gridFiles';
import { Solver } from 'shared/utils/game/solver/Solver';

import styles from './StartingRules.module.scss';

import { RulesGrid } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/StartingRules/RulesGrid';
import { BIOME_NAMES, OBJECT_NAMES } from '@/app/(pages)/level/[zone]/[set]/components/Level/constants';
import { LevelState } from '@/app/(pages)/level/[zone]/[set]/components/Level/types';
import {
  drawBordersAroundArea,
  getStateFromGrid,
  getStateFromSolver,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/utils/state';
import { Button } from '@/app/components/Button';
import { ButtonLink } from '@/app/components/ButtonLink';
import { DialogActions } from '@/app/components/DialogActions';
import { Text } from '@/app/components/Text';
import { BIOME_IMAGES, OBJECT_IMAGES } from '@/app/constants/images';
import { urls } from '@/app/constants/urls';
import { Flex } from '@/common/components/Flex';
import { Grid } from '@/common/components/Grid';
import { usePrevious } from '@/common/hooks/use-previous';
import { WithClassName } from '@/common/types/react';

type StartingRulesProps = WithClassName & {
  exampleGrids: ExampleGrids;
  hasBackToMapButton?: boolean;
  finishActionContent?: string;
  onFinish: () => unknown;
};

const getExampleGridState = (grid: GridType): LevelState => {
  const solver = new Solver(grid);

  solver.mergeSameTypeNeighborAreas();

  let state = getStateFromSolver(solver);

  for (const area of state.areas) {
    state =
      drawBordersAroundArea({
        area,
        state,
        grid,
      }) ?? state;
  }

  return state;
};

const BASE_BIOMES = [BiomeType.enum.Water, BiomeType.enum.Savanna, BiomeType.enum.Desert, BiomeType.enum.Grass];
const BASE_OBJECTS = [ObjectType.enum.Frog, ObjectType.enum.Fish, ObjectType.enum.Bird, ObjectType.enum.Zebra];
const STEPS: (ReactNode | ((exampleGrids: ExampleGrids) => ReactNode))[] = [
  (exampleGrids) => (
    <>
      <Text>
        В дневнике Квака вы встретите головоломки по заполнению клеток игрового поля различными типами областей. Также в
        этих клетках могут находиться разные животные. Ваша цель — разделить поле таким образом, чтобы у всех областей и
        у всех животных выполнялись заданные условия.
      </Text>

      <RulesGrid caption="Пример уровня" grid={exampleGrids.level} state={getStateFromGrid(exampleGrids.level)} />

      <Text>
        Каждый уровень представляет из себя набор соединенных клеток, в некоторых из которых может присутствовать
        животное или страница дневника. Ваша задача — раскрасить каждую клетку в один из заданных типов областей таким
        образом, чтобы в каждой области было хотя бы одно животное, и все правила типов областей и животных выполнялись.
      </Text>

      <RulesGrid
        caption="Пример завершенного уровня"
        grid={exampleGrids.solution}
        state={getExampleGridState(exampleGrids.solution)}
      />
    </>
  ),

  <>
    <Text>
      В каждом уровне есть палитра типов областей, которой нужно раскрасить игровое поле, тем самым разделив его на
      области. У разгаданного уровня каждая клетка должна быть раскрашена одним типом области.
    </Text>

    <Text>
      2 области одного типа не могут находиться рядом друг с другом. Соответственно, если 2 клетки рядом окрашены одним
      типом области, то они принадлежат одной области. На поле может присутствовать несколько областей одного типа, а
      также не каждый тип области из палитры обязан присутствовать на поле.
    </Text>

    <Text>
      В начале доступны 4 типа области: {BASE_BIOMES.map((biome) => BIOME_NAMES[biome]).join(', ')}. По мере прохождения
      будут становиться доступны новые типы областей.
    </Text>

    <Grid className={styles.gallery} columnsTemplate={`repeat(${BASE_BIOMES.length}, 1fr)`}>
      {BASE_BIOMES.map((biome) => (
        <Flex key={biome} direction="column" gap={2} alignItems="center">
          <Image src={BIOME_IMAGES[biome]} alt={BIOME_NAMES[biome]} />

          <Text type="r4" fontStyle="italic">
            {BIOME_NAMES[biome]}
          </Text>
        </Flex>
      ))}
    </Grid>

    <Text>
      Главное правило каждой области — в ней должно быть как минимум 1 животное. Также у каждых типов областей есть и
      свои правила. Их можно будет посмотреть при решении каждого уровня в панели быстрого доступа.
    </Text>
  </>,

  <>
    <Text>
      Также на поле располагаются различные животные и страница дневника Квака. В начале доступны 4 типа животных:{' '}
      {BASE_OBJECTS.map((object) => OBJECT_NAMES[object]).join(', ')}. По мере прохождения будут становиться доступны
      новые животные, а также у уже известных животных правила могут расширяться из-за появления новых типов областей и
      животных.
    </Text>

    <Grid className={styles.gallery} columnsTemplate={`repeat(${BASE_OBJECTS.length}, 1fr)`}>
      {BASE_OBJECTS.map((object) => (
        <Flex key={object} direction="column" gap={2} alignItems="center">
          <Image src={OBJECT_IMAGES[object]} alt={OBJECT_NAMES[object]} />

          <Text type="r4" fontStyle="italic">
            {OBJECT_NAMES[object]}
          </Text>
        </Flex>
      ))}
    </Grid>

    <Text>
      У каждого животного есть свои правила, которые можно будет посмотреть при решении каждого уровня в панели быстрого
      доступа.
    </Text>
  </>,
];

export const StartingRules: FC<StartingRulesProps> = (props) => {
  const { className, exampleGrids, hasBackToMapButton, finishActionContent, onFinish } = props;

  const [stepIndex, setStepIndex] = useState(0);

  const prevStepIndex = usePrevious(stepIndex);

  const rootRef = useRef<HTMLDivElement | null>(null);

  const isLastStep = stepIndex === STEPS.length - 1;
  const content = STEPS[stepIndex];

  useLayoutEffect(() => {
    if (prevStepIndex !== stepIndex) {
      rootRef.current?.closest('[data-dialog-content]')?.scrollTo({
        top: 0,
      });
    }
  }, [prevStepIndex, stepIndex]);

  return (
    <Flex ref={rootRef} className={clsx(styles.root, className)} direction="column" gap={4} childMinSize="unset">
      {typeof content === 'function' ? content(exampleGrids) : content}

      <DialogActions className={styles.actions}>
        {stepIndex > 0 ? (
          <Button
            variant="outlined"
            onClick={() => {
              setStepIndex((stepIndex) => stepIndex - 1);
            }}
          >
            Назад
          </Button>
        ) : (
          hasBackToMapButton && (
            <ButtonLink variant="outlined" href={urls.ROOT}>
              К карте
            </ButtonLink>
          )
        )}

        <Button
          onClick={() => {
            if (isLastStep) {
              onFinish();
            } else {
              setStepIndex((stepIndex) => stepIndex + 1);
            }
          }}
        >
          {isLastStep ? (finishActionContent ?? 'Приступить') : 'Далее'}
        </Button>
      </DialogActions>
    </Flex>
  );
};
