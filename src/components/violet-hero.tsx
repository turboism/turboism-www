import type { BrandLocale } from '@/brand/shell';
import { VioletHeroActions } from '@/components/violet-hero-actions';
import { HomePanels } from '@/components/home-panels';
import { acpCopy } from '@/components/acp-demo-copy';
import { panelsCopy } from '@/components/home-panels-copy';
import { docsPath } from '@/data/home-copy';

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
    title: ['加速', '创作', ''],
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
  const htmlLang = lang === 'zh' ? 'zh-CN' : lang;
  const compatibilityHref = docsPath(lang, 'use/compatibility');
  const docsHref = docsPath(lang);

  return (
    <section className="violet-home" lang={htmlLang} aria-labelledby="violet-heading">
      <div className="vh-layout">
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

        <HomePanels lang={lang} panels={panelsCopy[lang]} acp={acpCopy[lang]} />
      </div>
    </section>
  );
}
