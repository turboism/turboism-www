import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  CHANGELOG_QUERY_MAX_LENGTH,
  normalizeChangelogQuery,
  renderChangelogBatch,
  sliceChangelogHistory,
} from "../src/app/changelog/batch";
import { parseChannelFilter } from "../src/components/changelog-constants";
import {
  buildChangelogRssXml,
  escapeXml,
  RSS_CACHE_CONTROL,
  RSS_CONTENT_TYPE,
} from "../src/app/changelog/rss";
import { changelogCopy } from "../src/components/changelog-copy";
import {
  GITHUB_REPO_URL,
  parseGitHubReleasesHistory,
  type ReleaseHistoryResult,
} from "../src/lib/releases/history.mjs";
import {
  buildPageMetadata,
  CHANGELOG_RSS_ALTERNATES,
  CHANGELOG_RSS_PATH,
  SITE_URL,
} from "../src/lib/seo";

function buildFixtureHistory(): ReleaseHistoryResult {
  const rev = "a".repeat(40);
  const raw = [
    {
      tag_name: "v1.2.0",
      name: "Turboism 1.2.0 Cubism SDK Bridge",
      draft: false,
      prerelease: false,
      published_at: "2026-10-15T10:30:00Z",
      body: [
        "English fallback notes",
        `<!-- turboism-notes-v1 ${JSON.stringify({
          sourceRevision: rev,
          locales: {
            en: "### Highlights\n\n- Fixed Cubism SDK 5.1 parameter blending & timeline sync <tag>.",
            zh: "### 更新亮点\n\n- 修复了参数混合与时间轴同步问题。",
            ja: "### ハイライト\n\n- パラメータブレンドとタイムライン同期を修正しました。",
            ko: "### 주요 변경 사항\n\n- 파라미터 블렌딩 및 타임라인 동기화를 수정했습니다.",
          },
        })} -->`,
        `<!-- turboism-compatibility-v1 ${JSON.stringify({
          cubismEditor: {
            versions: ["5.0.00", "5.2.00"],
            ranges: [{ from: "5.0.00", to: "5.2.00" }],
          },
          platforms: ["windows-x64"],
          matrixUrl: "https://turboism.dev/docs/use/compatibility",
        })} -->`,
        `<!-- turboism-build-v1 ${JSON.stringify({ buildNumber: 2048, sourceRevision: rev })} -->`,
      ].join("\n"),
      assets: [
        {
          name: "TurboismInstaller-1.2.0.exe",
          size: 20_000_000,
          browser_download_url: `${GITHUB_REPO_URL}/releases/download/v1.2.0/TurboismInstaller-1.2.0.exe`,
        },
      ],
    },
    {
      tag_name: "v1.3.0-beta.2",
      name: "Turboism 1.3.0 Beta 2",
      draft: false,
      prerelease: true,
      published_at: "2026-10-18T08:00:00Z",
      body: [
        "Beta notes",
        `<!-- turboism-notes-v1 ${JSON.stringify({
          sourceRevision: rev,
          locales: {
            en: "Added experimental SDK hook and faster plugin reload.",
            zh: "新增实验性插件热重载能力。",
          },
        })} -->`,
        `<!-- turboism-build-v1 ${JSON.stringify({ buildNumber: 2105, sourceRevision: rev })} -->`,
      ].join("\n"),
      assets: [],
    },
    {
      tag_name: "v1.3.0-nightly.20261020",
      name: "Nightly 20261020",
      draft: false,
      prerelease: true,
      published_at: "2026-10-20T04:15:00Z",
      body: [
        "Nightly build with \u0000control\u0007 chars & <unsafe> 'quotes' \"double\"",
        `<!-- turboism-build-v1 ${JSON.stringify({ buildNumber: 2200, sourceRevision: rev })} -->`,
      ].join("\n"),
      assets: [],
    },
  ];

  return {
    status: "ready",
    releases: parseGitHubReleasesHistory(raw),
    fetchedAt: "2026-10-20T12:00:00Z",
  };
}

test("normalizeChangelogQuery trims, collapses whitespace, caps length, and handles non-strings", () => {
  assert.equal(normalizeChangelogQuery(undefined), "");
  assert.equal(normalizeChangelogQuery(null), "");
  assert.equal(normalizeChangelogQuery(123), "");
  assert.equal(normalizeChangelogQuery("   "), "");
  assert.equal(normalizeChangelogQuery("  Cubism   5.0 \t SDK "), "Cubism 5.0 SDK");

  const oversized = `  ${"a".repeat(CHANGELOG_QUERY_MAX_LENGTH + 50)}  `;
  assert.equal(normalizeChangelogQuery(oversized).length, CHANGELOG_QUERY_MAX_LENGTH);
});

test("sliceChangelogHistory supports multi-field case-insensitive AND search across version, tag, name, build, compatibility, and localized/English notes", () => {
  const history = buildFixtureHistory();

  // Version & tag match
  const byTag = sliceChangelogHistory(history, { query: "V1.2.0", locale: "en" });
  assert.equal(byTag.totalCount, 1);
  assert.equal(byTag.slicedHistory.releases[0]?.tag, "v1.2.0");

  // Build number match
  const byBuild = sliceChangelogHistory(history, { query: "2105", locale: "en" });
  assert.equal(byBuild.totalCount, 1);
  assert.equal(byBuild.slicedHistory.releases[0]?.tag, "v1.3.0-beta.2");

  // Compatibility summary match
  const byCompat = sliceChangelogHistory(history, { query: "5.0.00–5.2.00 windows", locale: "en" });
  assert.equal(byCompat.totalCount, 1);
  assert.equal(byCompat.slicedHistory.releases[0]?.tag, "v1.2.0");

  // Localized Chinese notes match
  const byZhNotes = sliceChangelogHistory(history, { query: "热重载", locale: "zh" });
  assert.equal(byZhNotes.totalCount, 1);
  assert.equal(byZhNotes.slicedHistory.releases[0]?.tag, "v1.3.0-beta.2");

  // English fallback notes still match when browsing in zh
  const byEnglishFallbackInZh = sliceChangelogHistory(history, {
    query: "sdk reload",
    locale: "zh",
  });
  assert.equal(byEnglishFallbackInZh.totalCount, 1);
  assert.equal(byEnglishFallbackInZh.slicedHistory.releases[0]?.tag, "v1.3.0-beta.2");

  // Channel + query intersection
  const betaSdk = sliceChangelogHistory(history, {
    channel: "beta",
    query: "sdk",
    locale: "en",
  });
  assert.equal(betaSdk.totalCount, 1);
  assert.equal(betaSdk.slicedHistory.releases[0]?.tag, "v1.3.0-beta.2");

  // Multi-term AND rejects partial matches
  const noMatch = sliceChangelogHistory(history, {
    query: "cubism nonexistent-token",
    locale: "en",
  });
  assert.equal(noMatch.totalCount, 0);
  assert.equal(noMatch.slicedHistory.releases.length, 0);
  assert.equal(noMatch.hasMore, false);

  // Pagination works on filtered results and renderChangelogBatch strips raw notes
  const paged = renderChangelogBatch(history, {
    channel: "all",
    query: "sdk",
    offset: 0,
    limit: 1,
    locale: "zh",
    renderReleaseNotes: ({ text, language }) => `${language}:${text}`,
  });
  assert.equal(paged.status, "ready");
  assert.equal(paged.totalCount, 2);
  assert.equal(paged.entries.length, 1);
  assert.equal(paged.hasMore, true);
  assert.equal(paged.entries[0]?.notes, "");
  assert.equal("notesByLanguage" in (paged.entries[0] ?? {}), false);
});

test("escapeXml strips illegal XML control characters and escapes all 5 XML entities", () => {
  const dirty = "A & B <tag> \"quoted\" 'single'\u0000\u0007\u000B\u001F\uFFFE\n\tOK";
  const escaped = escapeXml(dirty);
  assert.equal(escaped, "A &amp; B &lt;tag&gt; &quot;quoted&quot; &apos;single&apos;\n\tOK");
  assert.doesNotMatch(escaped, /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uFFFE\uFFFF]/);
});

test("buildChangelogRssXml outputs valid RSS 2.0 XML with channel/lang filtering, RFC 822 dates, anchors, and safe escaping", () => {
  const history = buildFixtureHistory();

  // Default all/en feed
  const xmlAll = buildChangelogRssXml(history);
  assert.match(xmlAll, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(xmlAll, /<rss version="2\.0" xmlns:atom="http:\/\/www\.w3\.org\/2005\/Atom">/);
  assert.match(xmlAll, /<language>en<\/language>/);
  assert.match(
    xmlAll,
    new RegExp(
      `<atom:link href="${SITE_URL.replace(/\./g, "\\.")}${CHANGELOG_RSS_PATH}" rel="self" type="application/rss\\+xml" />`,
    ),
  );
  assert.equal(xmlAll.match(/<item>/g)?.length, 3);
  assert.match(xmlAll, /<link>https:\/\/turboism\.dev\/changelog#v1\.2\.0<\/link>/);
  assert.match(xmlAll, /<guid isPermaLink="false">turboism-release-v1\.2\.0<\/guid>/);
  assert.match(xmlAll, /<pubDate>Thu, 15 Oct 2026 10:30:00 GMT<\/pubDate>/);
  assert.match(xmlAll, /<category>stable<\/category>/);
  assert.match(xmlAll, /<category>beta<\/category>/);
  assert.match(xmlAll, /<category>nightly<\/category>/);
  // Escaped entities & stripped control characters in nightly description
  assert.match(xmlAll, /control chars &amp; &lt;unsafe&gt; &apos;quotes&apos; &quot;double&quot;/);
  assert.doesNotMatch(xmlAll, /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/);

  // Stable-only feed
  const xmlStable = buildChangelogRssXml(history, { channel: "stable" });
  assert.equal(xmlStable.match(/<item>/g)?.length, 1);
  assert.match(xmlStable, /<title>Turboism Changelog \(Stable\)<\/title>/);
  assert.match(xmlStable, /<link>https:\/\/turboism\.dev\/changelog\?channel=stable<\/link>/);
  assert.match(xmlStable, /turboism-release-v1\.2\.0/);
  assert.doesNotMatch(xmlStable, /turboism-release-v1\.3\.0-beta\.2/);

  // Localized Chinese feed
  const xmlZh = buildChangelogRssXml(history, { lang: "zh" });
  assert.match(xmlZh, /<language>zh-CN<\/language>/);
  assert.match(xmlZh, /<title>Turboism 更新日志<\/title>/);
  assert.match(xmlZh, /修复了参数混合与时间轴同步问题/);
  assert.match(xmlZh, /支持 Cubism Editor 5\.0\.00–5\.2\.00/);

  // Invalid params safely fall back to all + en
  const xmlInvalid = buildChangelogRssXml(history, { channel: "bogus", lang: "xx" });
  assert.equal(xmlInvalid.match(/<item>/g)?.length, 3);
  assert.match(xmlInvalid, /<language>en<\/language>/);
});

test("RSS route handler reuses shared release history cache and enforces 503 no-store on outage", () => {
  const routeSource = readFileSync(
    new URL("../src/app/changelog/rss.xml/route.ts", import.meta.url),
    "utf8",
  );
  assert.match(routeSource, /from ["']@\/lib\/releases\/cached-history["']/);
  assert.match(routeSource, /getSharedReleaseHistory\(\)/);
  assert.doesNotMatch(routeSource, /\bloadReleaseHistory\b/);
  assert.match(routeSource, /status:\s*503/);
  assert.match(routeSource, /"Cache-Control":\s*"no-store"/);
  assert.equal(RSS_CONTENT_TYPE, "application/rss+xml; charset=utf-8");
  assert.equal(RSS_CACHE_CONTROL, "public, s-maxage=300, stale-while-revalidate=600");
});

test("SEO metadata and changelog UI wire RSS autodiscovery, search controls, anchors, and 4-locale copy", () => {
  const meta = buildPageMetadata({
    title: "Changelog",
    description: "Release history",
    path: "/changelog",
    alternatesTypes: CHANGELOG_RSS_ALTERNATES,
  });
  assert.equal(meta.alternates?.canonical, "/changelog");
  assert.deepEqual(meta.alternates?.types, CHANGELOG_RSS_ALTERNATES);

  const rootLayout = readFileSync(new URL("../src/app/layout.tsx", import.meta.url), "utf8");
  assert.match(rootLayout, /CHANGELOG_RSS_ALTERNATES/);

  const changelogRoute = readFileSync(
    new URL("../src/app/changelog/page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(changelogRoute, /alternatesTypes:\s*CHANGELOG_RSS_ALTERNATES/);
  assert.match(changelogRoute, /initialQuery=\{initialQuery\}/);

  const changelogView = readFileSync(
    new URL("../src/components/changelog-page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(changelogView, /id=\{entry\.tag\}/);
  assert.match(changelogView, /data-changelog-search-input/);
  assert.match(changelogView, /data-changelog-rss-link/);

  for (const locale of ["en", "ko", "zh", "ja"] as const) {
    const copy = changelogCopy[locale];
    for (const key of [
      "rssFeed",
      "searchLabel",
      "searchPlaceholder",
      "clearSearch",
      "matchCount",
      "totalCount",
      "searchEmpty",
      "searchEmptyText",
      "channelLoadError",
      "searchAllChannels",
      "showAllChannels",
    ] as const) {
      assert.ok(copy[key].trim().length > 0, `${locale}.${key} must be non-empty`);
    }
    assert.notEqual(
      copy.channelLoadError,
      copy.loadError,
      `${locale}.channelLoadError must be distinct from pagination loadError`,
    );
  }

  assert.match(changelogCopy.zh.channelLoadError, /[\u4e00-\u9fff]/);
  assert.match(changelogCopy.zh.searchAllChannels, /[\u4e00-\u9fff]/);
  assert.match(changelogCopy.zh.showAllChannels, /[\u4e00-\u9fff]/);
  assert.match(changelogCopy.ja.channelLoadError, /[\u3040-\u30ff]/);
  assert.match(changelogCopy.ja.searchAllChannels, /[\u3040-\u30ff]/);
  assert.match(changelogCopy.ja.showAllChannels, /[\u3040-\u30ff]/);
  assert.match(changelogCopy.ko.channelLoadError, /[가-힣]/);
  assert.match(changelogCopy.ko.searchAllChannels, /[가-힣]/);
  assert.match(changelogCopy.ko.showAllChannels, /[가-힣]/);
});

test("ChangelogPageView wires server route sync, pushState/popstate, flicker-free loading, and unavailable control disabling", () => {
  assert.equal(parseChannelFilter("stable"), "stable");
  assert.equal(parseChannelFilter("beta"), "beta");
  assert.equal(parseChannelFilter("nightly"), "nightly");
  assert.equal(parseChannelFilter("unknown"), "all");
  assert.equal(parseChannelFilter(null), "all");

  const changelogView = readFileSync(
    new URL("../src/components/changelog-page.tsx", import.meta.url),
    "utf8",
  );
  const changelogCss = readFileSync(
    new URL("../src/components/changelog-page.module.css", import.meta.url),
    "utf8",
  );

  // Server route params sync resets filter, searchInput, and activeQuery
  assert.match(changelogView, /routeParamsChanged/);
  assert.match(changelogView, /setFilter\(initialChannel\)/);
  assert.match(changelogView, /setSearchInput\(normalizedInitialQuery\)/);
  assert.match(changelogView, /setActiveQuery\(normalizedInitialQuery\)/);

  // Browser history pushState + popstate listener
  assert.match(changelogView, /window\.history\.pushState\(/);
  assert.doesNotMatch(changelogView, /window\.history\.replaceState\(/);
  assert.match(changelogView, /window\.addEventListener\("popstate",\s*handlePopState\)/);
  assert.match(changelogView, /parseChannelFilter\(params\.get\("channel"\)\)/);

  // Stale-while-loading preserves previous timeline & count with inline loading and narrowed transitionKey
  assert.match(changelogView, /isShowingStaleResults/);
  assert.match(changelogView, /data-changelog-inline-loading/);
  assert.match(changelogView, /aria-busy=\{isShowingStaleResults \|\| undefined\}/);
  assert.match(changelogView, /transitionKey=\{`\$\{panelState\}-\$\{displayedChannel\}`\}/);
  assert.match(changelogCss, /\.timelineLoading\b/);
  assert.match(changelogCss, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.timeline\b/);

  // Distinct channel/search error copy & explicit all-channel empty-state CTA
  const errorBlock = changelogView.match(/data-changelog-status="error"[\s\S]*?<\/section>/);
  assert.ok(errorBlock, "error section must exist");
  assert.match(errorBlock[0], /text\.channelLoadError/);
  assert.doesNotMatch(errorBlock[0], /text\.loadError/);
  assert.match(changelogView, /text\.searchAllChannels\s*:\s*text\.showAllChannels/);

  // Unavailable state disables filter buttons, search input, and clear button
  assert.match(changelogView, /const isUnavailable = effectiveStatus === "unavailable"/);
  assert.equal(
    [...changelogView.matchAll(/disabled=\{isUnavailable\}/g)].length,
    3,
    "channel filter buttons, search input, and clear button must all be disabled when unavailable",
  );
  assert.match(changelogCss, /\.filters button:disabled\b/);
  assert.match(changelogCss, /\.searchInput:disabled\b/);
  assert.match(changelogCss, /\.clearButton:disabled\b/);
});
