import { FC } from 'react';

import { BaseIcon, BaseIconOuterProps } from '@/common/components/icons/BaseIcon';

export const ArrowBigUpIcon: FC<BaseIconOuterProps> = (props) => {
  return (
    <BaseIcon iconType="stroke" {...props}>
      <path d="M9 20v-8h-3.586a1 1 0 0 1 -.707 -1.707l6.586 -6.586a1 1 0 0 1 1.414 0l6.586 6.586a1 1 0 0 1 -.707 1.707h-3.586v8a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1" />
    </BaseIcon>
  );
};
