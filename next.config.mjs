/** @type {import("next").NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  turbopack: { root: import.meta.dirname },
  // Fix HMR blocking for Cloudflare tunnels by allowing wildcards explicitly correctly
  // per next.js 15+ restrictions (can't wildcard .trycloudflare.com alone).
  allowedDevOrigins: [
    "localhost",
    "fotos-media-uri-twice.trycloudflare.com",
    "*.trycloudflare.com",
  ],
};

export default nextConfig;
