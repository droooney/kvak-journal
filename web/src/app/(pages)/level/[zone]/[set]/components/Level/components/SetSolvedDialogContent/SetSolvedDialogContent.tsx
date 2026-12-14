import clsx from 'clsx';
import Image from 'next/image';
import { FC } from 'react';
import { parseSetId } from 'shared/utils/game/level';

import SheetImage from './images/Sheet.png';
import styles from './SetSolvedDialogContent.module.scss';

import { STORIES_MAP } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/SetSolvedDialogContent/constants';
import { ButtonLink } from '@/app/components/ButtonLink';
import { DialogActions } from '@/app/components/DialogActions';
import { Text } from '@/app/components/Text';
import { urls } from '@/app/constants/urls';
import { Flex } from '@/common/components/Flex';
import { MapIcon } from '@/common/components/icons/MapIcon';
import { WithClassName } from '@/common/types/react';

type SetSolvedDialogContentProps = WithClassName & {
  setId: string;
};

export const SetSolvedDialogContent: FC<SetSolvedDialogContentProps> = (props) => {
  const { className, setId } = props;

  const parsedSetId = parseSetId(setId);
  const story =
    (parsedSetId && STORIES_MAP[parsedSetId.zone]?.[parsedSetId.set]) ?? 'В процессе поиска содержимого страницы...';

  return (
    <Flex className={clsx(styles.root, className)} direction="column" gap={6} childMinSize="unset">
      <Flex className={styles.storyContainer}>
        <Image className={styles.sheetImage} src={SheetImage} alt="Страница дневника" />

        <Text className={styles.story} whiteSpace="preWrap">
          {story}
        </Text>
      </Flex>

      <DialogActions className={styles.actions}>
        <ButtonLink variant="outlined" href={urls.ROOT} iconLeft={<MapIcon />}>
          К карте
        </ButtonLink>
      </DialogActions>
    </Flex>
  );
};
