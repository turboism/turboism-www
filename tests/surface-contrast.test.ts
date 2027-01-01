import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PLATFORM_PALETTES } from "../src/components/sponsor-ticket-stub-renderer";

const WCAG_AA_NORMAL_TEXT_RATIO = 4.5;
const WCAG_AA_NON_TEXT_RATIO = 3.0;

const aboutCss = readFileSync(
  new URL("../src/components/about-page.module.css", import.meta.url),
  "utf8",
);
const brandCss = readFileSync(new URL("../src/brand/brand.css", import.meta.url), "utf8");
const changelogCss = readFileSync(
  new URL("../src/components/changelog-page.module.css", import.meta.url),
  "utf8",
);
const downloadCss = readFileSync(
  new URL("../src/components/download-page.module.css", import.meta.url),
  "utf8",
);
const featuresCss = readFileSync(
  new URL("../src/components/features-page.module.css", import.meta.url),
  "utf8",
);
const sponsorCss = readFileSync(
  new URL("../src/components/sponsor-page.module.css", import.meta.url),
  "utf8",
);
const sponsorStubSource = readFileSync(
  new URL("../src/components/sponsor-ticket-stub.tsx", import.meta.url),
  "utf8",
);
const violetHomeCss = readFileSync(new URL("../src/app/violet-home.css", import.meta.url), "utf8");

interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

interface CssRule {
  selectors: string[];
  declarations: Map<string, string>;
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function normalizeSelector(selector: string): string {
  return selector.trim().replace(/\s+/g, " ");
}

function parseCssRules(css: string): CssRule[] {
  const cleaned = stripCssComments(css);
  const rules: CssRule[] = [];
  let i = 0;

  while (i < cleaned.length) {
    const braceStart = cleaned.indexOf("{", i);
    if (braceStart === -1) break;

    const prelude = cleaned.slice(i, braceStart).trim();
    let depth = 1;
    let j = braceStart + 1;
    while (j < cleaned.length && depth > 0) {
      if (cleaned[j] === "{") depth++;
      else if (cleaned[j] === "}") depth--;
      j++;
    }

    const body = cleaned.slice(braceStart + 1, j - 1);
    if (prelude.startsWith("@")) {
      if (prelude.startsWith("@media") || prelude.startsWith("@supports")) {
        rules.push(...parseCssRules(body));
      }
    } else if (prelude.length > 0) {
      const declarations = new Map<string, string>();
      for (const rawDecl of body.split(";")) {
        const colonIdx = rawDecl.indexOf(":");
        if (colonIdx === -1) continue;
        const prop = rawDecl.slice(0, colonIdx).trim().toLowerCase();
        const value = rawDecl
          .slice(colonIdx + 1)
          .replace(/\s*!important\s*$/i, "")
          .trim();
        if (prop && value) {
          declarations.set(prop, value);
        }
      }
      rules.push({
        selectors: prelude.split(",").map(normalizeSelector),
        declarations,
      });
    }

    i = j;
  }

  return rules;
}

function parseRootTokens(css: string): Map<string, string> {
  const tokens = new Map<string, string>();
  for (const rule of parseCssRules(css)) {
    if (!rule.selectors.includes(":root")) continue;
    for (const [prop, value] of rule.declarations) {
      if (prop.startsWith("--")) {
        tokens.set(prop, value);
      }
    }
  }
  return tokens;
}

function resolveCssValue(rawValue: string, tokens: Map<string, string>, depth = 0): string {
  assert.ok(depth < 10, `Circular CSS variable reference in "${rawValue}"`);
  const value = rawValue.trim();
  const varMatch = value.match(/^var\(\s*(--[a-zA-Z0-9-_]+)(?:\s*,\s*(.+))?\s*\)$/);
  if (!varMatch) return value;

  const [, tokenName, fallback] = varMatch;
  const resolved = tokens.get(tokenName) ?? fallback;
  assert.ok(resolved !== undefined, `Undefined CSS custom property: ${tokenName}`);
  return resolveCssValue(resolved, tokens, depth + 1);
}

function parseColor(rawValue: string, tokens: Map<string, string>): RgbaColor {
  const value = resolveCssValue(rawValue, tokens);

  const hex3 = value.match(/^#([0-9a-fA-F]{3})$/);
  if (hex3) {
    const [r, g, b] = hex3[1].split("").map((ch) => parseInt(ch + ch, 16));
    return { r, g, b, a: 1 };
  }

  const hex6 = value.match(/^#([0-9a-fA-F]{6})$/);
  if (hex6) {
    return {
      r: parseInt(hex6[1].slice(0, 2), 16),
      g: parseInt(hex6[1].slice(2, 4), 16),
      b: parseInt(hex6[1].slice(4, 6), 16),
      a: 1,
    };
  }

  const rgba = value.match(
    /^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d+(?:\.\d+)?))?\s*\)$/i,
  );
  if (rgba) {
    return {
      r: Number(rgba[1]),
      g: Number(rgba[2]),
      b: Number(rgba[3]),
      a: rgba[4] === undefined ? 1 : Number(rgba[4]),
    };
  }

  assert.fail(`Unsupported color format "${value}" (from "${rawValue}")`);
}

function compositeOver(fg: RgbaColor, bg: RgbaColor): RgbaColor {
  assert.equal(bg.a, 1, "Background color must be opaque for contrast calculation");
  const alpha = fg.a;
  return {
    r: fg.r * alpha + bg.r * (1 - alpha),
    g: fg.g * alpha + bg.g * (1 - alpha),
    b: fg.b * alpha + bg.b * (1 - alpha),
    a: 1,
  };
}

function relativeLuminance(color: RgbaColor): number {
  const toLinear = (channel: number) => {
    const srgb = channel / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(color.r) + 0.7152 * toLinear(color.g) + 0.0722 * toLinear(color.b);
}

function contrastRatio(fgRaw: string, bgRaw: string, tokens: Map<string, string>): number {
  const bg = parseColor(bgRaw, tokens);
  const fg = compositeOver(parseColor(fgRaw, tokens), bg);
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function getPropertyForSelector(rules: CssRule[], selector: string, property: string): string {
  const target = normalizeSelector(selector);
  let found: string | undefined;
  for (const rule of rules) {
    if (rule.selectors.includes(target) && rule.declarations.has(property)) {
      found = rule.declarations.get(property);
    }
  }
  assert.ok(found !== undefined, `Expected "${property}" declaration on selector "${target}"`);
  return found;
}

test("brand.css defines accessible surface tokens for --tb-violet, --tb-deep, and --tb-soft", () => {
  const tokens = parseRootTokens(brandCss);

  const onVioletMuted = tokens.get("--tb-on-violet-muted");
  assert.ok(onVioletMuted, "brand.css must define --tb-on-violet-muted");
  assert.equal(
    parseColor(onVioletMuted, tokens).a,
    1,
    "--tb-on-violet-muted must be an opaque color to avoid compositing contrast drops",
  );

  const onVioletRatio = contrastRatio("var(--tb-on-violet-muted)", "var(--tb-violet)", tokens);
  const onDeepRatio = contrastRatio("var(--tb-on-violet-muted)", "var(--tb-deep)", tokens);
  const mutedOnSoftRatio = contrastRatio("var(--tb-muted-on-soft)", "var(--tb-soft)", tokens);

  assert.ok(
    onVioletRatio >= WCAG_AA_NORMAL_TEXT_RATIO,
    `--tb-on-violet-muted on --tb-violet contrast ${onVioletRatio.toFixed(2)}:1 must be >= ${WCAG_AA_NORMAL_TEXT_RATIO}:1`,
  );
  assert.ok(
    onDeepRatio >= WCAG_AA_NORMAL_TEXT_RATIO,
    `--tb-on-violet-muted on --tb-deep contrast ${onDeepRatio.toFixed(2)}:1 must be >= ${WCAG_AA_NORMAL_TEXT_RATIO}:1`,
  );
  assert.ok(
    mutedOnSoftRatio >= WCAG_AA_NORMAL_TEXT_RATIO,
    `--tb-muted-on-soft on --tb-soft contrast ${mutedOnSoftRatio.toFixed(2)}:1 must be >= ${WCAG_AA_NORMAL_TEXT_RATIO}:1`,
  );
});

test("changelog, download, features, and homepage CSS meet WCAG 2.2 AA contrast on --tb-soft and --tb-violet surfaces", () => {
  const tokens = parseRootTokens(brandCss);
  const changelogRules = parseCssRules(changelogCss);
  const downloadRules = parseCssRules(downloadCss);
  const featuresRules = parseCssRules(featuresCss);
  const violetHomeRules = parseCssRules(violetHomeCss);

  const explicitPairings: Array<{
    file: string;
    rules: CssRule[];
    fgSelector: string;
    bgSelector: string;
    expectedToken: string;
  }> = [
    {
      file: "changelog-page.module.css",
      rules: changelogRules,
      fgSelector: ".primaryDownload .size",
      bgSelector: ".primaryDownload",
      expectedToken: "var(--tb-on-violet-muted)",
    },
    {
      file: "changelog-page.module.css",
      rules: changelogRules,
      fgSelector: ".primaryDownload .size",
      bgSelector: ".primaryDownload:hover",
      expectedToken: "var(--tb-on-violet-muted)",
    },
    {
      file: "changelog-page.module.css",
      rules: changelogRules,
      fgSelector: ".secondaryLink:hover .size",
      bgSelector: ".secondaryLink:hover",
      expectedToken: "var(--tb-muted-on-soft)",
    },
    {
      file: "download-page.module.css",
      rules: downloadRules,
      fgSelector: ".archivePrimaryLink .archiveSize",
      bgSelector: ".archivePrimaryLink",
      expectedToken: "var(--tb-muted-on-soft)",
    },
    {
      file: "download-page.module.css",
      rules: downloadRules,
      fgSelector: ".archivePrimaryLink:hover .archiveSize",
      bgSelector: ".archivePrimaryLink:hover",
      expectedToken: "var(--tb-on-violet-muted)",
    },
    {
      file: "download-page.module.css",
      rules: downloadRules,
      fgSelector: ".archiveLink:hover .archiveSize",
      bgSelector: ".archiveLink:hover",
      expectedToken: "var(--tb-muted-on-soft)",
    },
    {
      file: "features-page.module.css",
      rules: featuresRules,
      fgSelector: ".playerStatus",
      bgSelector: ".playerPlaceholder",
      expectedToken: "var(--tb-muted-on-soft)",
    },
    {
      file: "features-page.module.css",
      rules: featuresRules,
      fgSelector: ".fallbackBody",
      bgSelector: ".playerFallback",
      expectedToken: "var(--tb-muted-on-soft)",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-description",
      bgSelector: ".violet-home",
      expectedToken: "var(--tb-muted)",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-acp-tab",
      bgSelector: ".violet-home",
      expectedToken: "var(--tb-muted)",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-panel-sub",
      bgSelector: ".vh-panel-paper",
      expectedToken: "var(--tb-muted-on-soft)",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-perf-xlabel em",
      bgSelector: ".vh-panel-paper",
      expectedToken: "var(--tb-muted-on-soft)",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-acp-caption",
      bgSelector: ".violet-home",
      expectedToken: "var(--tb-muted)",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-feat-index",
      bgSelector: ".vh-feat-card",
      expectedToken: "var(--tb-violet)",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-acp-session[aria-current='true'] .vh-acp-session-date",
      bgSelector: ".vh-acp-session[aria-current='true']",
      expectedToken: "var(--tb-on-violet-muted)",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-acp-tool[data-state='done'] .vh-acp-tool-state",
      bgSelector: ".vh-acp-tool",
      expectedToken: "#16774C",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-acp-tool[data-state='wait'] .vh-acp-tool-state",
      bgSelector: ".vh-acp-tool",
      expectedToken: "#9A5B13",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-code-file",
      bgSelector: ".vh-code",
      expectedToken: "#B3A7FF",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-code pre",
      bgSelector: ".vh-code",
      expectedToken: "#DCD7EC",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-code-keyword",
      bgSelector: ".vh-code",
      expectedToken: "#BDA6FF",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-code-type",
      bgSelector: ".vh-code",
      expectedToken: "#8FC4FF",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-code-annotation",
      bgSelector: ".vh-code",
      expectedToken: "#F5A8CF",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-code-string",
      bgSelector: ".vh-code",
      expectedToken: "#9FE3B7",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-code-number",
      bgSelector: ".vh-code",
      expectedToken: "#F3C486",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-code-method",
      bgSelector: ".vh-code",
      expectedToken: "#E7D598",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-code-builtin",
      bgSelector: ".vh-code",
      expectedToken: "#7FD6E8",
    },
    {
      file: "violet-home.css",
      rules: violetHomeRules,
      fgSelector: ".vh-code-comment",
      bgSelector: ".vh-code",
      expectedToken: "#9891B8",
    },
  ];

  for (const pairing of explicitPairings) {
    const fg = getPropertyForSelector(pairing.rules, pairing.fgSelector, "color");
    const bg = getPropertyForSelector(pairing.rules, pairing.bgSelector, "background");
    assert.equal(
      fg,
      pairing.expectedToken,
      `${pairing.file} ${pairing.fgSelector} should use ${pairing.expectedToken}`,
    );

    const ratio = contrastRatio(fg, bg, tokens);
    assert.ok(
      ratio >= WCAG_AA_NORMAL_TEXT_RATIO,
      `${pairing.file} ${pairing.fgSelector} (${fg}) on ${pairing.bgSelector} (${bg}) is ${ratio.toFixed(2)}:1 (< ${WCAG_AA_NORMAL_TEXT_RATIO}:1)`,
    );
  }

  // Verify every direct --tb-soft and --tb-violet surface rule with a text color in all four stylesheets meets >= 4.5:1.
  const modules: Array<[string, CssRule[]]> = [
    ["changelog-page.module.css", changelogRules],
    ["download-page.module.css", downloadRules],
    ["features-page.module.css", featuresRules],
    ["violet-home.css", violetHomeRules],
  ];

  for (const [file, rules] of modules) {
    for (const rule of rules) {
      const bg = rule.declarations.get("background") ?? rule.declarations.get("background-color");
      const fg = rule.declarations.get("color");
      if (!bg || !fg) continue;
      if (bg !== "var(--tb-soft)" && bg !== "var(--tb-violet)") continue;

      const ratio = contrastRatio(fg, bg, tokens);
      assert.ok(
        ratio >= WCAG_AA_NORMAL_TEXT_RATIO,
        `${file} "${rule.selectors.join(", ")}" pairs ${fg} on ${bg} (${ratio.toFixed(2)}:1 < ${WCAG_AA_NORMAL_TEXT_RATIO}:1)`,
      );
    }
  }
});

function extractStubColorConst(name: string): string {
  const match = sponsorStubSource.match(new RegExp(`const\\s+${name}\\s*=\\s*["']([^"']+)["']`));
  assert.ok(match, `Expected constant ${name} in sponsor-ticket-stub.tsx`);
  return match[1];
}

function interpolateColor(a: RgbaColor, b: RgbaColor, t: number): RgbaColor {
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
    a: a.a + (b.a - a.a) * t,
  };
}

function contrastRatioRgba(fg: RgbaColor, bg: RgbaColor): number {
  const compositedFg = compositeOver(fg, bg);
  const l1 = relativeLuminance(compositedFg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

test("SponsorTicketStub Canvas text colors meet WCAG 2.2 AA contrast on composited ticket paper and .supporterLink is underlined at rest", () => {
  const emptyTokens = new Map<string, string>();
  const paperBase = parseColor(extractStubColorConst("PAPER_BASE_COLOR"), emptyTokens);
  const topTint = parseColor(extractStubColorConst("PAPER_TOP_TINT"), emptyTokens);
  const bottomTint = parseColor(extractStubColorConst("PAPER_BOTTOM_TINT"), emptyTokens);

  const topPaper = compositeOver(topTint, paperBase);
  const midPaper = compositeOver(interpolateColor(topTint, bottomTint, 0.5), paperBase);
  const bottomPaper = compositeOver(bottomTint, paperBase);

  for (const [platformId, palette] of Object.entries(PLATFORM_PALETTES)) {
    const ratio = contrastRatioRgba(parseColor(palette.accent, emptyTokens), topPaper);
    assert.ok(
      ratio >= WCAG_AA_NORMAL_TEXT_RATIO,
      `PLATFORM_PALETTES.${platformId}.accent (${palette.accent}) on top paper is ${ratio.toFixed(2)}:1 (< ${WCAG_AA_NORMAL_TEXT_RATIO}:1)`,
    );
  }

  for (const constName of ["INK_COLOR", "VIOLET_COLOR", "LAVENDER_COLOR"]) {
    const raw = extractStubColorConst(constName);
    const ratio = contrastRatioRgba(parseColor(raw, emptyTokens), midPaper);
    assert.ok(
      ratio >= WCAG_AA_NORMAL_TEXT_RATIO,
      `${constName} (${raw}) on mid paper is ${ratio.toFixed(2)}:1 (< ${WCAG_AA_NORMAL_TEXT_RATIO}:1)`,
    );
  }

  const dateRaw = extractStubColorConst("DATE_TEXT_COLOR");
  const dateRatio = contrastRatioRgba(parseColor(dateRaw, emptyTokens), bottomPaper);
  assert.ok(
    dateRatio >= WCAG_AA_NORMAL_TEXT_RATIO,
    `DATE_TEXT_COLOR (${dateRaw}) on bottom paper is ${dateRatio.toFixed(2)}:1 (< ${WCAG_AA_NORMAL_TEXT_RATIO}:1)`,
  );

  const sponsorRules = parseCssRules(sponsorCss);
  assert.equal(
    getPropertyForSelector(sponsorRules, ".supporterLink", "text-decoration"),
    "underline",
    ".supporterLink must show a non-color underline indicator at rest",
  );
  assert.equal(
    getPropertyForSelector(sponsorRules, ".supporterLink:hover", "color"),
    "var(--tb-violet)",
  );
  assert.equal(
    getPropertyForSelector(sponsorRules, ".supporterLink:focus-visible", "text-decoration-color"),
    "currentColor",
  );
});

test("AcpDemo inactive rail indicator and popup item focus-visible outline meet WCAG 2.2 AA non-text contrast (>= 3:1)", () => {
  const tokens = parseRootTokens(brandCss);
  const violetHomeRules = parseCssRules(violetHomeCss);

  const workspaceBg = parseColor(
    getPropertyForSelector(violetHomeRules, ".vh-acp-workspace", "background"),
    tokens,
  );
  const railBg = parseColor(
    getPropertyForSelector(violetHomeRules, ".vh-acp-rail button::before", "background"),
    tokens,
  );
  const railOpacity = Number(
    getPropertyForSelector(violetHomeRules, ".vh-acp-rail button::before", "opacity"),
  );
  assert.ok(
    Number.isFinite(railOpacity) && railOpacity > 0 && railOpacity <= 1,
    `Expected numeric opacity on .vh-acp-rail button::before, got ${railOpacity}`,
  );
  const railRatio = contrastRatioRgba({ ...railBg, a: railBg.a * railOpacity }, workspaceBg);
  assert.ok(
    railRatio >= WCAG_AA_NON_TEXT_RATIO,
    `.vh-acp-rail button::before (opacity ${railOpacity}) on .vh-acp-workspace is ${railRatio.toFixed(2)}:1 (< ${WCAG_AA_NON_TEXT_RATIO}:1)`,
  );

  const focusOutline = getPropertyForSelector(
    violetHomeRules,
    ".vh-acp-pop-item:focus-visible",
    "outline",
  );
  assert.notEqual(
    focusOutline.toLowerCase(),
    "none",
    ".vh-acp-pop-item:focus-visible must not remove the focus outline",
  );
  const outlineColorMatch = focusOutline.match(/(var\([^)]+\)|#[0-9a-fA-F]{3,6}|rgba?\([^)]+\))$/);
  assert.ok(
    outlineColorMatch,
    `Expected extractable outline color in ".vh-acp-pop-item:focus-visible { outline: ${focusOutline} }"`,
  );
  const outlineColor = parseColor(outlineColorMatch[1], tokens);
  const focusBg = parseColor(
    getPropertyForSelector(violetHomeRules, ".vh-acp-pop-item:focus-visible", "background"),
    tokens,
  );
  const popBg = parseColor(
    getPropertyForSelector(violetHomeRules, ".vh-acp-pop", "background"),
    tokens,
  );

  const outlineOnFocusBgRatio = contrastRatioRgba(outlineColor, focusBg);
  assert.ok(
    outlineOnFocusBgRatio >= WCAG_AA_NON_TEXT_RATIO,
    `.vh-acp-pop-item:focus-visible outline (${outlineColorMatch[1]}) on focus background is ${outlineOnFocusBgRatio.toFixed(2)}:1 (< ${WCAG_AA_NON_TEXT_RATIO}:1)`,
  );

  const outlineOnPopBgRatio = contrastRatioRgba(outlineColor, popBg);
  assert.ok(
    outlineOnPopBgRatio >= WCAG_AA_NON_TEXT_RATIO,
    `.vh-acp-pop-item:focus-visible outline (${outlineColorMatch[1]}) on .vh-acp-pop background is ${outlineOnPopBgRatio.toFixed(2)}:1 (< ${WCAG_AA_NON_TEXT_RATIO}:1)`,
  );
});

function extractBorderColor(declaration: string, context: string): string {
  const match = declaration.match(/(var\([^)]+\)|#[0-9a-fA-F]{3,6}|rgba?\([^)]+\))$/);
  assert.ok(match, `Expected extractable border color in ${context}: "${declaration}"`);
  return match[1];
}

test("brand.css input border tokens and form input borders meet WCAG 2.2 AA non-text contrast (>= 3:1)", () => {
  const tokens = parseRootTokens(brandCss);
  const changelogRules = parseCssRules(changelogCss);
  const violetHomeRules = parseCssRules(violetHomeCss);

  assert.equal(
    tokens.get("--tb-border"),
    "#E5E1EE",
    "brand.css must keep decorative --tb-border unchanged",
  );

  for (const tokenName of ["--tb-input-border", "--tb-input-border-hover"] as const) {
    const rawValue = tokens.get(tokenName);
    assert.ok(rawValue, `brand.css must define ${tokenName}`);
    assert.equal(
      parseColor(rawValue, tokens).a,
      1,
      `${tokenName} must be an opaque color to avoid compositing contrast drops`,
    );

    for (const surface of ["var(--tb-paper)", "#fffdf9", "#fff"] as const) {
      const ratio = contrastRatio(`var(${tokenName})`, surface, tokens);
      assert.ok(
        ratio >= WCAG_AA_NON_TEXT_RATIO,
        `${tokenName} (${rawValue}) on ${surface} is ${ratio.toFixed(2)}:1 (< ${WCAG_AA_NON_TEXT_RATIO}:1)`,
      );
    }
  }

  // /changelog search input default & hover borders
  const searchBorder = extractBorderColor(
    getPropertyForSelector(changelogRules, ".searchInput", "border"),
    "changelog-page.module.css .searchInput",
  );
  assert.equal(
    searchBorder,
    "var(--tb-input-border)",
    "changelog-page.module.css .searchInput border should use var(--tb-input-border)",
  );

  const searchHoverBorder = getPropertyForSelector(
    changelogRules,
    ".searchInput:hover:not(:disabled)",
    "border-color",
  );
  assert.equal(
    searchHoverBorder,
    "var(--tb-input-border-hover)",
    "changelog-page.module.css .searchInput:hover:not(:disabled) should use var(--tb-input-border-hover)",
  );

  const searchBg = getPropertyForSelector(changelogRules, ".searchInput", "background");
  for (const [label, borderColor] of [
    [".searchInput", searchBorder],
    [".searchInput:hover:not(:disabled)", searchHoverBorder],
  ] as const) {
    for (const surface of ["var(--tb-paper)", searchBg] as const) {
      const ratio = contrastRatio(borderColor, surface, tokens);
      assert.ok(
        ratio >= WCAG_AA_NON_TEXT_RATIO,
        `changelog-page.module.css ${label} border (${borderColor}) on ${surface} is ${ratio.toFixed(2)}:1 (< ${WCAG_AA_NON_TEXT_RATIO}:1)`,
      );
    }
  }

  // Homepage AcpDemo settings dialog input & textarea default & hover borders
  const dialogBg = getPropertyForSelector(violetHomeRules, ".vh-acp-dialog", "background");
  for (const selector of [".vh-acp-field input", ".vh-acp-field textarea"] as const) {
    const fieldBorder = extractBorderColor(
      getPropertyForSelector(violetHomeRules, selector, "border"),
      `violet-home.css ${selector}`,
    );
    assert.equal(
      fieldBorder,
      "var(--tb-input-border)",
      `violet-home.css ${selector} border should use var(--tb-input-border)`,
    );

    const hoverSelector = `${selector}:hover:not(:disabled)`;
    const fieldHoverBorder = getPropertyForSelector(violetHomeRules, hoverSelector, "border-color");
    assert.equal(
      fieldHoverBorder,
      "var(--tb-input-border-hover)",
      `violet-home.css ${hoverSelector} should use var(--tb-input-border-hover)`,
    );

    const fieldBg = getPropertyForSelector(violetHomeRules, selector, "background");
    for (const [label, borderColor] of [
      [selector, fieldBorder],
      [hoverSelector, fieldHoverBorder],
    ] as const) {
      for (const surface of [dialogBg, fieldBg] as const) {
        const ratio = contrastRatio(borderColor, surface, tokens);
        assert.ok(
          ratio >= WCAG_AA_NON_TEXT_RATIO,
          `violet-home.css ${label} border (${borderColor}) on ${surface} is ${ratio.toFixed(2)}:1 (< ${WCAG_AA_NON_TEXT_RATIO}:1)`,
        );
      }
    }
  }
});

test("PerfPanel baseline bars and legend swatches meet WCAG 2.2 AA non-text contrast (>= 3:1)", () => {
  const tokens = parseRootTokens(brandCss);
  const violetHomeRules = parseCssRules(violetHomeCss);

  const paperBg = getPropertyForSelector(violetHomeRules, ".vh-panel-paper", "background");
  const beforeBarBg = getPropertyForSelector(violetHomeRules, ".vh-perf-bar-before", "background");
  const beforeSwatchBg = getPropertyForSelector(violetHomeRules, ".vh-perf-swatch", "background");
  const afterSwatchBg = getPropertyForSelector(
    violetHomeRules,
    ".vh-perf-swatch-after",
    "background",
  );

  assert.equal(
    beforeBarBg,
    "var(--color-slate-400)",
    "violet-home.css .vh-perf-bar-before should use var(--color-slate-400)",
  );
  assert.equal(
    beforeSwatchBg,
    "var(--color-slate-400)",
    "violet-home.css .vh-perf-swatch should use var(--color-slate-400)",
  );
  assert.equal(
    parseColor(beforeBarBg, tokens).a,
    1,
    ".vh-perf-bar-before color token must be opaque to avoid compositing contrast drops",
  );

  for (const rule of violetHomeRules) {
    if (rule.selectors.includes(".vh-perf-bar-before")) {
      assert.equal(
        rule.declarations.has("box-shadow"),
        false,
        "violet-home.css .vh-perf-bar-before must not add an inset white top shadow that weakens top-edge contrast",
      );
    }
  }

  for (const [selector, fill] of [
    [".vh-perf-bar-before", beforeBarBg],
    [".vh-perf-swatch", beforeSwatchBg],
    [".vh-perf-swatch-after", afterSwatchBg],
  ] as const) {
    const ratio = contrastRatio(fill, paperBg, tokens);
    assert.ok(
      ratio >= WCAG_AA_NON_TEXT_RATIO,
      `violet-home.css ${selector} (${fill}) on .vh-panel-paper (${paperBg}) is ${ratio.toFixed(2)}:1 (< ${WCAG_AA_NON_TEXT_RATIO}:1)`,
    );
  }
});

test("about-page.module.css prose and list links keep resting underlines and WCAG AA contrast without affecting .actions buttons", () => {
  const tokens = parseRootTokens(brandCss);
  const aboutRules = parseCssRules(aboutCss);
  const paperBg = getPropertyForSelector(aboutRules, ".site", "background");

  for (const selector of [".section p a", ".list a"] as const) {
    assert.equal(
      getPropertyForSelector(aboutRules, selector, "text-decoration"),
      "underline",
      `about-page.module.css ${selector} must show a non-color underline indicator at rest`,
    );
    assert.equal(
      getPropertyForSelector(aboutRules, selector, "text-decoration-color"),
      "currentColor",
      `about-page.module.css ${selector} should use currentColor for underline`,
    );
    assert.equal(
      getPropertyForSelector(aboutRules, selector, "text-decoration-thickness"),
      "1px",
      `about-page.module.css ${selector} should set a 1px resting underline`,
    );
    assert.equal(
      getPropertyForSelector(aboutRules, selector, "text-underline-offset"),
      "3px",
      `about-page.module.css ${selector} should offset underline by 3px`,
    );
    assert.equal(
      getPropertyForSelector(aboutRules, selector, "text-decoration-skip-ink"),
      "auto",
      `about-page.module.css ${selector} should enable text-decoration-skip-ink: auto`,
    );

    const restColor = getPropertyForSelector(aboutRules, selector, "color");
    const restRatio = contrastRatio(restColor, paperBg, tokens);
    assert.ok(
      restRatio >= WCAG_AA_NORMAL_TEXT_RATIO,
      `about-page.module.css ${selector} (${restColor}) on ${paperBg} is ${restRatio.toFixed(2)}:1 (< ${WCAG_AA_NORMAL_TEXT_RATIO}:1)`,
    );

    for (const state of [":hover", ":focus-visible"] as const) {
      const stateSelector = `${selector}${state}`;
      const stateColor = getPropertyForSelector(aboutRules, stateSelector, "color");
      const stateRatio = contrastRatio(stateColor, paperBg, tokens);
      assert.ok(
        stateRatio >= WCAG_AA_NORMAL_TEXT_RATIO,
        `about-page.module.css ${stateSelector} (${stateColor}) on ${paperBg} is ${stateRatio.toFixed(2)}:1 (< ${WCAG_AA_NORMAL_TEXT_RATIO}:1)`,
      );
      assert.equal(
        getPropertyForSelector(aboutRules, stateSelector, "text-decoration-thickness"),
        "1.5px",
        `about-page.module.css ${stateSelector} should emphasize underline thickness on ${state}`,
      );
    }
  }

  assert.equal(
    getPropertyForSelector(aboutRules, ".section p a", "overflow-wrap"),
    "anywhere",
    "about-page.module.css .section p a should wrap long URLs or emails on narrow viewports",
  );
  assert.equal(
    getPropertyForSelector(aboutRules, ".actions a", "text-decoration"),
    "none",
    "about-page.module.css .actions a must retain button styling without underline",
  );
});
