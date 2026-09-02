import { createMDX } from "fumadocs-mdx/next";

const origins = {
  docs: process.env.DOCS_ORIGIN ?? "https://docs.turboism.dev",
  plugins: process.env.PLUGIN_ORIGIN ?? "https://plugin.turboism.dev",
  learn: process.env.LEARN_ORIGIN ?? "https://learn.turboism.dev",
  thanks: process.env.THANKS_ORIGIN ?? "https://thanks.turboism.dev",
};

/** @type {import("next").NextConfig} */
const config = {
  reactStrictMode: true,
  turbopack: { root: import.meta.dirname },
  // Fix HMR blocking for Cloudflare tunnels by allowing wildcards explicitly correctly
  // per next.js 15+ restrictions (can't wildcard .trycloudflare.com alone).
  allowedDevOrigins: [
    "localhost",
    "fotos-media-uri-twice.trycloudflare.com",
    "*.trycloudflare.com"
  ],
  async redirects() {
    return [
      {
        source: "/:path*",
        destination: "https://turboism.dev/:path*",
        permanent: true,
        has: [{ type: "host", value: "www.turboism.dev" }],
      },
      {
        source: "/market/:path*",
        destination: "/plugins/:path*",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/plugins/:path*",
          destination: `${origins.plugins}/plugins/:path*?__turboism_gateway=1`,
        },
        {
          source: "/docs/:path*",
          destination: `${origins.docs}/docs/:path*?__turboism_gateway=1`,
        },
        {
          source: "/learn/:path*",
          destination: `${origins.learn}/learn/:path*?__turboism_gateway=1`,
        },
        {
          source: "/thanks/:path*",
          destination: `${origins.thanks}/thanks/:path*?__turboism_gateway=1`,
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

const withMDX = createMDX();

export default withMDX(config);
