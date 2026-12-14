import { FC } from 'react';

import { BaseIcon, BaseIconOuterProps } from '@/common/components/icons/BaseIcon';

export const ChartCohortIcon: FC<BaseIconOuterProps> = (props) => {
  return (
    <BaseIcon iconType="stroke" {...props}>
      <path d="M3 9h18v-6h-18v18h6v-18" />
      <path d="M3 15h12v-12" />
    </BaseIcon>
  );
};
