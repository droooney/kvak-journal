import { FC } from 'react';

import { Button } from '@/app/components/Button';
import { ButtonLink } from '@/app/components/ButtonLink';
import { urls } from '@/app/constants/urls';
import { Flex } from '@/common/components/Flex';

type LevelSolvedDialogContentProps = {
  onNextClick: () => unknown;
};

export const LevelSolvedDialogContent: FC<LevelSolvedDialogContentProps> = (props) => {
  const { onNextClick } = props;

  return (
    <Flex direction="column" gap={2}>
      <Button onClick={onNextClick}>Следующий уровень</Button>

      <ButtonLink variant="outlined" href={urls.ROOT}>
        К карте
      </ButtonLink>
    </Flex>
  );
};
