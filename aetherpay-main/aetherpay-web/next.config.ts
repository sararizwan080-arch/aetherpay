import type { NextConfig } from "next";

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
  // Turbopack config (Next.js 16 uses Turbopack by default)
  // No webpack callback — incompatible with Turbopack
  transpilePackages: [],
  serverExternalPackages: ['@prisma/client', 'bcryptjs'],
  images: {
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
