'use client';
import Link from 'next/link';
import type { CSSProperties, PointerEvent, KeyboardEvent } from 'react';
import type { BrandLocale } from '@/brand/shell';
export const capabilities = {
  en: ['Batch parameter transfer', 'Texture atlas packing', 'Mirror-axis rotation', 'Duplicate mask check', 'Undo history navigation', 'CPU / FPS / Memory', 'Custom plugins', 'Script automation', 'MCP', 'WebDAV', 'Filter bar', 'Custom themes', 'Mask relationship import'],
  zh: ['参数批量转移', '纹理自动排布', '镜像轴旋转', '蒙版重复检查', '撤销历史导航', 'CPU / FPS / 内存监测', '自定义插件', '脚本自动化', 'MCP', 'WebDAV', '过滤栏', '自定义主题', '蒙版关系导入'],
  ja: ['パラメータ一括転送', 'テクスチャ自動配置', 'ミラー軸回転', 'マスク重複チェック', '取り消し履歴', 'CPU / FPS / メモリ', 'カスタムプラグイン', 'スクリプト自動化', 'MCP', 'WebDAV', 'フィルターバー', 'カスタムテーマ', 'マスク関係のインポート'],
} satisfies Record<BrandLocale, string[]>;
const copy = {
  en: { title: ['Just ', 'create', '.'], lead: 'A little more possibility for Live2D Cubism.', description: ['Tools, plugins, and automation.', 'Less repetition. More time for what you love.'], download: 'Get Turboism', docs: 'Read the docs', help: 'Drag capabilities to move them. Arrow keys move a focused word; Home resets it. Escape pauses or resumes ambient motion.', move: 'Move', field: 'Capabilities' },
  zh: { title: ['专注', '创作', '。'], lead: '为 Live2D Cubism，多添一点可能。', description: ['工具、插件与自动化。', '少一点重复，把时间留给真正喜欢的事。'], download: '下载 Turboism', docs: '阅读文档', help: '拖动能力词改变位置；方向键移动，Home 归位，Escape 暂停或继续漂浮。', move: '移动', field: '能力' },
  ja: { title: ['創作に', '集中', '。'], lead: 'Live2D Cubism に、もう少しの可能性を。', description: ['ツール、プラグイン、そして自動化。', '繰り返しを減らし、好きなことに時間を。'], download: 'Turboism を入手', docs: 'ドキュメント', help: 'ドラッグまたは矢印キーで移動。Home で戻し、Escape で動きを切り替えます。', move: '移動', field: '機能' },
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
      <p className="vh-lead">{text.lead}</p><p className="vh-description">{text.description[0]}<br/>{text.description[1]}</p>
      <div className="vh-actions"><Link className="vh-primary" href="/download">{text.download}<span aria-hidden="true">↓</span></Link><a className="vh-secondary" href="https://turboism.dev/docs">{text.docs}<span aria-hidden="true">→</span></a></div>
    </div>
    <p className="vh-sr" id="capability-help">{text.help}</p>
    <div className="vh-field" role="group" aria-label={text.field} aria-describedby="capability-help">{capabilities[lang].map((label, index) => <button key={index} type="button" className={`vh-word vh-word-${index}`} aria-label={`${text.move} ${label}`} style={{ '--i': index } as CSSProperties} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onKeyDown={keyboard}><span>{label}</span></button>)}</div>
  </section>;
}
