import { createTRPCClient, httpLink, routerType } from '@trpc/client';
import { SERVER_PORT } from 'constants/server';
import { ReadonlyHeaders } from 'next/dist/server/web/spec-extension/adapters/headers';
import { AppRouter } from 'server/appRouter';

export function makeTrpcClient(headers?: ReadonlyHeaders) {
  const clientHeaders = new Headers(headers);

  clientHeaders.delete('upgrade');
  clientHeaders.delete('connection');

  return createTRPCClient({
    router: routerType<AppRouter>(),
    links: [
      httpLink({
        url: typeof window === 'undefined' ? `http://localhost:${SERVER_PORT}` : '/api',
        headers: clientHeaders,
      }),
    ],
  });
}
