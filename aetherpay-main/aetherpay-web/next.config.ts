// @ts-nocheck
import type { NextConfig } from "next";
import path from 'path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
  transpilePackages: [],
  serverExternalPackages: ['@prisma/client', 'bcryptjs'],
  webpack: (config: any, { isServer }: { isServer: boolean }) => {
    // Force single React instance across the monorepo
    const reactPath = path.dirname(require.resolve('react/package.json'));
    const reactDomPath = path.dirname(require.resolve('react-dom/package.json'));

    config.resolve.alias = {
      ...config.resolve.alias,
      'react': reactPath,
      'react-dom': reactDomPath,
    };
    return config;
  },
  images: {
    localPatterns: [
      {
        pathname: '/**',
        search: '', // Allow any query string for cache busting
      },
    ],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'aetherpay.co',
          },
        ],
        destination: 'https://www.aetherpay.co/:path*',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
