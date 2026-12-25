import Link from 'next/link';
import type { BrandLocale } from '@/brand/shell';
import { VioletHeroActions } from '@/components/violet-hero-actions';
import { WorkspacePreview } from '@/components/workspace-preview';
import { docsPath, homeSectionCopy } from '@/data/home-copy';

const copy = {
  ko: {
    eyebrow: '반복은 줄이고, 창작에 집중',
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
    eyebrow: 'LESS ROUTINE, MORE CREATION',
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
    eyebrow: '减少重复，专注创作',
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
    eyebrow: '繰り返しを減らし、創作に集中',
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

  return (
    <div className="violet-home" lang={htmlLang}>
      <section className="vh-hero" aria-labelledby="violet-heading">
        <div className="vh-copy">
          <p className="vh-eyebrow">{text.eyebrow}</p>
          <h1 id="violet-heading">
            {text.title[0]}
            <em>{text.title[1]}</em>
            {text.title[2]}
          </h1>
          <p className="vh-description">{text.description}</p>
          <VioletHeroActions
            downloadLabel={text.download}
            featuresLabel={text.features}
            docsLabel={text.docs}
            docsHref={docsHref}
          />
          <p className="vh-compat">
            {text.supportBefore}
            <span className="vh-support">Cubism Editor</span>
            {text.supportAfter} · <a href={compatibilityHref}>{text.compatibility}</a>
          </p>
        </div>

        <WorkspacePreview preview={sections.preview} />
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
                <a className="vh-text-link" href={docsPath(lang, 'build-a-plugin/mcp')}>
                  {sections.ecosystem.mcpDocsLink}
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
