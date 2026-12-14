import { times } from 'lodash';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { SetInfo } from 'shared/api/appRouter/endpoints';
import { LEVELS_IN_SET } from 'shared/constants/game';
import { Grid } from 'shared/types/game';
import { getExampleGrids, parseMap } from 'shared/utils/game/gridFiles';

import { Level } from '@/app/(pages)/level/[zone]/[set]/components/Level';
import { urls } from '@/app/constants/urls';
import { makeTrpcClient } from '@/app/trpc/client';
import { NextPage } from '@/common/types/next';

export type LevelInfo = {
  grid: Grid;
  isSolved: boolean;
};

const LevelPage: NextPage = async (props) => {
  const params = await props.params;

  const trpcClient = makeTrpcClient(await headers());

  const [userInfo, exampleGrids] = await Promise.all([trpcClient.getUserInfo.query(), getExampleGrids()]);

  if (!userInfo) {
    return redirect(urls.ROOT);
  }

  const setId = `${params.zone}x${params.set}`;

  const hasAccessToSet = await trpcClient.attemptSet.mutate({
    setId,
  });

  if (!hasAccessToSet) {
    return redirect(urls.ROOT);
  }

  const setInfo: SetInfo = userInfo.setsInfo.find(({ id }) => id === setId) ?? {
    id: setId,
    zone: Number(params.zone),
    isAvailable: true,
    isAttempted: true,
    isSolved: false,
    levels: [],
  };
  let levels: LevelInfo[] = [];

  try {
    levels = await Promise.all(
      times(LEVELS_IN_SET, async (levelIndex) => {
        const levelId = `${setId}x${levelIndex + 1}`;
        const grid = await parseMap(levelId);
        const levelInfo = setInfo.levels.find((levelInfo) => levelInfo.id === levelId);

        return {
          grid,
          isSolved: levelInfo?.isSolved ?? false,
        };
      }),
    );
  } catch (err) {
    console.log('Parse error:', err);

    return redirect(urls.ROOT);
  }

  return (
    <Level
      levels={levels}
      exampleGrids={exampleGrids}
      isNewZone={userInfo.setsInfo.every(({ zone, isAttempted }) => setInfo.zone !== zone || !isAttempted)}
      hasAccessToSolutionRequest={userInfo.hasAccessToSolutionRequest}
    />
  );
};

export default LevelPage;
