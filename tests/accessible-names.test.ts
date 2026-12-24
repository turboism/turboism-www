import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const downloadPage = readFileSync(
  new URL("../src/components/download-page.tsx", import.meta.url),
  "utf8",
);
const sponsorPage = readFileSync(
  new URL("../src/components/sponsor-page.tsx", import.meta.url),
  "utf8",
);
const violetHero = readFileSync(
  new URL("../src/components/violet-hero.tsx", import.meta.url),
  "utf8",
);
const violetHomeCss = readFileSync(new URL("../src/app/violet-home.css", import.meta.url), "utf8");

test("PortableDownloadSection uses visible text for accessible name and aria-describedby for file details", () => {
  const portableSectionMatch = downloadPage.match(
    /function PortableDownloadSection\([\s\S]*?\n\}\n\nfunction AssetCard/,
  );
  assert.ok(portableSectionMatch, "PortableDownloadSection must exist");
  const section = portableSectionMatch[0];

  assert.doesNotMatch(section, /aria-label=/);
  assert.match(section, /aria-describedby=\{descriptionId\}/);
  assert.match(section, /<span id=\{descriptionId\} className="sr-only">/);
  assert.match(section, /\{`\$\{text\.download\} \$\{asset\.name\}`\}/);
});

test("AssetCard retains its aria-label starting with visible download text", () => {
  const assetCardMatch = downloadPage.match(/function AssetCard\([\s\S]*$/);
  assert.ok(assetCardMatch, "AssetCard must exist");
  assert.match(assetCardMatch[0], /aria-label=\{`\$\{text\.download\} \$\{asset\.name\}`\}/);
});

test("SponsorPage platform cards use visible labels and expose action context via aria-describedby", () => {
  assert.doesNotMatch(sponsorPage, /aria-label=\{getPlatformAriaLabel/);
  assert.match(sponsorPage, /aria-describedby=\{descriptionId\}/);
  assert.match(
    sponsorPage,
    /<span id=\{descriptionId\} className="sr-only">\s*\{getPlatformAriaLabel\(platform\.id, text\)\}\s*<\/span>/,
  );
});

test("VioletHero MCP code block is keyboard focusable with a localized region name and visible focus ring", () => {
  assert.match(
    violetHero,
    /<p\s+id="vh-mcp-code-caption"\s+className="vh-code-caption">\s*\{sections\.ecosystem\.mcpCodeCaption\}\s*<\/p>/,
  );

  const preTagMatch = violetHero.match(/<pre\b[^>]*className="vh-code-pre"[^>]*>/);
  assert.ok(preTagMatch, "pre.vh-code-pre must exist in VioletHero");
  const preTag = preTagMatch[0];
  assert.match(preTag, /\btabIndex=\{0\}/);
  assert.match(preTag, /\brole="region"/);
  assert.match(preTag, /\baria-labelledby="vh-mcp-code-caption"/);

  const focusVisibleMatch = violetHomeCss.match(/\.vh-code-pre:focus-visible\s*\{[^}]*\}/);
  assert.ok(focusVisibleMatch, ".vh-code-pre:focus-visible rule must exist in violet-home.css");
  assert.match(focusVisibleMatch[0], /outline:\s*2px solid var\(--tb-violet\);/);
  assert.match(focusVisibleMatch[0], /outline-offset:\s*-2px;/);
});
