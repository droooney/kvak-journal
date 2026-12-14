import clsx from 'clsx';
import { FC } from 'react';

import styles from './RulesGrid.module.scss';

import { LevelGrid, LevelGridProps } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/LevelGrid';
import { Text } from '@/app/components/Text';
import { Flex } from '@/common/components/Flex';

type RulesGridProps = LevelGridProps & {
  caption: string;
};

export const RulesGrid: FC<RulesGridProps> = (props) => {
  const { className, caption, ...levelGridProps } = props;

  return (
    <Flex className={clsx(styles.root, className)} direction="column" gap={2} alignItems="center">
      <LevelGrid {...levelGridProps} />

      <Text type="r4" fontStyle="italic">
        {caption}
      </Text>
    </Flex>
  );
};
