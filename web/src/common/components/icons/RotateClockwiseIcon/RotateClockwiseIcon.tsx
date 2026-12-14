import { FC } from 'react';

import { BaseIcon, BaseIconOuterProps } from '@/common/components/icons/BaseIcon';

export const RotateClockwiseIcon: FC<BaseIconOuterProps> = (props) => {
  return (
    <BaseIcon iconType="stroke" {...props}>
      <path d="M4.05 11a8 8 0 1 1 .5 4m-.5 5v-5h5" />
    </BaseIcon>
  );
};
