/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['puppeteer-core'],
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // Handle ttf font files used by Monaco Editor
      config.module.rules.push({
        test: /\.ttf$/,
        type: 'asset/resource',
      });
      // Prevent bundling of node-only modules in browser
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        os: false,
        stream: false,
        crypto: false,
      };
    }
    return config;
  },
};

module.exports = nextConfig;
