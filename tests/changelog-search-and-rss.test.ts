import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  CHANGELOG_QUERY_MAX_LENGTH,
  normalizeChangelogQuery,
  renderChangelogBatch,
  sliceChangelogHistory,
} from "../src/app/changelog/batch";
import {
  buildChangelogRssXml,
  createChangelogRssResponse,
  DEFAULT_RSS_MAX_ITEMS,
  escapeXml,
  getChangelogRssPayload,
  matchesIfNoneMatch,
  MAX_RSS_SNAPSHOT_CACHE_ENTRIES,
  RSS_CACHE_CONTROL,
  RSS_CONTENT_TYPE,
} from "../src/app/changelog/rss";
import {
  buildRssUrl,
  CHANGELOG_PAGE_SIZE,
  parseChannelFilter,
  type ChangelogFilter,
} from "../src/components/changelog-constants";
import { changelogCopy } from "../src/components/changelog-copy";
import type { Language } from "../src/lib/i18n";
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

test("sliceChangelogHistory preserves cross-field AND equivalence and invalidates cached search indexes on snapshot changes", () => {
  const history = buildFixtureHistory();

  // Cross-field AND: metadata (version / build / tag / compatibility) + notes (localized & English fallback)
  const versionAndZhNotes = sliceChangelogHistory(history, {
    query: "1.2.0 参数混合",
    locale: "zh",
  });
  assert.equal(versionAndZhNotes.totalCount, 1);
  assert.equal(versionAndZhNotes.slicedHistory.releases[0]?.tag, "v1.2.0");

  const buildAndEnglishFallback = sliceChangelogHistory(history, {
    query: "2105 reload",
    locale: "zh",
  });
  assert.equal(buildAndEnglishFallback.totalCount, 1);
  assert.equal(buildAndEnglishFallback.slicedHistory.releases[0]?.tag, "v1.3.0-beta.2");

  const tagAndZhCompat = sliceChangelogHistory(history, {
    query: "v1.2.0 支持",
    locale: "zh",
  });
  assert.equal(tagAndZhCompat.totalCount, 1);
  assert.equal(tagAndZhCompat.slicedHistory.releases[0]?.tag, "v1.2.0");

  const tagAndEnCompatInZh = sliceChangelogHistory(history, {
    query: "v1.2.0 supports",
    locale: "zh",
  });
  assert.equal(tagAndEnCompatInZh.totalCount, 1);
  assert.equal(tagAndEnCompatInZh.slicedHistory.releases[0]?.tag, "v1.2.0");

  // Locale without translation falls back to English notes without duplicating or dropping matches
  const jaFallback = sliceChangelogHistory(history, {
    query: "v1.3.0-beta.2 experimental",
    locale: "ja",
  });
  assert.equal(jaFallback.totalCount, 1);
  assert.equal(jaFallback.slicedHistory.releases[0]?.tag, "v1.3.0-beta.2");

  // Updating fetchedAt with modified content invalidates cache
  const firstTag = history.releases[0].tag;
  const updatedFetchedAtHistory: ReleaseHistoryResult = {
    status: "ready",
    fetchedAt: "2026-10-20T12:05:00Z",
    releases: history.releases.map((entry, idx) =>
      idx === 0
        ? {
            ...entry,
            notesByLanguage: {
              ...entry.notesByLanguage,
              zh: "### 更新亮点\n\n- 全新缓存失效验证关键字。",
            },
          }
        : entry,
    ),
  };
  const updatedMatch = sliceChangelogHistory(updatedFetchedAtHistory, {
    query: "缓存失效验证关键字",
    locale: "zh",
  });
  assert.equal(updatedMatch.totalCount, 1);
  assert.equal(updatedMatch.slicedHistory.releases[0]?.tag, firstTag);

  // Same fetchedAt but different snapshot signature (e.g. different count or first/last metadata) does not return stale index
  const differentSignatureSameFetchedAt: ReleaseHistoryResult = {
    status: "ready",
    fetchedAt: history.fetchedAt,
    releases: [
      {
        ...history.releases[0],
        name: "Turboism Rebuilt Snapshot",
        notesByLanguage: {
          ...history.releases[0].notesByLanguage,
          zh: "### 更新亮点\n\n- 同时间戳合成快照新内容。",
        },
      },
    ],
  };
  const syntheticMatch = sliceChangelogHistory(differentSignatureSameFetchedAt, {
    query: "同时间戳合成快照新内容",
    locale: "zh",
  });
  assert.equal(syntheticMatch.totalCount, 1);
  assert.equal(syntheticMatch.slicedHistory.releases[0]?.tag, firstTag);

  // Empty fetchedAt bypasses module-level snapshot Map cache so distinct arrays never collide
  const emptyFetchedAtA: ReleaseHistoryResult = {
    status: "ready",
    fetchedAt: "",
    releases: history.releases.map((entry, idx) =>
      idx === 0
        ? {
            ...entry,
            notesByLanguage: {
              ...entry.notesByLanguage,
              zh: "### 空时间戳 A\n\n- 仅存在于快照甲。",
            },
          }
        : entry,
    ),
  };
  const emptyFetchedAtB: ReleaseHistoryResult = {
    status: "ready",
    fetchedAt: "",
    releases: history.releases.map((entry, idx) =>
      idx === 0
        ? {
            ...entry,
            notesByLanguage: {
              ...entry.notesByLanguage,
              zh: "### 空时间戳 B\n\n- 仅存在于快照乙。",
            },
          }
        : entry,
    ),
  };
  assert.equal(
    sliceChangelogHistory(emptyFetchedAtA, { query: "仅存在于快照甲", locale: "zh" }).totalCount,
    1,
  );
  assert.equal(
    sliceChangelogHistory(emptyFetchedAtB, { query: "仅存在于快照甲", locale: "zh" }).totalCount,
    0,
  );
  assert.equal(
    sliceChangelogHistory(emptyFetchedAtB, { query: "仅存在于快照乙", locale: "zh" }).totalCount,
    1,
  );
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
  assert.match(
    xmlAll,
    /<link>https:\/\/turboism\.dev\/changelog\?channel=stable&amp;q=v1\.2\.0#v1\.2\.0<\/link>/,
  );
  assert.match(
    xmlAll,
    /<link>https:\/\/turboism\.dev\/changelog\?channel=beta&amp;q=v1\.3\.0-beta\.2#v1\.3\.0-beta\.2<\/link>/,
  );
  assert.match(
    xmlAll,
    /<link>https:\/\/turboism\.dev\/changelog\?channel=nightly&amp;q=v1\.3\.0-nightly\.20261020#v1\.3\.0-nightly\.20261020<\/link>/,
  );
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

test("buildRssUrl combines channel and lang parameters across all channels and locales", () => {
  const channels: readonly ChangelogFilter[] = ["all", "stable", "beta", "nightly"];
  const locales: readonly Language[] = ["en", "zh", "ja", "ko"];

  assert.equal(buildRssUrl("all", "en"), CHANGELOG_RSS_PATH);

  for (const channel of channels) {
    for (const lang of locales) {
      const url = buildRssUrl(channel, lang);
      const parsed = new URL(url, SITE_URL);
      assert.equal(parsed.pathname, CHANGELOG_RSS_PATH);
      assert.equal(parsed.searchParams.get("channel"), channel === "all" ? null : channel);
      assert.equal(parsed.searchParams.get("lang"), lang === "en" ? null : lang);
    }
  }
});

test("RSS item links resolve historical releases beyond CHANGELOG_PAGE_SIZE on first paint", () => {
  const raw = Array.from({ length: CHANGELOG_PAGE_SIZE + 5 }, (_, index) => {
    const minor = CHANGELOG_PAGE_SIZE + 5 - index;
    const tag = `v1.${minor}.0`;
    const day = String(28 - index).padStart(2, "0");
    return {
      tag_name: tag,
      name: `Turboism 1.${minor}.0`,
      draft: false,
      prerelease: false,
      published_at: `2026-10-${day}T10:00:00Z`,
      body: `Release notes for ${tag}`,
      assets: [],
    };
  });

  const history: ReleaseHistoryResult = {
    status: "ready",
    releases: parseGitHubReleasesHistory(raw),
    fetchedAt: "2026-10-29T00:00:00Z",
  };

  // Sanity check: the oldest entry (v1.1.0) is outside the default first page
  const defaultFirstPage = sliceChangelogHistory(history, {
    offset: 0,
    limit: CHANGELOG_PAGE_SIZE,
    locale: "en",
  });
  assert.equal(defaultFirstPage.slicedHistory.releases.length, CHANGELOG_PAGE_SIZE);
  assert.equal(
    defaultFirstPage.slicedHistory.releases.some((item) => item.tag === "v1.1.0"),
    false,
  );

  // Extract the RSS <item><link> for v1.1.0 and verify its query params surface v1.1.0 on page 1
  const xml = buildChangelogRssXml(history);
  const linkMatch = xml.match(
    /<link>(https:\/\/turboism\.dev\/changelog\?[^<]*v1\.1\.0#v1\.1\.0)<\/link>/,
  );
  assert.ok(linkMatch, "RSS XML must contain a deep link for historical release v1.1.0");
  const parsed = new URL(linkMatch[1].replace(/&amp;/g, "&"));
  assert.equal(parsed.hash, "#v1.1.0");

  const deepLinkedPage = sliceChangelogHistory(history, {
    channel: parsed.searchParams.get("channel"),
    query: parsed.searchParams.get("q"),
    offset: 0,
    limit: CHANGELOG_PAGE_SIZE,
    locale: "en",
  });
  assert.equal(
    deepLinkedPage.slicedHistory.releases.some((item) => item.tag === "v1.1.0"),
    true,
    "Historical release beyond CHANGELOG_PAGE_SIZE must appear on the first page when navigated from RSS",
  );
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
  assert.match(changelogView, /data-changelog-rss-copy/);
  assert.match(changelogView, /export \{ buildRssUrl,/);
  assert.match(changelogView, /buildRssUrl\(filter, lang\)/);
  assert.match(
    changelogView,
    /<a[\s\S]*?href=\{rssHref\}[\s\S]*?target="_blank"[\s\S]*?rel="noopener noreferrer"[\s\S]*?data-changelog-rss-link/,
  );
  assert.match(changelogView, /aria-live="polite"/);

  for (const locale of ["en", "ko", "zh", "ja"] as const) {
    const copy = changelogCopy[locale];
    for (const key of [
      "rssFeed",
      "rssFeedChannel",
      "copyRssUrl",
      "rssUrlCopied",
      "rssUrlCopiedAnnouncement",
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
    assert.ok(
      copy.rssFeedChannel.includes("{channel}"),
      `${locale}.rssFeedChannel must include {channel} placeholder`,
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

test("ChangelogPageView uses persistent sr-only live regions outside ChannelTransition instead of conditional aria-live nodes", () => {
  const changelogView = readFileSync(
    new URL("../src/components/changelog-page.tsx", import.meta.url),
    "utf8",
  );

  const channelTransitionIndex = changelogView.indexOf("<ChannelTransition");
  assert.ok(channelTransitionIndex > 0, "ChannelTransition must exist in ChangelogPageView");

  const beforeTransition = changelogView.slice(0, channelTransitionIndex);
  assert.match(
    beforeTransition,
    /<div[\s\S]*?className="sr-only"[\s\S]*?role="status"[\s\S]*?aria-live="polite"[\s\S]*?aria-atomic="true"[\s\S]*?data-changelog-live-status[\s\S]*?>/,
    "Persistent sr-only polite status live region must be mounted outside ChannelTransition",
  );
  assert.match(
    beforeTransition,
    /<div[\s\S]*?className="sr-only"[\s\S]*?role="alert"[\s\S]*?aria-atomic="true"[\s\S]*?data-changelog-live-alert[\s\S]*?>/,
    "Persistent sr-only alert live region must be mounted outside ChannelTransition",
  );

  const matchCountTag = changelogView.match(/<p[^>]*data-changelog-match-count[^>]*>/);
  assert.ok(matchCountTag, "data-changelog-match-count element must exist");
  assert.doesNotMatch(
    matchCountTag[0],
    /\baria-live=/,
    "Conditional data-changelog-match-count must not carry aria-live",
  );
  assert.doesNotMatch(
    matchCountTag[0],
    /\baria-atomic=/,
    "Conditional data-changelog-match-count must not carry aria-atomic",
  );

  const loadingSectionTag = changelogView.match(
    /<section[^>]*data-changelog-status="loading"[^>]*>/,
  );
  assert.ok(loadingSectionTag, "data-changelog-status=loading section must exist");
  assert.match(loadingSectionTag[0], /aria-busy="true"/);
  assert.doesNotMatch(
    loadingSectionTag[0],
    /\baria-live=/,
    "Conditional data-changelog-status=loading must not carry aria-live",
  );

  const errorSectionTag = changelogView.match(/<section[^>]*data-changelog-status="error"[^>]*>/);
  assert.ok(errorSectionTag, "data-changelog-status=error section must exist");
  assert.doesNotMatch(
    errorSectionTag[0],
    /\brole="alert"/,
    "Conditional data-changelog-status=error must not carry role=alert",
  );
});

function buildBulkRssHistory(count: number, fetchedAt: string): ReleaseHistoryResult {
  const rev = "b".repeat(40);
  const raw = Array.from({ length: count }, (_, index) => {
    const versionNum = count - index;
    const isBeta = index % 5 === 1;
    const tag = isBeta ? `v2.${versionNum}.0-beta.1` : `v2.${versionNum}.0`;
    const publishedAt = new Date(Date.UTC(2026, 10, 1, 0, 0, 0) - index * 3600_000).toISOString();
    return {
      tag_name: tag,
      name: `Turboism ${tag.slice(1)}`,
      draft: false,
      prerelease: isBeta,
      published_at: publishedAt,
      body: [
        `Release notes for ${tag}`,
        `<!-- turboism-notes-v1 ${JSON.stringify({
          sourceRevision: rev,
          locales: {
            en: `English notes for ${tag} with & <xml> "quotes" 'apos'`,
            zh: `中文说明 ${tag}`,
          },
        })} -->`,
        `<!-- turboism-build-v1 ${JSON.stringify({ buildNumber: 5000 + versionNum, sourceRevision: rev })} -->`,
      ].join("\n"),
      assets: [],
    };
  });

  return {
    status: "ready",
    releases: parseGitHubReleasesHistory(raw),
    fetchedAt,
  };
}

function instrumentReleaseNotesReads(history: ReleaseHistoryResult) {
  let reads = 0;
  const releases = history.releases.map((entry) => {
    const clone = { ...entry };
    const locales = entry.notesByLanguage;
    Object.defineProperty(clone, "notesByLanguage", {
      enumerable: true,
      configurable: true,
      get() {
        reads += 1;
        return locales;
      },
    });
    return clone;
  });

  return {
    history: {
      ...history,
      releases,
    },
    getReads: () => reads,
  };
}

test("escapeXml single-pass handles boundary control characters, consecutive entities, and preserves whitespace and Unicode", () => {
  const input = "\u0000\u0008\t\n\u000B\u000C\r\u000E\u001F\u007F\uFFFE\uFFFF&<>\"'&amp;日本語🚀";
  const escaped = escapeXml(input);
  assert.equal(escaped, "\t\n\r&amp;&lt;&gt;&quot;&apos;&amp;amp;日本語🚀");
});

test("buildChangelogRssXml caps default output to DEFAULT_RSS_MAX_ITEMS (30) latest matching releases and respects custom limit", () => {
  assert.equal(DEFAULT_RSS_MAX_ITEMS, 30);
  const history = buildBulkRssHistory(55, "2026-11-01T10:00:00Z");

  const defaultXml = buildChangelogRssXml(history);
  const itemMatches = defaultXml.match(/<item>/g) ?? [];
  assert.equal(itemMatches.length, DEFAULT_RSS_MAX_ITEMS);
  // Newest item (v2.55.0) and 30th item (v2.26.0) are present; 31st item (v2.25.0) is excluded
  assert.match(defaultXml, /<guid isPermaLink="false">turboism-release-v2\.55\.0<\/guid>/);
  assert.match(defaultXml, /<guid isPermaLink="false">turboism-release-v2\.26\.0<\/guid>/);
  assert.doesNotMatch(defaultXml, /<guid isPermaLink="false">turboism-release-v2\.25\.0<\/guid>/);

  // Channel filter is applied BEFORE the 30-item cap
  const stableXml = buildChangelogRssXml(history, { channel: "stable" });
  const stableItems = stableXml.match(/<item>/g) ?? [];
  assert.equal(stableItems.length, DEFAULT_RSS_MAX_ITEMS);
  assert.doesNotMatch(stableXml, /<category>beta<\/category>/);

  // Explicit custom limit and invalid limit fallbacks
  const customLimitXml = buildChangelogRssXml(history, { limit: 5 });
  assert.equal((customLimitXml.match(/<item>/g) ?? []).length, 5);

  const clampedLowXml = buildChangelogRssXml(history, { limit: 0 });
  assert.equal((clampedLowXml.match(/<item>/g) ?? []).length, 1);

  const nanLimitXml = buildChangelogRssXml(history, { limit: Number.NaN });
  assert.equal((nanLimitXml.match(/<item>/g) ?? []).length, DEFAULT_RSS_MAX_ITEMS);
});

test("getChangelogRssPayload caches by snapshot key with bounded LRU eviction and bypasses empty fetchedAt", () => {
  const baseHistory = buildBulkRssHistory(40, "2026-11-02T00:00:00Z");

  // First call serializes and reads notes for capped 30 items
  const firstReq = instrumentReleaseNotesReads(baseHistory);
  const firstPayload = getChangelogRssPayload(firstReq.history, { channel: "all", lang: "en" });
  assert.equal(firstReq.getReads(), DEFAULT_RSS_MAX_ITEMS);
  assert.match(firstPayload.etag, /^"[0-9a-f]+-[0-9a-f]+"$/);

  // Repeated call with fresh deserialized copy and unnormalized params hits cache with 0 reads
  const secondReq = instrumentReleaseNotesReads(baseHistory);
  const secondPayload = getChangelogRssPayload(secondReq.history, {
    channel: "bogus",
    lang: "unknown",
  });
  assert.equal(secondReq.getReads(), 0);
  assert.equal(secondPayload.xml, firstPayload.xml);
  assert.equal(secondPayload.etag, firstPayload.etag);

  // Distinct (channel, lang) builds its own cache slot
  const zhReq = instrumentReleaseNotesReads(baseHistory);
  const zhPayload = getChangelogRssPayload(zhReq.history, { channel: "all", lang: "zh" });
  assert.equal(zhReq.getReads(), DEFAULT_RSS_MAX_ITEMS);
  assert.notEqual(zhPayload.etag, firstPayload.etag);

  // Empty fetchedAt bypasses module-level snapshot cache
  const emptyA = instrumentReleaseNotesReads({ ...baseHistory, fetchedAt: "" });
  getChangelogRssPayload(emptyA.history);
  assert.equal(emptyA.getReads(), DEFAULT_RSS_MAX_ITEMS);

  const emptyB = instrumentReleaseNotesReads({ ...baseHistory, fetchedAt: "" });
  getChangelogRssPayload(emptyB.history);
  assert.equal(emptyB.getReads(), DEFAULT_RSS_MAX_ITEMS);

  // Populate MAX_RSS_SNAPSHOT_CACHE_ENTRIES newer snapshots to evict the oldest (2026-11-02T00:00:00Z)
  for (let i = 1; i <= MAX_RSS_SNAPSHOT_CACHE_ENTRIES; i += 1) {
    const minute = String(i).padStart(2, "0");
    const req = instrumentReleaseNotesReads({
      ...baseHistory,
      fetchedAt: `2026-11-02T01:${minute}:00Z`,
    });
    getChangelogRssPayload(req.history, { channel: "all", lang: "en" });
    assert.equal(req.getReads(), DEFAULT_RSS_MAX_ITEMS);
  }

  // Most recent snapshot is still cached
  const recentReq = instrumentReleaseNotesReads({
    ...baseHistory,
    fetchedAt: `2026-11-02T01:${String(MAX_RSS_SNAPSHOT_CACHE_ENTRIES).padStart(2, "0")}:00Z`,
  });
  getChangelogRssPayload(recentReq.history, { channel: "all", lang: "en" });
  assert.equal(recentReq.getReads(), 0);

  // Oldest snapshot (2026-11-02T00:00:00Z) was evicted and must re-serialize
  const evictedReq = instrumentReleaseNotesReads(baseHistory);
  getChangelogRssPayload(evictedReq.history, { channel: "all", lang: "en" });
  assert.equal(evictedReq.getReads(), DEFAULT_RSS_MAX_ITEMS);
});

test("matchesIfNoneMatch and createChangelogRssResponse support ETag, 304 Not Modified, and 503 without polluting cache", async () => {
  const etag = '"deadbeef01234567-100"';
  assert.equal(matchesIfNoneMatch(null, etag), false);
  assert.equal(matchesIfNoneMatch("", etag), false);
  assert.equal(matchesIfNoneMatch("   ", etag), false);
  assert.equal(matchesIfNoneMatch('"other"', etag), false);
  assert.equal(matchesIfNoneMatch(etag, etag), true);
  assert.equal(matchesIfNoneMatch(`W/${etag}`, etag), true);
  assert.equal(matchesIfNoneMatch(`"other", W/${etag}, "third"`, etag), true);
  assert.equal(matchesIfNoneMatch("*", etag), true);

  const fetchedAt = "2026-11-03T08:00:00Z";
  const unavailableHistory: ReleaseHistoryResult = {
    status: "unavailable",
    releases: [],
    fetchedAt,
  };
  const unavailableRes = createChangelogRssResponse(
    new Request("https://turboism.dev/changelog/rss.xml"),
    unavailableHistory,
  );
  assert.equal(unavailableRes.status, 503);
  assert.equal(unavailableRes.headers.get("cache-control"), "no-store");
  assert.equal(unavailableRes.headers.get("etag"), null);

  // Ready snapshot with the same fetchedAt must not be polluted by prior 503
  const readyHistory = buildBulkRssHistory(35, fetchedAt);
  const okRes = createChangelogRssResponse(
    new Request("https://turboism.dev/changelog/rss.xml?channel=stable&lang=zh"),
    readyHistory,
  );
  assert.equal(okRes.status, 200);
  assert.equal(okRes.headers.get("content-type"), RSS_CONTENT_TYPE);
  assert.equal(okRes.headers.get("cache-control"), RSS_CACHE_CONTROL);
  const responseEtag = okRes.headers.get("etag");
  assert.ok(responseEtag, "200 RSS response must include ETag header");
  const okBody = await okRes.text();
  assert.match(okBody, /<language>zh-CN<\/language>/);

  // Matching If-None-Match returns 304 Not Modified with empty body and consistent headers
  const notModifiedRes = createChangelogRssResponse(
    new Request("https://turboism.dev/changelog/rss.xml?channel=stable&lang=zh", {
      headers: { "if-none-match": responseEtag },
    }),
    readyHistory,
  );
  assert.equal(notModifiedRes.status, 304);
  assert.equal(notModifiedRes.headers.get("etag"), responseEtag);
  assert.equal(notModifiedRes.headers.get("cache-control"), RSS_CACHE_CONTROL);
  assert.equal(await notModifiedRes.text(), "");

  // Weak ETag variant also returns 304 Not Modified
  const weakNotModifiedRes = createChangelogRssResponse(
    new Request("https://turboism.dev/changelog/rss.xml?channel=stable&lang=zh", {
      headers: { "if-none-match": `W/${responseEtag}` },
    }),
    readyHistory,
  );
  assert.equal(weakNotModifiedRes.status, 304);
  assert.equal(await weakNotModifiedRes.text(), "");

  // Mismatched If-None-Match returns 200 with full XML body
  const mismatchedRes = createChangelogRssResponse(
    new Request("https://turboism.dev/changelog/rss.xml?channel=stable&lang=zh", {
      headers: { "if-none-match": '"stale-etag"' },
    }),
    readyHistory,
  );
  assert.equal(mismatchedRes.status, 200);
  assert.equal(await mismatchedRes.text(), okBody);
});
