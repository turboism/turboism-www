import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const SRC_ROOT = fileURLToPath(new URL("../src", import.meta.url));

const MULTI_LOCALE_COPY_MODULES = [
  "legal-copy",
  "download-copy",
  "changelog-copy",
  "about-copy",
  "features-copy",
  "sponsor-copy",
  "home-panels-copy",
  "acp-demo-copy",
] as const;

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      results.push(...collectSourceFiles(fullPath));
    } else if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry)) {
      results.push(fullPath);
    }
  }
  return results;
}

function findRuntimeImportsOfCopyModules(source: string): string[] {
  const violations: string[] = [];
  const modulePattern = MULTI_LOCALE_COPY_MODULES.join("|");
  const importRegex = new RegExp(
    `^\\s*import\\s+([^;]*?)\\s+from\\s+['"](?:\\./|@/components/)(${modulePattern})['"]`,
    "gm",
  );

  for (const match of source.matchAll(importRegex)) {
    const clause = match[1].trim();
    const moduleName = match[2];
    if (clause.startsWith("type ")) {
      continue;
    }
    const namedOnly = /^\{([\s\S]*)\}$/.exec(clause);
    if (namedOnly) {
      const specifiers = namedOnly[1]
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean);
      if (specifiers.length > 0 && specifiers.every((spec) => spec.startsWith("type "))) {
        continue;
      }
    }
    violations.push(`${moduleName} (${clause})`);
  }

  return violations;
}

function hasInlineAllLocaleDictionary(source: string): boolean {
  if (/Record<\s*(?:Language|BrandLocale)\s*,/.test(source)) {
    return true;
  }
  const hasEn = /\ben\s*:\s*\{/.test(source);
  const hasZh = /\bzh\s*:\s*\{/.test(source);
  const hasJa = /\bja\s*:\s*\{/.test(source);
  const hasKo = /\bko\s*:\s*\{/.test(source);
  return hasEn && hasZh && hasJa && hasKo;
}

test("no 'use client' module in src/ has a runtime import of any multi-locale copy dictionary module", () => {
  const files = collectSourceFiles(SRC_ROOT);
  const clientFiles = files.filter((filePath) => {
    const content = readFileSync(filePath, "utf8");
    return /^\s*['"]use client['"]\s*;?/m.test(content);
  });

  assert.ok(clientFiles.length > 0, "Expected at least one client component in src/");

  for (const filePath of clientFiles) {
    const content = readFileSync(filePath, "utf8");
    const violations = findRuntimeImportsOfCopyModules(content);
    assert.deepEqual(
      violations,
      [],
      `Client module ${filePath} must not runtime-import multi-locale copy dictionaries: ${violations.join(", ")}`,
    );
  }
});

test("secondary route client page views do not inline 4-locale dictionaries", () => {
  const secondaryClientViews = [
    "../src/components/download-page.tsx",
    "../src/components/changelog-page.tsx",
    "../src/components/about-page.tsx",
    "../src/components/features-page.tsx",
    "../src/components/sponsor-page.tsx",
  ];

  for (const relativePath of secondaryClientViews) {
    const content = readFileSync(new URL(relativePath, import.meta.url), "utf8");
    assert.match(
      content,
      /^\s*['"]use client['"]\s*;?/m,
      `${relativePath} should be a client view`,
    );
    assert.equal(
      hasInlineAllLocaleDictionary(content),
      false,
      `${relativePath} must receive single-locale copy via props instead of inlining a 4-locale dictionary`,
    );
  }
});

test("LegalPage is a Server Component and /privacy + /terms resolve request locale on the server", () => {
  const legalPage = readFileSync(
    new URL("../src/components/legal-page.tsx", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(legalPage, /^\s*['"]use client['"]/m);
  assert.doesNotMatch(legalPage, /useLocale/);
  assert.match(legalPage, /legalCopy\[lang\]/);

  for (const route of ["../src/app/privacy/page.tsx", "../src/app/terms/page.tsx"]) {
    const content = readFileSync(new URL(route, import.meta.url), "utf8");
    assert.doesNotMatch(content, /^\s*['"]use client['"]/m);
    assert.match(content, /resolveRequestLocale\(\)/);
    assert.match(content, /<LegalPage\s+kind="(?:privacy|terms)"\s+lang=\{lang\}\s*\/>/);
  }
});

test("all 7 secondary route pages are Server Components passing single-locale copy", () => {
  const expectations: Array<{ route: string; pattern: RegExp }> = [
    { route: "../src/app/download/page.tsx", pattern: /copy=\{downloadCopy\[locale\]\}/ },
    { route: "../src/app/changelog/page.tsx", pattern: /copy=\{changelogCopy\[locale\]\}/ },
    { route: "../src/app/about/page.tsx", pattern: /copy=\{aboutCopy\[lang\]\}/ },
    {
      route: "../src/app/features/page.tsx",
      pattern: /copy=\{featuresCopy\[lang\]\}\s+videos=\{getFeatureVideos\(lang\)\}/,
    },
    { route: "../src/app/sponsor/page.tsx", pattern: /copy=\{sponsorCopy\[lang\]\}/ },
  ];

  for (const { route, pattern } of expectations) {
    const content = readFileSync(new URL(route, import.meta.url), "utf8");
    assert.doesNotMatch(content, /^\s*['"]use client['"]/m, `${route} must be a Server Component`);
    assert.match(content, /resolveRequestLocale\(\)/, `${route} must call resolveRequestLocale()`);
    assert.match(content, pattern, `${route} must pass single-locale copy props`);
  }
});
