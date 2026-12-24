'use client';

import Link from 'next/link';
import type { BrandLocale } from '@/brand/shell';
import { BorderBeam } from '@/components/motion/border-beam';
import { WorkspacePreview } from '@/components/workspace-preview';
import { docsPath, homeSectionCopy, learnPath } from '@/data/home-copy';
import {
  ACTION_BUTTON_MAX_TILT_DEG,
  applyTiltVariables,
  resetTiltVariables,
} from '@/lib/tilt-3d';

export const capabilities = {
  ko: [
    '파라미터 일괄 전송',
    '미러 편집',
    '선택 브러시',
    '3D 모델 가져오기',
    '텍스처 아틀라스 자동 배치',
    '외부 PSD 편집',
    'PSD 클리핑 마스크 가져오기',
    '마스크 중복 검사',
    '명령 팔레트 (Ctrl+K)',
    '기록 패널',
    '팔레트 키워드 필터',
    '최근 파일 미리보기',
    '에디터 성능 최적화',
    'CPU / FPS / 메모리',
    'ACP 에이전트',
    'MCP',
    'WebDAV 자동 백업',
    '보호된 내보내기',
    '팔레트 라벨 색상',
    '사용자 테마',
    '플러그인 SDK 및 템플릿',
  ],
  en: [
    'Batch parameter transfer',
    'Mirror editing',
    'Selection brush',
    '3D model import',
    'Texture atlas packing',
    'External PSD editing',
    'PSD clipping mask import',
    'Duplicate mask check',
    'Command palette (Ctrl+K)',
    'History panel',
    'Palette keyword filter',
    'Recent file previews',
    'Editor performance tuning',
    'CPU / FPS / Memory',
    'ACP agents',
    'MCP',
    'WebDAV auto-backup',
    'Protected export',
    'Palette label colors',
    'Custom themes',
    'Plugin SDK & template',
  ],
  zh: [
    '参数批量转移',
    '镜像编辑',
    '选区笔刷',
    '3D 模型导入',
    '纹理集自动排版',
    '外部 PSD 编辑',
    'PSD 剪贴蒙版导入',
    '蒙版重复检查',
    '命令面板 (Ctrl+K)',
    '历史记录面板',
    '面板关键词过滤',
    '最近文件预览',
    '编辑器性能优化',
    'CPU / FPS / 内存监测',
    'ACP 智能体',
    'MCP',
    'WebDAV 自动备份',
    '受保护导出',
    '面板标签配色',
    '自定义主题',
    '插件 SDK 与模板',
  ],
  ja: [
    'パラメータ一括転送',
    'ミラー編集',
    '選択ブラシ',
    '3D モデル読み込み',
    'テクスチャアトラス自動配置',
    '外部 PSD 編集',
    'PSD クリッピングマスク読み込み',
    'マスク重複チェック',
    'コマンドパレット (Ctrl+K)',
    '履歴パネル',
    'パレットのキーワード絞り込み',
    '最近のファイルのプレビュー',
    'エディタのパフォーマンス最適化',
    'CPU / FPS / メモリ',
    'ACP エージェント',
    'MCP',
    'WebDAV 自動バックアップ',
    '保護付き書き出し',
    'パレットラベルの色分け',
    'カスタムテーマ',
    'プラグイン SDK とテンプレート',
  ],
} satisfies Record<BrandLocale, string[]>;

const copy = {
  ko: {
    title: ['창작에 ', '집중', ''],
    description: '도구, 플러그인, 그리고 자동화.',
    supportBefore: '',
    supportAfter: ' 5.0.00 – 5.3.05 지원',
    compatibility: '호환성 안내',
    download: 'Turboism 다운로드',
    docs: '문서 읽기',
    features: '기능 데모',
    about: '이게 무엇인가요?',
  },
  en: {
    title: ['Just ', 'create', ''],
    description: 'Tools, plugins, and automation.',
    supportBefore: 'Supports ',
    supportAfter: ' 5.0.00 – 5.3.05',
    compatibility: 'Compatibility notes',
    download: 'Get Turboism',
    docs: 'Read the docs',
    features: 'See it in action',
    about: 'What is this?',
  },
  zh: {
    title: ['专注', '创作', ''],
    description: '工具、插件与自动化',
    supportBefore: '支持 ',
    supportAfter: ' 5.0.00 – 5.3.05',
    compatibility: '兼容性说明',
    download: '下载 Turboism',
    docs: '阅读文档',
    features: '功能演示',
    about: '这是什么？',
  },
  ja: {
    title: ['創作に', '集中', ''],
    description: 'ツール、プラグイン、そして自動化。',
    supportBefore: '',
    supportAfter: ' 5.0.00 – 5.3.05 対応',
    compatibility: '互換性について',
    download: 'Turboism を入手',
    docs: 'ドキュメント',
    features: '機能デモ',
    about: 'これは何？',
  },
};

export function VioletHero({ lang }: { lang: BrandLocale }) {
  const text = copy[lang];
  const sections = homeSectionCopy[lang];
  const htmlLang = lang === 'zh' ? 'zh-CN' : lang;
  const compatibilityHref = docsPath(lang, 'use/compatibility');
  const docsHref = docsPath(lang);
  const learnHref = learnPath(lang);

  return (
    <div className="violet-home" lang={htmlLang}>
      <section className="vh-hero" aria-labelledby="violet-heading">
        <div className="vh-copy">
          <p className="vh-eyebrow">LESS ROUTINE, MORE CREATION</p>
          <h1 id="violet-heading">
            {text.title[0]}
            <em>{text.title[1]}</em>
            {text.title[2]}
          </h1>
          <p className="vh-description">{text.description}</p>
          <div className="vh-actions">
            <Link
              className="vh-primary"
              href="/download"
              onPointerMove={(event) =>
                applyTiltVariables(event.currentTarget, event, ACTION_BUTTON_MAX_TILT_DEG)
              }
              onPointerLeave={(event) => resetTiltVariables(event.currentTarget)}
            >
              <BorderBeam variant="primary" />
              {text.download}
              <span aria-hidden="true">↓</span>
            </Link>
            <Link
              className="vh-secondary vh-features-cta"
              href="/features"
              onPointerMove={(event) =>
                applyTiltVariables(event.currentTarget, event, ACTION_BUTTON_MAX_TILT_DEG)
              }
              onPointerLeave={(event) => resetTiltVariables(event.currentTarget)}
            >
              <BorderBeam variant="warm" />
              {text.features}
            </Link>
            <a
              className="vh-secondary"
              href={docsHref}
              onPointerMove={(event) =>
                applyTiltVariables(event.currentTarget, event, ACTION_BUTTON_MAX_TILT_DEG)
              }
              onPointerLeave={(event) => resetTiltVariables(event.currentTarget)}
            >
              {text.docs}
            </a>
          </div>
          <p className="vh-compat">
            {text.supportBefore}
            <span className="vh-support">Cubism Editor</span>
            {text.supportAfter} · <a href={compatibilityHref}>{text.compatibility}</a>
          </p>
        </div>

        <WorkspacePreview lang={lang} />
      </section>

      <section className="vh-section" aria-labelledby="vh-highlights-heading">
        <div className="vh-container">
          <header className="vh-section-head">
            <p className="vh-section-eyebrow">{sections.highlights.eyebrow}</p>
            <h2 id="vh-highlights-heading" className="vh-section-title">
              {sections.highlights.heading}
            </h2>
            <p className="vh-section-lead">{sections.highlights.lead}</p>
          </header>

          <div className="vh-highlights-grid">
            {sections.highlights.items.map((item) => (
              <article key={item.index} className="vh-highlight-card">
                <div className="vh-card-meta">
                  <span className="vh-card-index">{item.index}</span>
                  <span className="vh-card-tag">{item.tag}</span>
                </div>
                <h3 className="vh-card-title">{item.title}</h3>
                <p className="vh-card-body">{item.body}</p>
              </article>
            ))}
          </div>

          <div className="vh-section-footer">
            <Link className="vh-text-link" href="/features">
              {sections.highlights.cta}
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="vh-section" aria-labelledby="vh-ecosystem-heading">
        <div className="vh-container">
          <header className="vh-section-head">
            <p className="vh-section-eyebrow">{sections.ecosystem.eyebrow}</p>
            <h2 id="vh-ecosystem-heading" className="vh-section-title">
              {sections.ecosystem.heading}
            </h2>
            <p className="vh-section-lead">{sections.ecosystem.lead}</p>
          </header>

          <div className="vh-ecosystem-grid">
            <article className="vh-eco-card">
              <h3 className="vh-card-title">{sections.ecosystem.pluginsTitle}</h3>
              <p className="vh-card-body">{sections.ecosystem.pluginsBody}</p>
              <ul className="vh-tag-list">
                {sections.ecosystem.pluginsTags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
              <div className="vh-link-row">
                <a className="vh-text-link" href="/plugins">
                  {sections.ecosystem.pluginsLink}
                  <span aria-hidden="true">→</span>
                </a>
                <a className="vh-text-link" href="/sdk/index.html">
                  {sections.ecosystem.sdkLink}
                  <span aria-hidden="true">→</span>
                </a>
                <a className="vh-text-link" href={docsHref}>
                  {sections.ecosystem.docsLink}
                  <span aria-hidden="true">→</span>
                </a>
              </div>
            </article>

            <article className="vh-eco-card">
              <h3 className="vh-card-title">{sections.ecosystem.mcpTitle}</h3>
              <p className="vh-card-body">{sections.ecosystem.mcpBody}</p>
              <div className="vh-code-box">
                <p id="vh-mcp-code-caption" className="vh-code-caption">
                  {sections.ecosystem.mcpCodeCaption}
                </p>
                <pre
                  className="vh-code-pre"
                  tabIndex={0}
                  role="region"
                  aria-labelledby="vh-mcp-code-caption"
                >
                  <code>{sections.ecosystem.mcpSnippet.join('\n')}</code>
                </pre>
              </div>
              <div className="vh-link-row">
                <a className="vh-text-link" href={docsHref}>
                  {sections.ecosystem.mcpDocsLink}
                  <span aria-hidden="true">→</span>
                </a>
                <a className="vh-text-link" href={learnHref}>
                  {sections.ecosystem.learnLink}
                  <span aria-hidden="true">→</span>
                </a>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="vh-section vh-closing-section" aria-labelledby="vh-closing-heading">
        <div className="vh-container">
          <div className="vh-closing-card">
            <div className="vh-closing-copy">
              <p className="vh-section-eyebrow">{sections.closing.eyebrow}</p>
              <h2 id="vh-closing-heading" className="vh-section-title">
                {sections.closing.heading}
              </h2>
              <p className="vh-section-lead">{sections.closing.body}</p>
              <dl className="vh-compat-specs">
                <div>
                  <dt>{sections.closing.rangeLabel}</dt>
                  <dd className="vh-support">{sections.closing.rangeValue}</dd>
                </div>
                <div>
                  <dt>{sections.closing.platformLabel}</dt>
                  <dd>{sections.closing.platformValue}</dd>
                </div>
                <div>
                  <dt>{sections.closing.licenseLabel}</dt>
                  <dd>{sections.closing.licenseValue}</dd>
                </div>
              </dl>
            </div>

            <div className="vh-closing-actions">
              <Link className="vh-primary vh-closing-primary" href="/download">
                {sections.closing.downloadCta}
                <span aria-hidden="true">↓</span>
              </Link>
              <div className="vh-closing-links">
                <a className="vh-text-link" href={compatibilityHref}>
                  {sections.closing.compatibilityLink}
                </a>
                <Link className="vh-text-link" href="/changelog">
                  {sections.closing.changelogLink}
                </Link>
                <Link className="vh-text-link" href="/about">
                  {sections.closing.aboutLink}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
