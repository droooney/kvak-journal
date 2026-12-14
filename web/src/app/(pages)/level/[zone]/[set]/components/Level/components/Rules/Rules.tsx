import clsx from 'clsx';
import Image from 'next/image';
import { FC } from 'react';
import { BiomeType, ObjectType } from 'shared/types/game';

import styles from './Rules.module.scss';

import {
  BIOME_NAMES,
  BIOME_RESTRICTIONS,
  OBJECT_NAMES,
  OBJECT_RESTRICTIONS,
} from '@/app/(pages)/level/[zone]/[set]/components/Level/constants';
import { formatRestriction, formatRestrictions } from '@/app/(pages)/level/[zone]/[set]/components/Level/utils/rules';
import { Text } from '@/app/components/Text';
import { BIOME_IMAGES, OBJECT_IMAGES } from '@/app/constants/images';
import { useSettings } from '@/app/hooks/use-settings';
import { Flex } from '@/common/components/Flex';
import { AsteriskIcon } from '@/common/components/icons/AsteriskIcon';
import { HtmlElementRef, WithClassName } from '@/common/types/react';
import { entries } from '@/common/utils/object';

type RulesProps = WithClassName & {
  ref?: HtmlElementRef<HTMLDivElement>;
  zoneNumber: number;
  onlyDiff?: boolean;
  objectsWithErrors?: Set<ObjectType>;
  biomesWithErrors?: Set<BiomeType>;
  getBiomeRulesClassName?: (biomeType: BiomeType | null) => string;
  getObjectRulesClassName?: (objectType: ObjectType) => string;
  filterObject?: (objectType: ObjectType) => boolean;
};

export const Rules: FC<RulesProps> = (props) => {
  const {
    ref,
    className,
    zoneNumber,
    onlyDiff,
    objectsWithErrors,
    biomesWithErrors,
    getBiomeRulesClassName,
    getObjectRulesClassName,
    filterObject = () => true,
  } = props;

  const { settings } = useSettings();

  return (
    <Flex ref={ref} className={clsx(styles.root, className)} direction="column" gap={6} childMinSize="unset">
      <Flex direction="column" gap={4}>
        <Text type="h3">Правила областей</Text>

        {!onlyDiff && (
          <Flex
            className={clsx(
              styles.biomeRules,
              {
                [styles.withError]: biomesWithErrors?.has(BiomeType.enum.Empty),
              },
              getBiomeRulesClassName?.(null),
            )}
            direction="column"
            gap={2}
          >
            <Flex alignItems="center" gap={2}>
              <Flex className={clsx(styles.biome, styles.any)} alignItems="center" justifyContent="center">
                <AsteriskIcon size={20} />
              </Flex>

              <Text type="h4">Любой тип области</Text>
            </Flex>

            <Text type="r3">Область должна содержать как минимум 1 животное</Text>
          </Flex>
        )}

        {entries(BIOME_RESTRICTIONS).map(([biomeType, restriction]) => {
          const formattedRestriction = formatRestriction({
            restriction,
            zoneNumber,
            onlyDiff,
          });

          if (!formattedRestriction) {
            return null;
          }

          return (
            <Flex
              key={biomeType}
              className={clsx(
                styles.biomeRules,
                {
                  [styles.withError]: settings.showErrorsInRules && biomesWithErrors?.has(biomeType),
                },
                getBiomeRulesClassName?.(biomeType),
              )}
              direction="column"
              gap={2}
            >
              <Flex alignItems="center" gap={2}>
                <div className={styles.biome}>
                  <Image className={styles.image} src={BIOME_IMAGES[biomeType]} alt={biomeType} />
                </div>

                <Text type="h4">{BIOME_NAMES[biomeType]}</Text>
              </Flex>

              <Text type="r3">{formattedRestriction}</Text>
            </Flex>
          );
        })}
      </Flex>

      <Flex direction="column" gap={4}>
        <Text type="h3">Правила животных</Text>

        {entries(OBJECT_RESTRICTIONS).map(([objectType, restrictions]) => {
          if (!filterObject(objectType)) {
            return;
          }

          const formattedRestrictions = formatRestrictions({
            restrictions,
            zoneNumber,
            onlyDiff,
          });

          if (!formattedRestrictions.length) {
            return null;
          }

          const hasError =
            objectsWithErrors?.has(objectType) ||
            (objectType === ObjectType.enum.Frog && objectsWithErrors?.has(ObjectType.enum.Sheet));

          return (
            <Flex
              key={objectType}
              className={clsx(
                styles.animalRules,
                {
                  [styles.withError]: settings.showErrorsInRules && hasError,
                },
                getObjectRulesClassName?.(objectType),
              )}
              direction="column"
              gap={2}
            >
              <Flex alignItems="center" gap={2}>
                <div className={styles.animal}>
                  <Image className={styles.image} src={OBJECT_IMAGES[objectType]} alt={objectType} />
                </div>

                <Text type="h4">{OBJECT_NAMES[objectType]}</Text>
              </Flex>

              <ul>
                {formattedRestrictions.map((restriction, index) => (
                  <li key={index}>
                    <Text type="r3">{restriction}</Text>
                  </li>
                ))}
              </ul>
            </Flex>
          );
        })}
      </Flex>
    </Flex>
  );
};
