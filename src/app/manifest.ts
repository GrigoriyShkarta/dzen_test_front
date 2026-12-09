import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Orders & Products — Inventory',
    short_name: 'Inventory',
    description: 'SPA application for managing inventory orders and products',
    start_url: '/orders',
    display: 'standalone',
    background_color: '#f0f3f5',
    theme_color: '#8bc34a',
    icons: [
      {
        src: '/icons/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
