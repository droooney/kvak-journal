import { FC } from 'react';

import { BaseIcon, BaseIconOuterProps } from '@/common/components/icons/BaseIcon';

export const MaximizeOffIcon: FC<BaseIconOuterProps> = (props) => {
  return (
    <BaseIcon iconType="stroke" {...props}>
      <path d="M4 8v-2c0 -.551 .223 -1.05 .584 -1.412" />
      <path d="M4 16v2a2 2 0 0 0 2 2h2" />
      <path d="M16 4h2a2 2 0 0 1 2 2v2" />
      <path d="M16 20h2c.545 0 1.04 -.218 1.4 -.572" />
      <path d="M3 3l18 18" />
    </BaseIcon>
  );
};
