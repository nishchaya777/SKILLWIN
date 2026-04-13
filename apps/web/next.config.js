/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ['skillwin-assets.r2.cloudflarestorage.com'],
    formats: ['image/avif', 'image/webp'],
  },
};

module.exports = nextConfig;
