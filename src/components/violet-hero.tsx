'use client';
import Link from 'next/link';
import type { CSSProperties, PointerEvent, KeyboardEvent } from 'react';
import type { BrandLocale } from '@/brand/shell';
export const capabilities = {
  ko: ['파라미터 일괄 전송', '텍스처 자동 배치', '미러 축 회전', '중복 마스크 검사', '실행 취소 기록', 'CPU / FPS / 메모리', '사용자 플러그인', '스크립트 자동화', 'MCP', 'WebDAV', '필터 바', '사용자 테마', '마스크 관계 가져오기'],
  en: ['Batch parameter transfer', 'Texture atlas packing', 'Mirror-axis rotation', 'Duplicate mask check', 'Undo history navigation', 'CPU / FPS / Memory', 'Custom plugins', 'Script automation', 'MCP', 'WebDAV', 'Filter bar', 'Custom themes', 'Mask relationship import'],
  zh: ['参数批量转移', '纹理自动排布', '镜像轴旋转', '蒙版重复检查', '撤销历史导航', 'CPU / FPS / 内存监测', '自定义插件', '脚本自动化', 'MCP', 'WebDAV', '过滤栏', '自定义主题', '蒙版关系导入'],
  ja: ['パラメータ一括転送', 'テクスチャ自動配置', 'ミラー軸回転', 'マスク重複チェック', '取り消し履歴', 'CPU / FPS / メモリ', 'カスタムプラグイン', 'スクリプト自動化', 'MCP', 'WebDAV', 'フィルターバー', 'カスタムテーマ', 'マスク関係のインポート'],
} satisfies Record<BrandLocale, string[]>;
const copy = {
  ko: { title: ['창작에 ', '집중', '.'], description: '도구, 플러그인, 그리고 자동화.', compatibility: 'Cubism Editor 5.x 지원 · 지원 버전은 릴리스마다 다릅니다', download: 'Turboism 다운로드', docs: '문서 읽기', help: '기능 이름을 드래그하거나 방향키로 이동하세요. Home 키로 위치를 초기화하고 Escape 키로 움직임을 멈추거나 다시 시작할 수 있습니다.', move: '이동', field: '기능' },
  en: { title: ['Just ', 'create', '.'], description: 'Tools, plugins, and automation.', compatibility: 'Cubism Editor 5.x · supported versions vary by release', download: 'Get Turboism', docs: 'Read the docs', help: 'Drag capabilities to move them. Arrow keys move a focused word; Home resets it. Escape pauses or resumes ambient motion.', move: 'Move', field: 'Capabilities' },
  zh: { title: ['专注', '创作', '。'], description: '工具、插件与自动化', compatibility: '适配 Cubism Editor 5.x · 各发布支持的版本见兼容性说明', download: '下载 Turboism', docs: '阅读文档', help: '拖动能力词改变位置；方向键移动，Home 归位，Escape 暂停或继续漂浮。', move: '移动', field: '能力' },
  ja: { title: ['創作に', '集中', '。'], description: 'ツール、プラグイン、そして自動化。', compatibility: 'Cubism Editor 5.x 対応 · 対応バージョンはリリースごとに異なります', download: 'Turboism を入手', docs: 'ドキュメント', help: 'ドラッグまたは矢印キーで移動。Home で戻し、Escape で動きを切り替えます。', move: '移動', field: '機能' },
};
function place(button: HTMLButtonElement, x: number, y: number) {
  const field = button.offsetParent as HTMLElement | null;
  if (!field) return;
  const inset = 16;
  const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
  x = clamp(x, button.offsetWidth / 2 + inset - button.offsetLeft, field.clientWidth - button.offsetWidth / 2 - inset - button.offsetLeft);
  y = clamp(y, button.offsetHeight / 2 + inset - button.offsetTop, field.clientHeight - button.offsetHeight / 2 - inset - button.offsetTop);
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
export function VioletHero({ lang }: { lang: BrandLocale }) {
  const text = copy[lang];
  return <section className="violet-home" lang={lang === 'zh' ? 'zh-CN' : lang} aria-labelledby="violet-heading" onKeyDown={event => { if (event.key === 'Escape') { const node = event.currentTarget; node.dataset.paused = node.dataset.paused === 'true' ? 'false' : 'true'; } }}>
    <div className="vh-copy"><p className="vh-eyebrow">LESS ROUTINE, MORE CREATION</p>
      <h1 id="violet-heading">{text.title[0]}<em>{text.title[1]}</em>{text.title[2]}</h1>
      <p className="vh-description">{text.description}</p>
      <div className="vh-actions"><Link className="vh-primary" href="/download">{text.download}<span aria-hidden="true">↓</span></Link><a className="vh-secondary" href="https://turboism.dev/docs">{text.docs}<span aria-hidden="true">→</span></a></div>
      <p className="vh-compat"><a href="https://turboism.dev/docs/use/compatibility">{text.compatibility}</a></p>
    </div>
    <p className="vh-sr" id="capability-help">{text.help}</p>
    <div className="vh-field" role="group" aria-label={text.field} aria-describedby="capability-help">{capabilities[lang].map((label, index) => <button key={index} type="button" className={`vh-word vh-word-${index}`} aria-label={`${text.move} ${label}`} style={{ '--i': index } as CSSProperties} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onKeyDown={keyboard}><span>{label}</span></button>)}</div>
  </section>;
}
