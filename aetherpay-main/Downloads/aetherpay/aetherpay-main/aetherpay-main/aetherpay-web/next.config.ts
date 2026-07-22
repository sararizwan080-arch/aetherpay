// @ts-nocheck
import type { NextConfig } from "next";
import path from 'path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
  turbopack: {},
  transpilePackages: ["@repo/database"],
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
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
};

export default nextConfig;
