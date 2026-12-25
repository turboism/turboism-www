'use client';
import Link from 'next/link';
import type { BrandLocale } from '@/brand/shell';
import { HomePanels } from './home-panels';
import {
  ACTION_BUTTON_MAX_TILT_DEG,
  applyTiltVariables,
  resetTiltVariables,
} from '@/lib/tilt-3d';
const copy = {
  ko: { title: ['창작 ', '가속', ''], description: '도구, 플러그인, 그리고 자동화.', supportBefore: '', supportAfter: ' 5.0.00 – 5.3.04 지원', compatibility: '호환성 안내', download: 'Turboism 다운로드', features: '기능 데모', about: '이게 무엇인가요?' },
  en: { title: ['Create ', 'faster', ''], description: 'Tools, plugins, and automation.', supportBefore: 'Supports ', supportAfter: ' 5.0.00 – 5.3.04', compatibility: 'Compatibility notes', download: 'Get Turboism', features: 'See it in action', about: 'What is this?' },
  zh: { title: ['加速', '创作', ''], description: '工具、插件与自动化', supportBefore: '支持 ', supportAfter: ' 5.0.00 – 5.3.04', compatibility: '兼容性说明', download: '下载 Turboism', features: '功能演示', about: '这是什么？' },
  ja: { title: ['創作を', '加速', ''], description: 'ツール、プラグイン、そして自動化。', supportBefore: '', supportAfter: ' 5.0.00 – 5.3.04 対応', compatibility: '互換性について', download: 'Turboism を入手', features: '機能デモ', about: 'これは何？' },
} satisfies Record<BrandLocale, { title: [string, string, string]; description: string; supportBefore: string; supportAfter: string; compatibility: string; download: string; features: string; about: string }>;
export function VioletHero({ lang }: { lang: BrandLocale }) {
  const text = copy[lang];
  return <section className="violet-home" lang={lang === 'zh' ? 'zh-CN' : lang} aria-labelledby="violet-heading">
    <div className="vh-layout">
      <div className="vh-copy">
        <p className="vh-eyebrow">LESS ROUTINE, MORE CREATION</p>
        <h1 id="violet-heading">{text.title[0]}<em>{text.title[1]}</em>{text.title[2]}</h1>
        <p className="vh-description">{text.description}</p>
        <div className="vh-actions">
          <Link
            className="vh-primary"
            href="/download"
            onPointerMove={(event) => applyTiltVariables(event.currentTarget, event, ACTION_BUTTON_MAX_TILT_DEG)}
            onPointerLeave={(event) => resetTiltVariables(event.currentTarget)}
          >
            {text.download}<span aria-hidden="true">↓</span>
          </Link>
          <Link
            className="vh-secondary"
            href="/features"
            onPointerMove={(event) => applyTiltVariables(event.currentTarget, event, ACTION_BUTTON_MAX_TILT_DEG)}
            onPointerLeave={(event) => resetTiltVariables(event.currentTarget)}
          >
            {text.features}
          </Link>
          <Link className="vh-about" href="/about">{text.about}</Link>
        </div>
        <p className="vh-compat">{text.supportBefore}<span className="vh-support">Cubism Editor</span>{text.supportAfter} · <a href="https://turboism.dev/docs/use/compatibility">{text.compatibility}</a></p>
      </div>
      <HomePanels lang={lang} />
    </div>
  </section>;
}
