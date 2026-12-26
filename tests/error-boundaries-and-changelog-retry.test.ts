import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { changelogCopy } from "../src/components/changelog-copy";
import { errorCopy } from "../src/components/error-copy";
import type { Language } from "../src/lib/i18n";

const LOCALES: readonly Language[] = ["en", "zh", "ja", "ko"];

function countMatches(source: string, pattern: RegExp): number {
  return [...source.matchAll(pattern)].length;
}

test("App Router error boundary files exist at src/app/ root", () => {
  for (const file of ["src/app/not-found.tsx", "src/app/error.tsx", "src/app/global-error.tsx"]) {
    assert.equal(existsSync(file), true, `${file} must exist`);
  }
});

test("errorCopy provides complete localized 404 and runtime copy across all four locales", () => {
  for (const locale of LOCALES) {
    const copy = errorCopy[locale];
    assert.ok(copy, `errorCopy must define ${locale}`);

    for (const scenario of [copy.notFound, copy.runtime]) {
      assert.ok(scenario.code.trim().length > 0);
      assert.ok(scenario.eyebrow.trim().length > 0);
      assert.ok(scenario.title.trim().length > 0);
      assert.ok(scenario.description.trim().length > 0);
    }

    assert.ok(copy.actions.retry.trim().length > 0);
    assert.ok(copy.actions.home.trim().length > 0);
    assert.ok(copy.actions.download.trim().length > 0);
    assert.ok(copy.referenceLabel.trim().length > 0);
  }

  assert.match(errorCopy.zh.notFound.title, /[\u4e00-\u9fff]/);
  assert.match(errorCopy.ja.notFound.title, /[\u3040-\u30ff]/);
  assert.match(errorCopy.ko.notFound.title, /[가-힣]/);
  assert.match(errorCopy.zh.runtime.title, /[\u4e00-\u9fff]/);
  assert.match(errorCopy.ja.runtime.title, /[\u3040-\u30ff]/);
  assert.match(errorCopy.ko.runtime.title, /[가-힣]/);
});

test("ErrorBoundaryView renders SiteHeader, SiteFooter, single main, single h1, and recovery links", () => {
  const source = readFileSync("src/components/error-boundary-view.tsx", "utf8");
  assert.match(source, /"use client";/);
  assert.match(source, /<SiteHeader\b/);
  assert.match(source, /<SiteFooter\b/);
  assert.equal(countMatches(source, /<main\b/g), 1, "ErrorBoundaryView must render one <main>");
  assert.equal(countMatches(source, /<h1\b/g), 1, "ErrorBoundaryView must render one <h1>");
  assert.match(source, /href="\/"/);
  assert.match(source, /href="\/download"/);
  assert.match(source, /onClick=\{onReset\}/);
});

test("not-found.tsx and error.tsx delegate to ErrorBoundaryView with proper props", () => {
  const notFoundSource = readFileSync("src/app/not-found.tsx", "utf8");
  assert.match(notFoundSource, /<ErrorBoundaryView\s+mode="not-found"\s*\/>/);

  const errorSource = readFileSync("src/app/error.tsx", "utf8");
  assert.match(errorSource, /"use client";/);
  assert.match(errorSource, /error:\s*Error\s*&\s*\{\s*digest\?:\s*string\s*\}/);
  assert.match(errorSource, /reset:\s*\(\)\s*=>\s*void/);
  assert.match(errorSource, /<ErrorBoundaryView\s+mode="error"\s+onReset=\{reset\}/);
});

test("global-error.tsx renders its own document without LocaleProvider and falls back safely", () => {
  const source = readFileSync("src/app/global-error.tsx", "utf8");
  assert.match(source, /"use client";/);
  assert.match(source, /<html\b/);
  assert.match(source, /<body\b/);
  assert.equal(countMatches(source, /<main\b/g), 1, "global-error must render one <main>");
  assert.equal(countMatches(source, /<h1\b/g), 1, "global-error must render one <h1>");
  assert.doesNotMatch(source, /\buseLocale\b/, "global-error must not depend on LocaleProvider");
  assert.doesNotMatch(source, /\bPageShell\b/, "global-error must not render PageShell");
  assert.match(source, /\breadStoredLanguage\b/);
  assert.match(source, /\bDEFAULT_LANGUAGE\b/);
  assert.match(source, /onClick=\{reset\}/);
  assert.match(source, /<a\s+href="\/"/);
});

test("changelogCopy defines localized retry and retrying labels for all four locales", () => {
  for (const locale of LOCALES) {
    const copy = changelogCopy[locale];
    assert.ok(copy.retry.trim().length > 0, `changelogCopy.${locale}.retry must be non-empty`);
    assert.ok(
      copy.retrying.trim().length > 0,
      `changelogCopy.${locale}.retrying must be non-empty`,
    );
  }
  assert.match(changelogCopy.zh.retry, /[\u4e00-\u9fff]/);
  assert.match(changelogCopy.ja.retry, /[\u4e00-\u9fff\u3040-\u30ff]/);
  assert.match(changelogCopy.ko.retry, /[가-힣]/);
});

test("ChangelogPageView unavailable state renders an in-place retry button using startTransition and router.refresh()", () => {
  const source = readFileSync("src/components/changelog-page.tsx", "utf8");
  assert.match(source, /import\s*\{[^}]*\buseTransition\b[^}]*\}\s*from\s*"react"/);
  assert.match(source, /import\s*\{\s*useRouter\s*\}\s*from\s*"next\/navigation"/);
  assert.match(source, /const\s+router\s*=\s*useRouter\(\)/);
  assert.match(source, /const\s*\[\s*isPending\s*,\s*startTransition\s*\]\s*=\s*useTransition\(\)/);
  assert.match(
    source,
    /function\s+retry\(\)\s*\{[\s\S]*?startTransition\(\(\)\s*=>\s*\{[\s\S]*?router\.refresh\(\);[\s\S]*?\}\);[\s\S]*?\}/,
  );

  const unavailableBlock = source.match(/data-changelog-status="unavailable"[\s\S]*?<\/section>/);
  assert.ok(unavailableBlock, "unavailable section must exist");
  const actionsBlock = unavailableBlock[0].match(
    /<div className=\{styles\.stateActions\}>[\s\S]*?<\/div>/,
  );
  assert.ok(actionsBlock, "unavailable .stateActions must exist");

  const buttonIndex = actionsBlock[0].indexOf("<button");
  const githubLinkIndex = actionsBlock[0].indexOf("GITHUB_RELEASES_PAGE_URL");
  assert.ok(buttonIndex !== -1, "unavailable .stateActions must render a retry button");
  assert.ok(
    buttonIndex < githubLinkIndex,
    "retry button must appear first as the primary action in unavailable .stateActions",
  );
  assert.match(actionsBlock[0], /type="button"/);
  assert.match(actionsBlock[0], /onClick=\{retry\}/);
  assert.match(actionsBlock[0], /disabled=\{isPending\}/);
  assert.match(actionsBlock[0], /aria-busy=\{isPending\}/);
});
