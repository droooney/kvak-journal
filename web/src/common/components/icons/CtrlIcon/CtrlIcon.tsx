import { FC } from 'react';

import { BaseIcon, BaseIconOuterProps } from '@/common/components/icons/BaseIcon';

export const CtrlIcon: FC<BaseIconOuterProps> = (props) => {
  return (
    <BaseIcon iconType="stroke" {...props}>
      <path d="M 5.5 10 a 2 2 0 1 0 -4 0 v 4 a 2 2 0 1 0 4 0 M 7 8 h 4 m -2 0 v 8 M 12.5 12 h 2 a 2 2 0 1 0 0 -4 h -2 v 8 m 4 0 l -3 -4 M 18.5 8 v 8 h 4" />
    </BaseIcon>
  );
};
