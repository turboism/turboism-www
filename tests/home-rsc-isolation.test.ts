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
const homePanels = readFileSync(
  new URL("../src/components/home-panels.tsx", import.meta.url),
  "utf8",
);
const acpDemo = readFileSync(new URL("../src/components/acp-demo.tsx", import.meta.url), "utf8");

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
  assert.match(
    violetHero,
    /<HomePanels\s+lang=\{lang\}\s+panels=\{panelsCopy\[lang\]\}\s+acp=\{acpCopy\[lang\]\}\s*\/>/,
  );
});

test("homepage client islands receive their copy as props instead of shipping every locale", () => {
  assert.match(violetHeroActions, /^["']use client["']/m);
  assert.doesNotMatch(violetHeroActions, /home-copy/);
  assert.doesNotMatch(violetHeroActions, /capabilities/);

  for (const island of [homePanels, acpDemo]) {
    assert.match(island, /^["']use client["']/m);
    // Dictionaries stay in the server module; the islands may only import their types.
    assert.doesNotMatch(
      island,
      /import\s+\{[^}]*\}\s+from\s+["']\.\/(?:home-panels-copy|acp-demo-copy)["']/,
    );
    assert.match(
      island,
      /import type \{[^}]*\}\s+from\s+["']\.\/(?:home-panels-copy|acp-demo-copy)["']/,
    );
  }

  assert.match(homePanels, /panels: PanelsCopy;/);
  assert.match(homePanels, /acp: AcpCopy;/);
  assert.match(acpDemo, /copy: AcpCopy/);
});
