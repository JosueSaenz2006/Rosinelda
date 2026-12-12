import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // sharp y libsql corren solo en el servidor (Node).
  serverExternalPackages: ['sharp', '@libsql/client'],
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '*.public.blob.vercel-storage.com' }],
  },
  poweredByHeader: false,
}

export default nextConfig
