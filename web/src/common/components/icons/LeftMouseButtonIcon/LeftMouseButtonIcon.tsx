import { FC } from 'react';

import { BaseIcon, BaseIconOuterProps } from '@/common/components/icons/BaseIcon';

export const LeftMouseButtonIcon: FC<BaseIconOuterProps> = (props) => {
  return (
    <BaseIcon iconType="fillAndStroke" {...props}>
      <path d="M6 7a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v10a4 4 0 0 1 -4 4h-4a4 4 0 0 1 -4 -4l0 -10" data-stroke />
      <path d="M 6 7 a 4 4 0 0 1 4 -4 h 2 v 7 h -6 z" data-fill />
      <path d="M6 10h12" data-stroke />
    </BaseIcon>
  );
};
