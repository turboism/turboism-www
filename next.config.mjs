/** @type {import("next").NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  turbopack: { root: import.meta.dirname },
  async rewrites() {
    return [
      {
        source: "/docs",
        destination: "https://docs.turboism.dev/docs?__turboism_gateway=1",
      },
      {
        source: "/docs/:path+",
        destination: "https://docs.turboism.dev/docs/:path*?__turboism_gateway=1",
      },
      {
        source: "/sdk/:path+",
        destination: "https://docs.turboism.dev/docs/sdk/:path*?__turboism_gateway=1",
      },
      {
        source: "/plugins",
        destination: "https://plugin.turboism.dev/plugins?__turboism_gateway=1",
      },
      {
        source: "/plugins/:path+",
        destination: "https://plugin.turboism.dev/plugins/:path*?__turboism_gateway=1",
      },
      {
        source: "/learn",
        destination: "https://learn.turboism.dev/learn?__turboism_gateway=1",
      },
      {
        source: "/learn/:path+",
        destination: "https://learn.turboism.dev/learn/:path*?__turboism_gateway=1",
      },
      {
        source: "/thanks",
        destination: "https://thanks.turboism.dev/thanks",
      },
      {
        source: "/thanks/:path+",
        destination: "https://thanks.turboism.dev/thanks/:path*",
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/announcement.txt",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Cache-Control", value: "public, max-age=60, s-maxage=60" },
          { key: "Content-Type", value: "text/plain; charset=utf-8" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/sdk",
        destination: "/sdk/index.html",
        permanent: true,
      },
      {
        source: "/api/sdk",
        destination: "/sdk/index.html",
        permanent: true,
      },
      {
        source: "/api/sdk/:path+",
        destination: "/sdk/:path*",
        permanent: true,
      },
      {
        source: "/docs/sdk",
        destination: "/sdk/index.html",
        permanent: true,
      },
      {
        source: "/docs/sdk/:path+",
        destination: "/sdk/:path*",
        permanent: true,
      },
      {
        source: "/market/:path*",
        destination: "/plugins/:path*",
        permanent: true,
      },
    ];
  },
  // Fix HMR blocking for Cloudflare tunnels by allowing wildcards explicitly correctly
  // per next.js 15+ restrictions (can't wildcard .trycloudflare.com alone).
  allowedDevOrigins: [
    "localhost",
    "fotos-media-uri-twice.trycloudflare.com",
    "*.trycloudflare.com",
  ],
};

export default nextConfig;
