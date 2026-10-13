import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';

const source = readFileSync(new URL('../../src/components/download-copy.ts', import.meta.url), 'utf8');
const code = stripTypeScriptTypes(source);
const {downloadCopy} = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);

test('Chinese download page omits the introductory tagline', () => {
  assert.equal(downloadCopy.zh.intro, '');
});

test('Chinese EXE description uses the requested concise setup wording', () => {
  assert.equal(downloadCopy.zh.windowsHint, '通过安装向导配置');
});

test('Chinese Full and Thin descriptions match the exact required copy', () => {
  assert.equal(downloadCopy.zh.fullDesc, '包含框架与全部第一方插件');
  assert.equal(downloadCopy.zh.thinDesc, '仅框架，不含任何插件；可在 Cubism 内的插件市场或 turboism.dev/plugins 安装插件');
  assert.equal(downloadCopy.zh.fullVariant, '完整版');
  assert.equal(downloadCopy.zh.thinVariant, '精简版');
  assert.equal(downloadCopy.zh.fullHint, '手动安装, 包含框架与全部第一方插件');
});

test('all four locales provide Full and Thin copy and remove Lite wording', () => {
  const expectedDesc = {
    en: {
      fullDesc: 'Includes the framework and all first-party plugins',
      thinDesc: 'Framework only, no plugins included; install plugins via the Plugin Market in Cubism or at turboism.dev/plugins',
      fullVariant: 'Full',
      thinVariant: 'Thin',
      legacyInstaller: 'Installer (choose components during setup)',
    },
    zh: {
      fullDesc: '包含框架与全部第一方插件',
      thinDesc: '仅框架，不含任何插件；可在 Cubism 内的插件市场或 turboism.dev/plugins 安装插件',
      fullVariant: '完整版',
      thinVariant: '精简版',
      legacyInstaller: '安装器（安装时选择组件）',
    },
    ja: {
      fullDesc: 'フレームワークとすべての公式プラグインを同梱',
      thinDesc: 'フレームワークのみでプラグインは含まれません。Cubism 内のプラグインマーケットまたは turboism.dev/plugins から導入できます',
      fullVariant: '完全版',
      thinVariant: 'Thin',
      legacyInstaller: 'インストーラー（セットアップ時にコンポーネントを選択）',
    },
    ko: {
      fullDesc: '프레임워크와 모든 공식 플러그인 포함',
      thinDesc: '프레임워크만 포함하며 플러그인은 포함되지 않습니다. Cubism 내 플러그인 마켓이나 turboism.dev/plugins에서 설치할 수 있습니다',
      fullVariant: '전체 버전',
      thinVariant: 'Thin',
      legacyInstaller: '설치 프로그램(설치 중 구성 요소 선택)',
    },
  };

  for (const [lang, exp] of Object.entries(expectedDesc)) {
    assert.equal(downloadCopy[lang].fullDesc, exp.fullDesc);
    assert.equal(downloadCopy[lang].thinDesc, exp.thinDesc);
    assert.equal(downloadCopy[lang].fullVariant, exp.fullVariant);
    assert.equal(downloadCopy[lang].thinVariant, exp.thinVariant);
    assert.equal(downloadCopy[lang].legacyInstaller, exp.legacyInstaller);
    assert.ok(downloadCopy[lang].thin);
    assert.ok(downloadCopy[lang].thinHint);
    assert.equal(downloadCopy[lang].lite, undefined);
    assert.equal(downloadCopy[lang].liteHint, undefined);
  }
});

const approved = {
  en: {windowsHint: 'Configure through the installer wizard', fullHint: 'Manual installation, includes the framework and all first-party plugins'},
  ja: {windowsHint: 'インストールウィザードで設定', fullHint: '手動インストール、フレームワークと公式プラグインを同梱'},
  ko: {windowsHint: '설치 마법사로 설정', fullHint: '수동 설치, 프레임워크와 모든 공식 플러그인 포함'},
};
for (const [language, expected] of Object.entries(approved)) {
  test(`${language} download page uses the approved installer and manual-install copy`, () => {
    assert.equal(downloadCopy[language].windowsHint, expected.windowsHint);
    assert.equal(downloadCopy[language].fullHint, expected.fullHint);
    assert.ok(downloadCopy[language].javaHint);
    assert.ok(downloadCopy[language].thinHint);
  });
}

test('all four languages replace generic installation-guide compatibility copy and provide compatibility details labels', () => {
  assert.equal(downloadCopy.en.compatibilityDetails, 'Compatibility details');
  assert.equal(downloadCopy.zh.compatibilityDetails, '兼容性详情');
  assert.equal(downloadCopy.ja.compatibilityDetails, '互換性の詳細');
  assert.equal(downloadCopy.ko.compatibilityDetails, '호환성 상세');
  for (const [language, stale] of [
    ['en', 'See the installation guide for supported Cubism versions'],
    ['zh', '支持的 Cubism 版本请查看安装指南'],
    ['ja', '対応する Cubism バージョンは導入ガイドをご確認ください'],
    ['ko', '지원되는 Cubism 버전은 설치 안내에서 확인하세요'],
  ]) {
    assert.notEqual(downloadCopy[language].compatibility, stale);
    assert.match(downloadCopy[language].compatibility, /Cubism Editor/);
  }
});
