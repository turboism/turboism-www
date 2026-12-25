import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const rootLayout = readFileSync(new URL("../src/app/layout.tsx", import.meta.url), "utf8");
const homePage = readFileSync(new URL("../src/app/page.tsx", import.meta.url), "utf8");
const violetHero = readFileSync(
  new URL("../src/components/violet-hero.tsx", import.meta.url),
  "utf8",
);
const violetHeroActions = readFileSync(
  new URL("../src/components/violet-hero-actions.tsx", import.meta.url),
  "utf8",
);
const workspacePreview = readFileSync(
  new URL("../src/components/workspace-preview.tsx", import.meta.url),
  "utf8",
);

test("homepage stylesheets are route-isolated to src/app/page.tsx and excluded from RootLayout", () => {
  assert.doesNotMatch(rootLayout, /violet-home\.css/);
  assert.doesNotMatch(rootLayout, /violet-typography\.css/);
  assert.match(homePage, /import\s+['"]\.\/violet-home\.css['"]/);
  assert.match(homePage, /import\s+['"]\.\/violet-typography\.css['"]/);
});

test("HomePage and VioletHero are Server Components backed by resolveRequestLocale", () => {
  assert.doesNotMatch(homePage, /^['"]use client['"]/m);
  assert.match(homePage, /export default async function HomePage/);
  assert.match(homePage, /resolveRequestLocale\(\)/);

  assert.doesNotMatch(violetHero, /^['"]use client['"]/m);
  assert.doesNotMatch(violetHero, /export const capabilities\b/);
  assert.match(violetHero, /<VioletHeroActions\b/);
  assert.match(violetHero, /<WorkspacePreview\s+preview=\{sections\.preview\}\s*\/>/);
});

test("homepage client islands do not import full multi-locale dictionaries", () => {
  assert.match(violetHeroActions, /^["']use client["']/m);
  assert.doesNotMatch(violetHeroActions, /home-copy/);
  assert.doesNotMatch(violetHeroActions, /capabilities/);

  assert.match(workspacePreview, /^["']use client["']/m);
  assert.doesNotMatch(workspacePreview, /\bhomeSectionCopy\b/);
  assert.match(
    workspacePreview,
    /import type \{[^}]*HomeSectionCopy[^}]*\} from ["']@\/data\/home-copy["']/,
  );
});
