'use client';

import { FC } from 'react';

import { useMusic } from '@/app/hooks/use-music';

export const BackgroundMusic: FC = () => {
  useMusic('background', {
    loop: true,
  });

  return null;
};
