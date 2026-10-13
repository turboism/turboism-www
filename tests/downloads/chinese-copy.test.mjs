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

test('Chinese full archive description explicitly identifies manual installation', () => {
  assert.equal(downloadCopy.zh.fullHint, '手动安装, 包含框架与第一方插件');
});

test('other download choices are retained', () => {
  assert.equal(downloadCopy.zh.javaHint, '需要 Java 17 或更高版本，宿主支持情况请查看文档');
  assert.equal(downloadCopy.zh.liteHint, '仅包含框架，按需选择插件');
  for (const language of ['en', 'ja', 'ko']) {
    assert.equal(downloadCopy[language].intro, '');
    assert.ok(downloadCopy[language].windowsHint);
    assert.ok(downloadCopy[language].fullHint);
  }
});

const approved = {
  en: {windowsHint: 'Configure through the installer wizard', fullHint: 'Manual installation, includes the framework and first-party plugins'},
  ja: {windowsHint: 'インストールウィザードで設定', fullHint: '手動インストール、フレームワークと公式プラグインを同梱'},
  ko: {windowsHint: '설치 마법사로 설정', fullHint: '수동 설치, 프레임워크와 공식 플러그인 포함'},
};
for (const [language, expected] of Object.entries(approved)) {
  test(`${language} download page uses the approved installer and manual-install copy`, () => {
    assert.equal(downloadCopy[language].windowsHint, expected.windowsHint);
    assert.equal(downloadCopy[language].fullHint, expected.fullHint);
    assert.ok(downloadCopy[language].javaHint);
    assert.ok(downloadCopy[language].liteHint);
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
