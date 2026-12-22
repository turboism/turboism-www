'use client';
import Link from 'next/link';
import type { CSSProperties, PointerEvent, KeyboardEvent } from 'react';
import { m } from 'motion/react';
import type { BrandLocale } from '@/brand/shell';
import { BorderBeam } from '@/components/motion/border-beam';
import { TextReveal } from '@/components/motion/text-reveal';
import {
  DURATION_BASE_SEC,
  REVEAL_OFFSET_PX,
  VIOLET_EASE,
} from '@/components/motion/tokens';
import {
  ACTION_BUTTON_MAX_TILT_DEG,
  applyTiltVariables,
  resetTiltVariables,
} from '@/lib/tilt-3d';

const HERO_EYEBROW_DELAY_SEC = 0.02;
const HERO_TITLE_DELAY_SEC = 0.07;
const HERO_DESCRIPTION_DELAY_SEC = 0.18;
const HERO_ACTIONS_DELAY_SEC = 0.24;
const HERO_COMPAT_DELAY_SEC = 0.32;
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
  ko: { title: ['창작에 ', '집중', ''], description: '도구, 플러그인, 그리고 자동화.', supportBefore: '', supportAfter: ' 5.0.00 – 5.3.05 지원', compatibility: '호환성 안내', download: 'Turboism 다운로드', docs: '문서 읽기', features: '기능 데모', about: '이게 무엇인가요?', help: '기능 이름을 드래그하거나 방향키로 이동하세요. Home 키로 위치를 초기화하고 Escape 키로 움직임을 멈추거나 다시 시작할 수 있습니다.', move: '이동', field: '기능' },
  en: { title: ['Just ', 'create', ''], description: 'Tools, plugins, and automation.', supportBefore: 'Supports ', supportAfter: ' 5.0.00 – 5.3.05', compatibility: 'Compatibility notes', download: 'Get Turboism', docs: 'Read the docs', features: 'See it in action', about: 'What is this?', help: 'Drag capabilities to move them. Arrow keys move a focused word; Home resets it. Escape pauses or resumes ambient motion.', move: 'Move', field: 'Capabilities' },
  zh: { title: ['专注', '创作', ''], description: '工具、插件与自动化', supportBefore: '支持 ', supportAfter: ' 5.0.00 – 5.3.05', compatibility: '兼容性说明', download: '下载 Turboism', docs: '阅读文档', features: '功能演示', about: '这是什么？', help: '拖动能力词改变位置；方向键移动，Home 归位，Escape 暂停或继续漂浮。', move: '移动', field: '能力' },
  ja: { title: ['創作に', '集中', ''], description: 'ツール、プラグイン、そして自動化。', supportBefore: '', supportAfter: ' 5.0.00 – 5.3.05 対応', compatibility: '互換性について', download: 'Turboism を入手', docs: 'ドキュメント', features: '機能デモ', about: 'これは何？', help: 'ドラッグまたは矢印キーで移動。Home で戻し、Escape で動きを切り替えます。', move: '移動', field: '機能' },
};
function place(button: HTMLButtonElement, x: number, y: number) {
  const field = button.offsetParent as HTMLElement | null;
  if (!field) return;
  if (x === 0 && y === 0) {
    button.dataset.x = '0'; button.dataset.y = '0'; button.style.translate = '0px 0px';
    return;
  }
  const isAbsolute = getComputedStyle(button).position === 'absolute';
  const inset = isAbsolute ? 16 : 0;
  const leftOffset = isAbsolute ? button.offsetWidth / 2 : 0;
  const topOffset = isAbsolute ? button.offsetHeight / 2 : 0;
  const rightSpan = isAbsolute ? button.offsetWidth / 2 : button.offsetWidth;
  const bottomSpan = isAbsolute ? button.offsetHeight / 2 : button.offsetHeight;
  const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
  const minX = leftOffset + inset - button.offsetLeft;
  const maxX = Math.max(minX, field.clientWidth - rightSpan - inset - button.offsetLeft);
  const minY = topOffset + inset - button.offsetTop;
  const maxY = Math.max(minY, field.clientHeight - bottomSpan - inset - button.offsetTop);
  x = clamp(x, minX, maxX);
  y = clamp(y, minY, maxY);
  button.dataset.x = String(x); button.dataset.y = String(y); button.style.translate = `${x}px ${y}px`;
}
function start(event: PointerEvent<HTMLButtonElement>) {
  if (event.button !== 0) return;
  const button = event.currentTarget;
  button.dataset.startX = String(event.clientX - Number(button.dataset.x || 0));
  button.dataset.startY = String(event.clientY - Number(button.dataset.y || 0));
  button.setPointerCapture(event.pointerId); button.dataset.dragging = 'true';
}
function move(event: PointerEvent<HTMLButtonElement>) {
  const button = event.currentTarget;
  if (!button.hasPointerCapture(event.pointerId)) return;
  place(button, event.clientX - Number(button.dataset.startX), event.clientY - Number(button.dataset.startY));
}
function end(event: PointerEvent<HTMLButtonElement>) {
  const button = event.currentTarget; button.dataset.dragging = 'false';
  if (button.hasPointerCapture(event.pointerId)) button.releasePointerCapture(event.pointerId);
}
function keyboard(event: KeyboardEvent<HTMLButtonElement>) {
  const button = event.currentTarget; const amount = event.shiftKey ? 32 : 12;
  const delta: Record<string, [number, number]> = { ArrowLeft: [-amount, 0], ArrowRight: [amount, 0], ArrowUp: [0, -amount], ArrowDown: [0, amount] };
  if (event.key === 'Home') { event.preventDefault(); place(button, 0, 0); }
  else if (delta[event.key]) { event.preventDefault(); place(button, Number(button.dataset.x || 0) + delta[event.key][0], Number(button.dataset.y || 0) + delta[event.key][1]); }
}
// Deterministic per-word drift that settles within 5s so server and client render identical markup.
function wander(index: number): CSSProperties {
  const r = (n: number) => { const v = Math.sin((index + 1) * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
  const signed = (n: number, min: number, max: number) => Math.round((r(n) < .5 ? -1 : 1) * (min + r(n + 7) * (max - min)));
  return { '--i': index, '--dx': `${signed(1, 14, 32)}px`, '--dy': `${signed(2, 12, 26)}px`, '--dur': `${(3.2 + r(3) * 1.2).toFixed(2)}s`, '--delay': `${(r(4) * 0.4).toFixed(2)}s` } as CSSProperties;
}
export function VioletHero({ lang }: { lang: BrandLocale }) {
  const text = copy[lang];
  const headlineSegments = [
    text.title[0],
    <em key="highlight">{text.title[1]}</em>,
    text.title[2],
  ].filter((segment) => segment !== '');

  return <section className="violet-home" lang={lang === 'zh' ? 'zh-CN' : lang} aria-labelledby="violet-heading" onKeyDown={event => { if (event.key === 'Escape') { const node = event.currentTarget; node.dataset.paused = node.dataset.paused === 'true' ? 'false' : 'true'; } }}>
    <div className="vh-copy">
      <m.p
        className="vh-eyebrow"
        initial={{ opacity: 0, y: REVEAL_OFFSET_PX * 0.5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: DURATION_BASE_SEC, delay: HERO_EYEBROW_DELAY_SEC, ease: VIOLET_EASE }}
      >
        LESS ROUTINE, MORE CREATION
      </m.p>
      <h1 id="violet-heading">
        <TextReveal segments={headlineSegments} baseDelaySec={HERO_TITLE_DELAY_SEC} />
      </h1>
      <m.p
        className="vh-description"
        initial={{ opacity: 0, y: REVEAL_OFFSET_PX * 0.6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: DURATION_BASE_SEC, delay: HERO_DESCRIPTION_DELAY_SEC, ease: VIOLET_EASE }}
      >
        {text.description}
      </m.p>
      <m.div
        className="vh-actions"
        initial={{ opacity: 0, y: REVEAL_OFFSET_PX * 0.7 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: DURATION_BASE_SEC, delay: HERO_ACTIONS_DELAY_SEC, ease: VIOLET_EASE }}
      >
        <Link
          className="vh-secondary vh-about"
          href="/about"
          onPointerMove={(event) => applyTiltVariables(event.currentTarget, event, ACTION_BUTTON_MAX_TILT_DEG)}
          onPointerLeave={(event) => resetTiltVariables(event.currentTarget)}
        >
          {text.about}
        </Link>
        <Link
          className="vh-primary"
          href="/download"
          onPointerMove={(event) => applyTiltVariables(event.currentTarget, event, ACTION_BUTTON_MAX_TILT_DEG)}
          onPointerLeave={(event) => resetTiltVariables(event.currentTarget)}
        >
          <BorderBeam variant="primary" />
          {text.download}<span aria-hidden="true">↓</span>
        </Link>
        <Link
          className="vh-secondary"
          href="/features"
          onPointerMove={(event) => applyTiltVariables(event.currentTarget, event, ACTION_BUTTON_MAX_TILT_DEG)}
          onPointerLeave={(event) => resetTiltVariables(event.currentTarget)}
        >
          <BorderBeam variant="warm" />
          {text.features}
        </Link>
      </m.div>
      <m.p
        className="vh-compat"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: DURATION_BASE_SEC, delay: HERO_COMPAT_DELAY_SEC, ease: VIOLET_EASE }}
      >
        {text.supportBefore}<span className="vh-support">Cubism Editor</span>{text.supportAfter} · <a href="https://turboism.dev/docs/use/compatibility">{text.compatibility}</a>
      </m.p>
    </div>
    <p className="vh-sr" id="capability-help">{text.help}</p>
    <div className="vh-field" role="group" aria-label={text.field} aria-describedby="capability-help">{capabilities[lang].map((label, index) => <button key={index} type="button" className={`vh-word vh-word-${index}`} aria-label={`${text.move} ${label}`} style={wander(index)} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onKeyDown={keyboard}><span>{label}</span></button>)}</div>
  </section>;
}
