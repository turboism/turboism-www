import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const downloadPage = readFileSync(
  new URL("../src/components/download-page.tsx", import.meta.url),
  "utf8",
);
const changelogPage = readFileSync(
  new URL("../src/components/changelog-page.tsx", import.meta.url),
  "utf8",
);
const featuresPage = readFileSync(
  new URL("../src/components/features-page.tsx", import.meta.url),
  "utf8",
);
const sponsorPage = readFileSync(
  new URL("../src/components/sponsor-page.tsx", import.meta.url),
  "utf8",
);
const homePanels = readFileSync(
  new URL("../src/components/home-panels.tsx", import.meta.url),
  "utf8",
);
const acpDemo = readFileSync(new URL("../src/components/acp-demo.tsx", import.meta.url), "utf8");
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

test("AssetIntegrity and DownloadVerifyStatus append sr-only asset names to disambiguate repeated controls", () => {
  const integrityMatch = downloadPage.match(/function AssetIntegrity\([\s\S]*$/);
  assert.ok(integrityMatch, "AssetIntegrity must exist");
  const integrity = integrityMatch[0];

  const srAssetSuffix = /<span className="sr-only">\{` \(\$\{asset\.name\}\)`\}<\/span>/g;
  assert.equal(
    integrity.match(srAssetSuffix)?.length ?? 0,
    5,
    "AssetIntegrity must append sr-only asset name to all 5 controls (summary, local file label, copy button, checksum link, GitHub fallback link)",
  );
  assert.match(
    integrity,
    /<summary className=\{styles\.integritySummary\}>[\s\S]*?\{text\.integrity\}[\s\S]*?<span className="sr-only">\{` \(\$\{asset\.name\}\)`\}<\/span>/,
  );
  assert.match(
    integrity,
    /<label htmlFor=\{fileInputId\} className=\{styles\.verifyFileTrigger\}>[\s\S]*?\{text\.verifyLocalFile\}[\s\S]*?<span className="sr-only">\{` \(\$\{asset\.name\}\)`\}<\/span>/,
  );
  assert.match(
    integrity,
    /data-copy-sha256[\s\S]*?\{copyState === ['"]copied['"] \? text\.copied : text\.copy\}[\s\S]*?<span className="sr-only">\{` \(\$\{asset\.name\}\)`\}<\/span>/,
  );
  assert.match(
    integrity,
    /data-checksum-link[\s\S]*?\{text\.checksum\} ↗<span className="sr-only">\{` \(\$\{asset\.name\}\)`\}<\/span>/,
  );
  assert.match(
    integrity,
    /data-github-fallback-link[\s\S]*?\{text\.githubFallback\} ↗<span className="sr-only">\{` \(\$\{asset\.name\}\)`\}<\/span>/,
  );

  const statusMatch = downloadPage.match(
    /function DownloadVerifyStatus\([\s\S]*?\n\}\n\nfunction PortableDownloadSection/,
  );
  assert.ok(statusMatch, "DownloadVerifyStatus must exist");
  const status = statusMatch[0];
  assert.equal(
    status.match(
      /\{text\.verifyCancel\}[\s\S]*?<span className="sr-only">\{` \(\$\{asset\.name\}\)`\}<\/span>/g,
    )?.length ?? 0,
    2,
    "DownloadVerifyStatus must append sr-only asset name to Cancel in both downloading and verifying states",
  );
  assert.match(
    status,
    /\{text\.retry\} ↻<span className="sr-only">\{` \(\$\{asset\.name\}\)`\}<\/span>/,
  );
  assert.match(
    status,
    /\{text\.directDownloadFallback\} ↓<span className="sr-only">\{` \(\$\{asset\.name\}\)`\}<\/span>/,
  );
  assert.match(
    status,
    /\{text\.githubBypass\} ↗<span className="sr-only">\{` \(\$\{asset\.name\}\)`\}<\/span>/,
  );
});

test("SponsorPage platform cards use visible labels and expose action context via aria-describedby", () => {
  assert.doesNotMatch(sponsorPage, /aria-label=\{getPlatformAriaLabel/);
  assert.match(sponsorPage, /aria-describedby=\{descriptionId\}/);
  assert.match(
    sponsorPage,
    /<span id=\{descriptionId\} className="sr-only">\s*\{getPlatformAriaLabel\(platform\.id, text\)\}\s*<\/span>/,
  );
});

test("SDK code card is keyboard focusable with a localized region name and visible focus ring", () => {
  assert.match(
    homePanels,
    /<span\s+className="vh-code-file"\s+id="vh-sdk-code-caption">\s*\{active\.caption\}\s*<\/span>/,
  );

  const preTagMatch = homePanels.match(/<pre\b[^>]*className="vh-code-pre"[^>]*>/);
  assert.ok(preTagMatch, "pre.vh-code-pre must exist in the SDK panel");
  const preTag = preTagMatch[0];
  assert.match(preTag, /\btabIndex=\{0\}/);
  assert.match(preTag, /\brole="region"/);
  assert.match(preTag, /\baria-labelledby="vh-sdk-code-caption"/);

  const focusVisibleMatch = violetHomeCss.match(/\.vh-code-pre:focus-visible\s*\{[^}]*\}/);
  assert.ok(focusVisibleMatch, ".vh-code-pre:focus-visible rule must exist in violet-home.css");
  assert.match(focusVisibleMatch[0], /outline:\s*2px solid var\(--tb-violet\);/);
  assert.match(focusVisibleMatch[0], /outline-offset:\s*-2px;/);
});

test("Changelog cards and Download previous versions append sr-only version context to all 5 repeated links", () => {
  const entryLinksMatch = changelogPage.match(
    /<div className=\{styles\.entryLinks\}>[\s\S]*?<\/div>\s*<\/header>/,
  );
  assert.ok(entryLinksMatch, "Changelog entryLinks container must exist");
  const entryLinks = entryLinksMatch[0];
  const entryVersionSuffix = /<span className="sr-only">\{` \(v\$\{entry\.version\}\)`\}<\/span>/g;
  assert.equal(
    entryLinks.match(entryVersionSuffix)?.length ?? 0,
    5,
    "Changelog entryLinks must append sr-only version suffix to all 5 links",
  );
  assert.match(
    entryLinks,
    /\{text\.windows\}[\s\S]*?<span className="sr-only">\{` \(v\$\{entry\.version\}\)`\}<\/span>/,
  );
  assert.match(
    entryLinks,
    /\{text\.installerChecksum\}\s*<span className="sr-only">\{` \(v\$\{entry\.version\}\)`\}<\/span>/,
  );
  assert.match(
    entryLinks,
    /\{text\.portable\}[\s\S]*?<span className="sr-only">\{` \(v\$\{entry\.version\}\)`\}<\/span>/,
  );
  assert.match(
    entryLinks,
    /\{text\.portableChecksum\}\s*<span className="sr-only">\{` \(v\$\{entry\.version\}\)`\}<\/span>/,
  );
  assert.match(
    entryLinks,
    /\{text\.githubRelease\} ↗\s*<span className="sr-only">\{` \(v\$\{entry\.version\}\)`\}<\/span>/,
  );

  const archiveLinksMatch = downloadPage.match(
    /<div className=\{styles\.archiveLinks\}>[\s\S]*?<\/div>\s*<\/m\.li>/,
  );
  assert.ok(archiveLinksMatch, "Download archiveLinks container must exist");
  const archiveLinks = archiveLinksMatch[0];
  const itemVersionSuffix = /<span className="sr-only">\{` \(v\$\{item\.version\}\)`\}<\/span>/g;
  assert.equal(
    archiveLinks.match(itemVersionSuffix)?.length ?? 0,
    5,
    "Download archiveLinks must append sr-only version suffix to all 5 links",
  );
  assert.match(
    archiveLinks,
    /\{text\.windows\}[\s\S]*?<span className="sr-only">\{` \(v\$\{item\.version\}\)`\}<\/span>/,
  );
  assert.match(
    archiveLinks,
    /\{text\.installerChecksum\}\s*<span className="sr-only">\{` \(v\$\{item\.version\}\)`\}<\/span>/,
  );
  assert.match(
    archiveLinks,
    /\{text\.portable\}[\s\S]*?<span className="sr-only">\{` \(v\$\{item\.version\}\)`\}<\/span>/,
  );
  assert.match(
    archiveLinks,
    /\{text\.portableChecksum\}\s*<span className="sr-only">\{` \(v\$\{item\.version\}\)`\}<\/span>/,
  );
  assert.match(
    archiveLinks,
    /\{text\.githubRelease\} ↗\s*<span className="sr-only">\{` \(v\$\{item\.version\}\)`\}<\/span>/,
  );
});

test("Homepage demo panels and ACP settings dialog use h2 headings with matching CSS selectors", () => {
  const panelHeadings = homePanels.match(
    /<header className="vh-panel-head">\s*<h2>\{copy\.title\}<\/h2>/g,
  );
  assert.equal(
    panelHeadings?.length ?? 0,
    3,
    "PerfPanel, FeaturesPanel, and DocPanel must render h2 headings inside .vh-panel-head",
  );
  assert.doesNotMatch(homePanels, /<h3\b/);

  assert.match(acpDemo, /<h2 id="acp-settings-title">\{copy\.settings\.title\}<\/h2>/);
  assert.doesNotMatch(acpDemo, /<h3\b/);

  assert.match(violetHomeCss, /\.vh-panel-head h2\s*\{/);
  assert.doesNotMatch(violetHomeCss, /\.vh-panel-head h3\b/);
  assert.match(violetHomeCss, /\.vh-acp-dialog-head h2\s*\{/);
  assert.doesNotMatch(violetHomeCss, /\.vh-acp-dialog-head h3\b/);
});

test("FeaturesPage VideoCard doc links append sr-only feature title without aria-label override", () => {
  const videoCardMatch = featuresPage.match(
    /function VideoCard\([\s\S]*?\n\}\n\nexport function FeaturesPage/,
  );
  assert.ok(videoCardMatch, "VideoCard must exist in features-page.tsx");
  const videoCard = videoCardMatch[0];

  const docLinkMatch = videoCard.match(/<a\b[^>]*className=\{styles\.docLink\}[^>]*>[\s\S]*?<\/a>/);
  assert.ok(docLinkMatch, "VideoCard docLink anchor must exist");
  const docLink = docLinkMatch[0];

  assert.doesNotMatch(docLink, /aria-label=/);
  assert.match(
    docLink,
    /\{readDocs\}\s*<span className="sr-only">\{` \(\$\{title\}\)`\}<\/span>\s*<span aria-hidden="true">→<\/span>/,
  );
});
