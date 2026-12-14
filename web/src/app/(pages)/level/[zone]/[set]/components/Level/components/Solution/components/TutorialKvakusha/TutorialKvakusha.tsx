import clsx from 'clsx';
import Image from 'next/image';
import { FC } from 'react';

import styles from './TutorialKvakusha.module.scss';

import { TutorialKvakusha as TutorialKvakushaType } from '@/app/(pages)/level/[zone]/[set]/components/Level/components/Solution/tutorial/types';
import { Button } from '@/app/components/Button';
import { Text } from '@/app/components/Text';
import { Flex } from '@/common/components/Flex';
import { WithClassName } from '@/common/types/react';
import { getCssSizeValue } from '@/common/utils/css';
import kvakushaImage from '@/images/kvakusha.png';

type TutorialKvakushaProps = WithClassName & {
  kvakusha: TutorialKvakushaType;
  isGridActive: boolean;
  isLastStep: boolean;
  goToNextStep?: () => unknown;
};

export const TutorialKvakusha: FC<TutorialKvakushaProps> = (props) => {
  const {
    className,
    kvakusha: { text, position, textBoxPosition },
    isGridActive,
    isLastStep,
    goToNextStep,
  } = props;

  return (
    <div
      className={clsx(
        styles.root,
        {
          [styles.isGridActive]: isGridActive,
        },
        styles[`position_${textBoxPosition}`],
        className,
      )}
      style={{
        '--kvakusha-x': getCssSizeValue(position.x),
        '--kvakusha-y': getCssSizeValue(position.y),
      }}
    >
      <Image className={styles.kvakusha} src={kvakushaImage} alt="Квакуша" />

      <Flex className={styles.textBox} direction="column" gap={2} alignItems="flexStart">
        <Text type="r3">{text}</Text>

        {goToNextStep && <Button onClick={goToNextStep}>{isLastStep ? 'Вперед!' : 'Далее'}</Button>}
      </Flex>
    </div>
  );
};
