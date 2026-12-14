import { FC } from 'react';

import { BaseIcon, BaseIconOuterProps } from '@/common/components/icons/BaseIcon';

export const ArrowForwardUpIcon: FC<BaseIconOuterProps> = (props) => {
  return (
    <BaseIcon iconType="stroke" {...props}>
      <path d="M15 14l4 -4l-4 -4" />
      <path d="M19 10h-11a4 4 0 1 0 0 8h1" />
    </BaseIcon>
  );
};
