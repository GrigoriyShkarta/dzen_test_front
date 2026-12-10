import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  basePath: '/analytics',
  assetPrefix: '/analytics-static',
  poweredByHeader: false,
};

export default nextConfig;
