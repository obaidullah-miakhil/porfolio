import createNextIntlPlugin from 'next-intl/plugin';
import withBundleAnalyzer from '@next/bundle-analyzer';
import type { NextConfig } from 'next';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const bundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

// Production only needs WebAssembly (the 3D model decoder); the dev server
// also evaluates code for hot reload.
const scriptEval =
  process.env.NODE_ENV === 'development' ? "'unsafe-eval'" : "'wasm-unsafe-eval'";

const cspHeader = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${scriptEval} https://va.vercel-scripts.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' blob: data: https://va.vercel-scripts.com https://vitals.vercel-insights.com",
  "worker-src 'self' blob:",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
].join('; ');

function cached(source: string, value: string) {
  return { source, headers: [{ key: 'Cache-Control', value }] };
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.obaidullah.online' }],
        destination: 'https://obaidullah.online/:path*',
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      cached('/images/:path*', 'public, max-age=604800, stale-while-revalidate=2592000'),
      cached('/projects/:path*.webp', 'public, max-age=604800, stale-while-revalidate=2592000'),
      cached('/models/:path*', 'public, max-age=604800, stale-while-revalidate=2592000'),
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          { key: 'Content-Security-Policy', value: cspHeader },
        ],
      },
    ];
  },
};

export default bundleAnalyzer(withNextIntl(nextConfig));
