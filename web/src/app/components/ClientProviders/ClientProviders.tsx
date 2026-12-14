'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { FC, useLayoutEffect, useState } from 'react';

import { Theme } from '@/app/constants/theme';
import { useTheme } from '@/app/hooks/use-theme';
import layoutStyles from '@/app/layout.module.scss';
import { TRPCProvider } from '@/app/trpc/browser';
import { makeTrpcClient } from '@/app/trpc/client';
import { WithChildren } from '@/common/types/react';

type ClientProvidersProps = WithChildren;

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 1000,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined = undefined;

function getQueryClient(): QueryClient {
  if (typeof window === 'undefined') {
    return makeQueryClient();
  }

  return (browserQueryClient ??= makeQueryClient());
}

export const ClientProviders: FC<ClientProvidersProps> = (props) => {
  const { children } = props;

  const { theme } = useTheme();

  const queryClient = getQueryClient();
  const [trpcClient] = useState(makeTrpcClient);

  useLayoutEffect(() => {
    const root = document.querySelector('[data-root]');

    root?.classList.remove(...Theme.options.filter((t) => t !== theme).map((theme) => layoutStyles[`theme_${theme}`]));
    root?.classList.add(layoutStyles[`theme_${theme}`]);
  }, [theme]);

  return (
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
        {children}
      </TRPCProvider>
    </QueryClientProvider>
  );
};
