/** Isolated UI QA. This does NOT assert that the public release API is available. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';

let playwrightModule = process.env.PLAYWRIGHT_MODULE || 'playwright';
try {
  createRequire(import.meta.url)(playwrightModule);
} catch {
  if (existsSync('/tmp/download-qa/node_modules/playwright')) {
    playwrightModule = '/tmp/download-qa/node_modules/playwright';
  } else if (existsSync('/opt/dev/projects/turboism.dev/chat/node_modules/playwright')) {
    playwrightModule = '/opt/dev/projects/turboism.dev/chat/node_modules/playwright';
  }
}
const {chromium} = createRequire(import.meta.url)(playwrightModule);
const defaultChromium = ['/usr/bin/chromium', '/usr/bin/google-chrome'].find(p => existsSync(p));

const origin = process.env.SITE_ORIGIN || 'http://127.0.0.1:3000', api = 'https://api.turboism.dev', dir = 'artifacts/downloads-offline';
await mkdir(dir, {recursive: true});
await mkdir('artifacts', {recursive: true});
const report = {scope: 'Offline UI and browser-only fixtures; validates new and legacy release shapes', checks: []};

for (let i = 0; i < 60; i++) {
  try {
    const r = await fetch(origin + '/download', {signal: AbortSignal.timeout(25000)});
    if (r.ok) break;
  } catch {}
  if (i === 59) throw new Error('Page did not start');
  await new Promise(r => setTimeout(r, 1000));
}

function newFixture(channel = 'beta') {
  const version = channel === 'beta' ? '0.67.0-beta.3' : '1.0.0';
  const tag = 'v' + version;
  const root = `https://github.com/turboism/Turboism/releases/download/${tag}/`;
  const names = [
    `TurboismInstaller-${version}-full.exe`,
    `TurboismInstaller-${version}-thin.exe`,
    `turboism-${version}-full.zip`,
    `turboism-${version}-thin.zip`
  ];
  const kinds = ['windows-installer-full', 'windows-installer-thin', 'full', 'thin'];
  const variants = ['full', 'thin', 'full', 'thin'];
  const a = name => ({
    name,
    key: `files/${'b'.repeat(64)}/${name}`,
    url: root + name,
    size: 1234567,
    sha256: 'b'.repeat(64),
    mediaType: name.endsWith('.zip') ? 'application/zip' : 'application/octet-stream'
  });
  const compatibility = {
    cubismEditor: {
      versions: [
        '5.0.00','5.0.01','5.0.02','5.0.03','5.0.04','5.0.05','5.0.06',
        '5.1.00','5.1.01','5.1.02','5.1.03','5.2.00','5.2.01','5.2.02',
        '5.2.03','5.3.00','5.3.01','5.3.02','5.3.03','5.3.04'
      ],
      ranges: [{from: '5.0.00', to: '5.3.04'}]
    },
    platforms: ['windows-x64'],
    matrixUrl: 'https://turboism.dev/docs/use/compatibility'
  };
  return {
    schemaVersion: 1,
    channel,
    status: 'ready',
    updatedAt: '2026-09-09T00:00:00Z',
    release: {
      version,
      tag,
      channel,
      buildNumber: 10427,
      sourceRevision: 'a'.repeat(40),
      publishedAt: '2026-09-09T00:00:00Z',
      githubReleaseUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      changelogUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      notes: 'Browser-only fixture. Not a published release.',
      notesByLanguage: {
        en: 'English release notes',
        zh: '中文更新说明',
        ja: '日本語の更新内容',
        ko: '한국어 변경 사항: 업데이트 알림을 추가했습니다.'
      },
      compatibility,
      assets: names.map((name, i) => ({
        ...a(name),
        kind: kinds[i],
        variant: variants[i],
        sources: [
          {id: 'official', url: api + '/' + a(name).key},
          {id: 'github', url: root + name}
        ],
        checksum: {...a(name + '.sha256'), url: api + '/' + a(name + '.sha256').key}
      }))
    }
  };
}

function legacyFixture(channel = 'stable') {
  const version = channel === 'beta' ? '0.67.0-beta.2' : '0.44.0';
  const tag = 'v' + version;
  const root = `https://github.com/turboism/Turboism/releases/download/${tag}/`;
  const names = [
    `TurboismInstaller-${version}.exe`,
    `TurboismInstaller-${version}.jar`,
    `turboism-${version}-full.zip`,
    `turboism-${version}-lite.zip`
  ];
  const kinds = ['windows-installer', 'java-installer', 'full', 'lite'];
  const variants = [null, null, 'full', 'thin'];
  const a = name => ({
    name,
    key: `files/${'c'.repeat(64)}/${name}`,
    url: root + name,
    size: 2345678,
    sha256: 'c'.repeat(64),
    mediaType: name.endsWith('.zip') ? 'application/zip' : 'application/octet-stream'
  });
  return {
    schemaVersion: 1,
    channel,
    status: 'ready',
    updatedAt: '2026-09-09T00:00:00Z',
    release: {
      version,
      tag,
      channel,
      buildNumber: null,
      sourceRevision: 'c'.repeat(40),
      publishedAt: '2026-09-01T00:00:00Z',
      githubReleaseUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      changelogUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      notes: 'Legacy release notes',
      notesByLanguage: {
        en: 'Legacy English notes',
        zh: '旧版中文更新说明',
        ja: '旧版日本語の更新内容',
        ko: '구버전 한국어 변경 사항'
      },
      compatibility: null,
      assets: names.map((name, i) => ({
        ...a(name),
        kind: kinds[i],
        variant: variants[i],
        sources: [
          {id: 'official', url: api + '/' + a(name).key},
          {id: 'github', url: root + name}
        ],
        checksum: {...a(name + '.sha256'), url: api + '/' + a(name + '.sha256').key}
      }))
    }
  };
}

const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || defaultChromium
});

try {
  for (const width of [1440, 375]) {
    const context = await browser.newContext({viewport: {width, height: 1000}, reducedMotion: 'reduce'});
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));

    await page.goto(origin + '/download', {waitUntil: 'domcontentloaded'});
    const header = page.locator('header.tb-header');
    await header.waitFor();
    assert.equal(await page.locator('main h1').count(), 1);
    report.checks.push({
      test: 'server-rendered-page',
      width,
      actualState: await page.locator('[data-release-status]').count()
        ? await page.locator('[data-release-status]').getAttribute('data-release-status')
        : 'ready'
    });

    let mode = 'new-shape';
    await page.route(api + '/v1/releases/*.json', async route => {
      const channel = route.request().url().endsWith('beta.json') ? 'beta' : 'stable';
      if (mode === 'race' && channel === 'beta') await new Promise(r => setTimeout(r, 500));
      let body;
      if (mode === 'empty') {
        body = {schemaVersion: 1, channel, status: 'not_published', updatedAt: '2026-09-09T00:00:00Z', release: null};
      } else if (mode === 'error') {
        body = {schemaVersion: 1, channel, status: 'unavailable', release: null, error: {code: 'SYNC_UNAVAILABLE'}};
      } else if (mode === 'legacy-shape') {
        body = legacyFixture(channel);
      } else {
        body = newFixture(channel);
        if (mode === 'legacy-notes') {
          delete body.release.notesByLanguage.ko;
          body.release.compatibility = null;
        }
      }
      try {
        await route.fulfill({
          status: mode === 'error' ? 503 : 200,
          headers: {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
          body: JSON.stringify(body)
        });
      } catch {}
    });

    // Test new release shape (beta channel)
    await page.locator('[data-channel=beta]').click();
    await page.locator('article').first().waitFor();

    for (const locale of ['en', 'zh', 'ja', 'ko']) {
      if (width < 1200) await header.locator('summary').click();
      await header.locator(width < 1200 ? '.tb-menu-panel .tb-locale' : '.tb-header-row > .tb-language .tb-locale')
        .locator(`button[lang="${locale === 'zh' ? 'zh-CN' : locale}"]`).click();
      if (width < 1200) await header.locator('summary').click();
      await page.waitForFunction(l => document.documentElement.lang === (l === 'zh' ? 'zh-CN' : l), locale);
      await page.evaluate(() => document.fonts.ready);

      // Verify 4 product download articles: 2 in Full column, 2 in Thin column
      assert.equal(await page.locator('article').count(), 4);
      assert.equal(await page.locator('[data-variant=full]').count(), 1);
      assert.equal(await page.locator('[data-variant=thin]').count(), 1);
      assert.equal(await page.locator('[data-variant=full] article').count(), 2);
      assert.equal(await page.locator('[data-variant=thin] article').count(), 2);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

      // Verify that every data-asset-key on the page is unique
      const keys = await page.locator('[data-asset-key]').evaluateAll(nodes => nodes.map(n => n.getAttribute('data-asset-key')));
      assert.equal(new Set(keys).size, keys.length, 'Every data-asset-key on the page must be unique');

      // Verify Full and Thin descriptions
      const expectedCopy = {
        en: {
          fullDesc: 'Includes the framework and all first-party plugins',
          thinDesc: 'Framework only, no plugins included; install plugins via the Plugin Market in Cubism or at turboism.dev/plugins',
          fullVariant: 'Full',
          thinVariant: 'Thin',
        },
        zh: {
          fullDesc: '包含框架与全部第一方插件',
          thinDesc: '仅框架，不含任何插件；可在 Cubism 内的插件市场或 turboism.dev/plugins 安装插件',
          fullVariant: '完整版',
          thinVariant: '精简版',
        },
        ja: {
          fullDesc: 'フレームワークとすべての公式プラグインを同梱',
          thinDesc: 'フレームワークのみでプラグインは含まれません。Cubism 内のプラグインマーケットまたは turboism.dev/plugins から導入できます',
          fullVariant: '完全版',
          thinVariant: 'Thin',
        },
        ko: {
          fullDesc: '프레임워크와 모든 공식 플러그인 포함',
          thinDesc: '프레임워크만 포함하며 플러그인은 포함되지 않습니다. Cubism 내 플러그인 마켓이나 turboism.dev/plugins에서 설치할 수 있습니다',
          fullVariant: '전체 버전',
          thinVariant: 'Thin',
        },
      }[locale];

      const fullColText = await page.locator('[data-variant=full]').textContent();
      const thinColText = await page.locator('[data-variant=thin]').textContent();
      assert.ok(fullColText.includes(expectedCopy.fullDesc), `Full column in ${locale} must include exact full description`);
      assert.ok(thinColText.includes(expectedCopy.thinDesc), `Thin column in ${locale} must include exact thin description`);
      assert.ok(fullColText.includes(expectedCopy.fullVariant), `Full column in ${locale} must show ${expectedCopy.fullVariant}`);
      assert.ok(thinColText.includes(expectedCopy.thinVariant), `Thin column in ${locale} must show ${expectedCopy.thinVariant}`);

      // Verify "Lite" is NOT rendered anywhere
      assert.doesNotMatch(await page.locator('main').textContent(), /\bLite\b/);

      // Verify notes and compatibility
      assert.equal(await page.locator('[data-notes-language]').getAttribute('data-notes-language'), locale);
      assert.equal(await page.locator('[data-notes-language]').textContent(), newFixture('beta').release.notesByLanguage[locale]);
      assert.equal(await page.locator('[data-notes-fallback]').count(), 0);

      const expectedCompat = {
        en: 'Supports Cubism Editor 5.0.00–5.3.04 · Windows x64',
        zh: '支持 Cubism Editor 5.0.00–5.3.04 · Windows x64',
        ja: 'Cubism Editor 5.0.00–5.3.04 対応 · Windows x64',
        ko: 'Cubism Editor 5.0.00–5.3.04 지원 · Windows x64'
      }[locale];
      assert.equal(await page.locator('[data-release-compatibility]').getAttribute('data-release-compatibility'), 'ready');
      assert.equal(await page.locator('[data-compatibility-summary]').textContent(), expectedCompat);
      assert.equal(await page.locator('[data-compatibility-link]').getAttribute('href'), 'https://turboism.dev/docs/use/compatibility');

      // Screenshots for new-shape fixture
      await page.screenshot({path: `${dir}/fixture-${locale}-${width}.png`, fullPage: true});
      if (width === 1440 && (locale === 'zh' || locale === 'en')) {
        await page.screenshot({path: `artifacts/download-${locale}.png`, fullPage: true});
      }
      report.checks.push({test: 'new-fixture-layout', width, locale, passed: true});
    }

    // Segmented control filtering
    await page.locator('[data-variant-toggle=full]').click();
    assert.equal(await page.locator('article').count(), 2);
    assert.equal(await page.locator('[data-variant=full]').count(), 1);
    assert.equal(await page.locator('[data-variant=thin]').count(), 0);

    await page.locator('[data-variant-toggle=thin]').click();
    assert.equal(await page.locator('article').count(), 2);
    assert.equal(await page.locator('[data-variant=full]').count(), 0);
    assert.equal(await page.locator('[data-variant=thin]').count(), 1);

    await page.locator('[data-variant-toggle=all]').click();
    assert.equal(await page.locator('article').count(), 4);

    // Default download links point to official direct files
    assert.match(await page.locator('article a[aria-label]').first().getAttribute('href'), /^https:\/\/api\.turboism\.dev\/files\//);
    await page.locator('article details').first().locator('summary').click();
    assert.ok((await page.locator('article').first().textContent()).includes('b'.repeat(64)));

    // Test legacy release shape mapping: single legacy installer in Full, thin zip only in Thin, java extra
    mode = 'legacy-shape';
    await page.locator('[data-channel=beta]').click();
    await page.locator('article').first().waitFor();

    // Assert that every data-asset-key on the page is unique in legacy releases
    const legacyKeys = await page.locator('[data-asset-key]').evaluateAll(nodes => nodes.map(n => n.getAttribute('data-asset-key')));
    assert.equal(new Set(legacyKeys).size, legacyKeys.length, 'Every data-asset-key on the page must be unique in legacy release');

    // Exactly 4 articles total: 2 in Full, 1 in Thin, 1 in LegacyJavaExtra
    assert.equal(await page.locator('article').count(), 4);
    assert.equal(await page.locator('[data-variant=full] article').count(), 2);
    assert.equal(await page.locator('[data-variant=thin] article').count(), 1);
    assert.equal(await page.locator('[data-legacy-java]').count(), 1, 'Legacy Java installer must be shown as a muted extra');

    const legacyMainText = await page.locator('main').textContent();
    assert.ok(
      legacyMainText.includes('Installer (choose components during setup)') ||
      legacyMainText.includes('安装器（安装时选择组件）') ||
      legacyMainText.includes('インストーラー（セットアップ時にコンポーネントを選択）') ||
      legacyMainText.includes('설치 프로그램(설치 중 구성 요소 선택)'),
      'Legacy installer must be mapped to "Installer (choose components during setup)"'
    );
    assert.doesNotMatch(legacyMainText, /\bLite\b/, 'Lite must not appear in legacy mode either');

    // Screenshots for legacy fixture in zh and en
    if (width === 1440) {
      for (const locale of ['zh', 'en']) {
        await header.locator('.tb-header-row > .tb-language .tb-locale')
          .locator(`button[lang="${locale === 'zh' ? 'zh-CN' : locale}"]`).click();
        await page.waitForFunction(l => document.documentElement.lang === (l === 'zh' ? 'zh-CN' : l), locale);
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({path: `artifacts/download-legacy-${locale}.png`, fullPage: true});
        await page.screenshot({path: `${dir}/fixture-legacy-${locale}-${width}.png`, fullPage: true});
      }
      await header.locator('.tb-header-row > .tb-language .tb-locale')
        .locator('button[lang="ko"]').click();
      await page.waitForFunction(() => document.documentElement.lang === 'ko');
    }
    report.checks.push({test: 'legacy-shape-mapping', width, passed: true});

    // Notes fallback test (in Korean locale where Korean notes are deleted)
    mode = 'legacy-notes';
    await page.locator('[data-channel=beta]').click();
    await page.locator('[data-notes-fallback]').waitFor();
    assert.equal(await page.locator('[data-notes-language]').getAttribute('data-notes-language'), 'en');
    assert.equal(await page.locator('[data-notes-language]').textContent(), 'English release notes');
    assert.match(await page.locator('[data-notes-fallback]').textContent(), /한국어/);
    assert.equal(await page.locator('[data-release-compatibility]').getAttribute('data-release-compatibility'), 'fallback');
    assert.equal(await page.locator('a[href="/docs/ko/use/overview"]').count(), 1, 'Korean UI must link to an existing documentation locale');
    report.checks.push({test: 'legacy-notes-and-fallback', width, passed: true});

    // Offline empty and error states
    mode = 'empty';
    await page.locator('[data-channel=beta]').click();
    await page.locator('[data-release-status=not_published]').waitFor();
    assert.equal(await page.locator('article').count(), 0);

    mode = 'error';
    await page.locator('[data-channel=beta]').click();
    await page.locator('[data-release-status=unavailable]').waitFor();
    assert.equal(await page.locator('article').count(), 0);

    mode = 'race';
    await page.locator('[data-channel=beta]').click();
    await page.locator('[data-channel=stable]').click();
    await page.locator('article').first().waitFor();
    await page.waitForTimeout(700);
    assert.ok(!(await page.locator('main').textContent()).includes('0.67.0-beta.3'));

    assert.deepEqual(errors, []);
    report.checks.push({test: 'fixture-states-and-races', width, passed: true});
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile(dir + '/report.json', JSON.stringify(report, null, 2));
}

console.log('Offline UI checks passed for both new and legacy release shapes.');
