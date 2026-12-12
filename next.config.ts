import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // sharp y libsql corren solo en el servidor (Node).
  serverExternalPackages: ['sharp', '@libsql/client'],
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '*.public.blob.vercel-storage.com' }],
  },
  poweredByHeader: false,
  // El indicador flotante de desarrollo cubría «Cerrar sesión» en la barra contraída.
  devIndicators: false,
}

export default nextConfig
