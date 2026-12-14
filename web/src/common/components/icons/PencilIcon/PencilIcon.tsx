import { FC } from 'react';

import { BaseIcon, BaseIconOuterProps } from '@/common/components/icons/BaseIcon';

export const PencilIcon: FC<BaseIconOuterProps> = (props) => {
  return (
    <BaseIcon iconType="stroke" {...props}>
      <path d="M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4" />
      <path d="M13.5 6.5l4 4" />
    </BaseIcon>
  );
};
