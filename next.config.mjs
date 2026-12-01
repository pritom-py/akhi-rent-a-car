import { withPayload } from '@payloadcms/next/withPayload'
import { existsSync, readdirSync } from 'fs'

// Photos committed in public/media are served as static files. Their CMS address is
// /api/media/file/<name>, and a serverless function cannot be relied on to read them.
// Uploads that are not in Git (Vercel Blob) still go through the API.
const mediaDir = new URL('./public/media/', import.meta.url)
const committedPhotos = (existsSync(mediaDir) ? readdirSync(mediaDir) : [])
  .filter((file) => /^[\w-]+\.(jpe?g|png|webp|avif)$/i.test(file))

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ['192.168.0.120', 'localhost', '127.0.0.1'],
  poweredByHeader: false,
  images: {
    // WebP only: AVIF encodes several times slower on first request.
    formats: ['image/webp'],
    remotePatterns: [{ protocol: 'https', hostname: '**.public.blob.vercel-storage.com' }],
  },
  async rewrites() {
    return {
      afterFiles: committedPhotos.map((file) => ({ source: `/api/media/file/${file}`, destination: `/media/${file}` })),
    }
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
  async redirects() {
    return [
      { source: '/', destination: '/en', permanent: false },
      // Short addresses for the car sales pages.
      { source: '/buy-a-car', destination: '/en/buy-a-car', permanent: false },
      { source: '/buy-a-car/:slug', destination: '/en/buy-a-car/:slug', permanent: false },
    ]
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
