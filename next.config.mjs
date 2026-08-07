import { createMDX } from "fumadocs-mdx/next";

/** @type {import("next").NextConfig} */
const config = {
  reactStrictMode: true,
  // Fix HMR blocking for Cloudflare tunnels by allowing wildcards explicitly correctly
  // per next.js 15+ restrictions (can't wildcard .trycloudflare.com alone).
  allowedDevOrigins: [
    "localhost",
    "fotos-media-uri-twice.trycloudflare.com",
    "*.trycloudflare.com"
  ],
};

const withMDX = createMDX();

export default withMDX(config);
