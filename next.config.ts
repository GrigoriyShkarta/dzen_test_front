import type { NextConfig } from 'next';

const securityHeaders = [
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  {
    key: 'X-DNS-Prefetch-Control',
    value: 'off',
  },
];

const nextConfig: NextConfig = {
  output: 'standalone',
  reactCompiler: true,
  poweredByHeader: false,
  async rewrites() {
    const backendUrl = (
      process.env.INTERNAL_API_URL ??
      process.env.NEXT_PUBLIC_API_URL ??
      'http://localhost:4000'
    ).replace(/\/+$/, '');

    const analyticsZoneUrl = process.env.ANALYTICS_ZONE_URL?.trim().replace(
      /\/+$/,
      '',
    );

    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl}/api/:path*`,
      },
      ...(analyticsZoneUrl
        ? [
            {
              source: '/analytics',
              destination: `${analyticsZoneUrl}/analytics`,
            },
            {
              source: '/analytics/:path*',
              destination: `${analyticsZoneUrl}/analytics/:path*`,
            },
            {
              source: '/analytics-static/:path*',
              destination: `${analyticsZoneUrl}/analytics-static/:path*`,
            },
          ]
        : []),
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
