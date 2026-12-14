import * as os from 'node:os';

import { SERVER_PORT } from 'constants/server';
import flatMap from 'lodash/flatMap';
import type { NextConfig } from 'next';

import { isDefined } from '@/common/utils/is';

const nextConfig: NextConfig = {
  reactStrictMode: false,
  reactCompiler: true,
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  turbopack: {
    // root: process.cwd(),
    rules: {
      '*.mp3': {
        type: 'asset',
      },
    },
  },
  allowedDevOrigins: [
    ...flatMap(os.networkInterfaces(), (interfaces = []) =>
      interfaces.map((iface) => (iface.family === 'IPv4' ? iface.address : null)).filter(isDefined),
    ),
    ...(process.env.ALLOWED_ADDRESSES ?? '').split(',').filter(Boolean),
  ],
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `http://localhost:${SERVER_PORT}/:path*`,
      },
    ];
  },
};

export default nextConfig;
