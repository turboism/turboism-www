import assert from "node:assert/strict";
import test from "node:test";
import nextConfig from "../next.config.mjs";
import { siteConfig } from "../src/data/site";

test("apex routes proxy to matching paths on independent services", async () => {
  const rewrites = await nextConfig.rewrites?.();

  assert.deepEqual(rewrites, [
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
  ]);
});

test("legacy SDK URLs redirect to the canonical SDK mount", async () => {
  const redirects = await nextConfig.redirects?.();

  assert.ok(Array.isArray(redirects));
  assert.ok(
    redirects.some(
      (redirect) =>
        redirect.source === "/api/sdk/:path+" &&
        redirect.destination === "/sdk/:path*" &&
        redirect.permanent === true,
    ),
  );
});

test("homepage navigation uses apex-relative mounted routes", () => {
  assert.equal(siteConfig.links.docs, "/docs");
  assert.equal(siteConfig.links.plugins, "/plugins");
  assert.equal(siteConfig.links.learn, "/learn");
});
