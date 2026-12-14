'use client';

import { useMutation } from '@tanstack/react-query';
import { FC, useState } from 'react';
import { ExampleGrids } from 'shared/utils/game/gridFiles';

import { LevelSolvedDialogContent } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/LevelSolvedDialogContent';
import { Rules } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/Rules';
import { SetSolvedDialogContent } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/SetSolvedDialogContent';
import { Solution, SolutionProps } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/Solution';
import { LevelInfo } from '@/app/(pages)/level/[zone]/[set]/page';
import { Dialog } from '@/app/components/Dialog';
import { useDialog } from '@/app/hooks/use-dialog';
import { useSfx } from '@/app/hooks/use-sfx';
import { useTRPC, useTRPCClient } from '@/app/trpc/browser';
import { WithClassName } from '@/common/types/react';

type LevelProps = WithClassName & {
  levels: LevelInfo[];
  exampleGrids: ExampleGrids;
  isNewZone: boolean;
  hasAccessToSolutionRequest: boolean;
};

const getFirstNonSolvedLevelIndex = (levels: LevelInfo[]) => levels.findIndex(({ isSolved }) => !isSolved);

export const Level: FC<LevelProps> = (props) => {
  const { className, levels: propsLevels, exampleGrids, isNewZone, hasAccessToSolutionRequest } = props;

  const [levels, setLevels] = useState(propsLevels);
  const [levelIndex, setLevelIndex] = useState(() => getFirstNonSolvedLevelIndex(levels));

  const { grid, isSolved } = levels.at(levelIndex) as LevelInfo;
  const levelId = `${grid.zone}x${grid.set}x${grid.level}`;

  const levelSolvedDialog = useDialog();
  const setSolvedDialog = useDialog({
    initialOpen: getFirstNonSolvedLevelIndex(levels) === -1,
  });
  const rulesChangesDialog = useDialog({
    initialOpen: isNewZone && grid.zone > 2,
  });

  const trpc = useTRPC();
  const trpcClient = useTRPCClient();
  const { mutateAsync: solveLevel } = useMutation(trpc.solveLevel.mutationOptions());

  const successSfx = useSfx('success1');

  const handleSolveLevel: SolutionProps['onSolveLevel'] = async (solution) => {
    const { code, isValid } = await solveLevel({
      levelId,
      solution,
    });

    if (!isValid) {
      return;
    }

    successSfx.play();

    const newLevels =
      code === 'existing'
        ? levels
        : levels.map((level) =>
            level.grid.level === grid.level
              ? {
                  ...level,
                  isSolved: true,
                }
              : level,
          );
    const newLevelIndex = getFirstNonSolvedLevelIndex(newLevels);

    setLevels(newLevels);

    if (newLevelIndex === -1) {
      setSolvedDialog.open();
    } else {
      levelSolvedDialog.open();
    }
  };

  return (
    <>
      <Solution
        className={className}
        key={levelId}
        levelId={levelId}
        isSetSolved={getFirstNonSolvedLevelIndex(levels) === -1}
        isTutorial={levelId === '1x1x1' && !isSolved}
        grid={grid}
        exampleGrids={exampleGrids}
        levels={levels}
        hasAccessToSolutionRequest={hasAccessToSolutionRequest}
        onChangeLevel={(levelNumber) => {
          setLevelIndex((levelIndex) => {
            const newLevelIndex = levels.findIndex(({ grid }) => grid.level === levelNumber);

            return newLevelIndex === -1 ? levelIndex : newLevelIndex;
          });
        }}
        onRequestSolution={() =>
          trpcClient.requestSolution.query({
            levelId,
          })
        }
        onSolveLevel={handleSolveLevel}
        onOpenStory={setSolvedDialog.open}
      />

      <Dialog title="Уровень пройден!" {...levelSolvedDialog.componentProps}>
        <LevelSolvedDialogContent
          onNextClick={() => {
            setLevelIndex(getFirstNonSolvedLevelIndex(levels));

            levelSolvedDialog.close({
              withSfx: false,
            });
          }}
        />
      </Dialog>

      <Dialog title="Зона завершена!" width={1080} maxHeight="calc(100% - 160px)" {...setSolvedDialog.componentProps}>
        <SetSolvedDialogContent setId={`${grid.zone}x${grid.set}`} />
      </Dialog>

      <Dialog title="Обновления правил" width={600} {...rulesChangesDialog.componentProps}>
        <Rules zoneNumber={grid.zone} onlyDiff />
      </Dialog>
    </>
  );
};
