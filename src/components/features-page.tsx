"use client";
import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { DEFAULT_LANGUAGE, type Language, persistLanguage, readStoredLanguage } from '@/lib/i18n';
import styles from './features-page.module.css';
const videos: [string, Record<Language, string>][] = [
  ['BV1U2ni6uE3j', {en:'Shortcuts and command palette', zh:'快捷键和命令面板', ja:'ショートカットとコマンドパレット', ko:'단축키와 명령 팔레트'}],
  ['BV13AnB67Ejw', {en:'External PSD editing', zh:'外部 PSD 编辑', ja:'外部 PSD 編集', ko:'외부 PSD 편집'}],
  ['BV1rPnN6qEzy', {en:'Selection brush', zh:'选区笔刷', ja:'選択ブラシ', ko:'선택 브러시'}],
  ['BV12YnN6mEqB', {en:'Real-time mirroring for warp deformers', zh:'弯曲变形器实时镜像操作', ja:'ワープデフォーマのリアルタイムミラー操作', ko:'워프 디포머 실시간 미러 조작'}],
  ['BV1tYnz61Eyo', {en:'One-click bounding box mirror for warp deformers', zh:'弯曲变形器包围框一键镜像', ja:'ワープデフォーマのバウンディングボックスをワンクリックでミラー', ko:'워프 디포머 바운딩 박스 원클릭 미러'}],
  ['BV1wcnN66EfM', {en:'Frame animation import', zh:'帧动画导入', ja:'フレームアニメーションのインポート', ko:'프레임 애니메이션 가져오기'}],
  ['BV1AFnN63EX3', {en:'3D model import', zh:'3D 模型导入', ja:'3D モデルのインポート', ko:'3D 모델 가져오기'}],
  ['BV11Xni6NEHn', {en:'Custom UI themes', zh:'自定义 UI 主题', ja:'カスタム UI テーマ', ko:'사용자 UI 테마'}],
  ['BV1A4WB6kE3Z', {en:'Native Tab enhancements', zh:'原生 Tab 增强', ja:'ネイティブ Tab 強化', ko:'네이티브 Tab 강화'}],
  ['BV1c8WB66Ehi', {en:'Batch parameter transfer', zh:'参数批量转移', ja:'パラメータの一括移行', ko:'파라미터 일괄 이동'}],
  ['BV1r8WB6zE36', {en:'Parameter lock and sync', zh:'参数锁定与同步', ja:'パラメータのロックと同期', ko:'파라미터 잠금 및 동기화'}],
  ['BV1A9sL6UErQ', {en:'ArtMesh mirror axis operations', zh:'图形网格镜像轴操作', ja:'アートメッシュのミラー軸操作', ko:'아트메쉬 미러 축 조작'}],
  ['BV1CFyWziED4', {en:'Recent file preview thumbnails', zh:'最近预览缩略图', ja:'最近使ったファイルのプレビューサムネイル', ko:'최근 파일 미리보기 썸네일'}],
  ['BV1pFyWziEZu', {en:'Texture atlas model image lock', zh:'纹理集模型图像锁定', ja:'テクスチャアトラスのモデル画像ロック', ko:'텍스처 아틀라스 모델 이미지 잠금'}],
  ['BV1i7y2zpEDJ', {en:'Row and column deformation for warp deformers', zh:'曲面变形器行列变形', ja:'ワープデフォーマの行・列変形', ko:'워프 디포머 행·열 변형'}],
  ['BV1tk1szSE6e', {en:'Performance optimizations', zh:'性能优化', ja:'パフォーマンス最適化', ko:'성능 최적화'}],
];
const copy: Record<Language, {eyebrow:string;title:string;lead:string;play:string;channel:string;download:string}> = {
  en:{eyebrow:'FEATURES',title:'See it in action',lead:'Short demos, each under half a minute. They load only when you press play.',play:'Play',channel:'More on Bilibili',download:'Get Turboism'},
  zh:{eyebrow:'功能演示',title:'看看它能做什么',lead:'每个演示都不到半分钟，点击播放后才会加载视频。',play:'播放',channel:'更多视频见哔哩哔哩',download:'下载 Turboism'},
  ja:{eyebrow:'機能紹介',title:'動作を見る',lead:'どれも 30 秒以内の短いデモです。再生を押すまで動画は読み込まれません。',play:'再生',channel:'Bilibili でもっと見る',download:'Turboism を入手'},
  ko:{eyebrow:'기능 소개',title:'직접 확인해 보세요',lead:'모두 30초 이내의 짧은 데모입니다. 재생을 누를 때까지 영상은 로드되지 않습니다.',play:'재생',channel:'Bilibili에서 더 보기',download:'Turboism 다운로드'},
};
const closeCopy: Record<Language, string> = {
  en: 'Close',
  zh: '关闭',
  ja: '閉じる',
  ko: '닫기',
};
function subscribe(callback:()=>void){window.addEventListener('turboism:language',callback);window.addEventListener('storage',callback);return()=>{window.removeEventListener('turboism:language',callback);window.removeEventListener('storage',callback);};}
const snapshot=()=>readStoredLanguage()??DEFAULT_LANGUAGE;
const serverSnapshot=()=>DEFAULT_LANGUAGE;
function VideoCard({id,title,play,onPlay}:{id:string;title:string;play:string;onPlay:()=>void}){
  return <figure className={styles.card}><div className={styles.frame}>
    <button type="button" onClick={onPlay} aria-label={`${play}: ${title}`}><img src={`/features/${id}.webp`} alt="" width={800} height={450} loading="lazy" decoding="async"/><span className={styles.play} aria-hidden="true">▶</span></button></div><figcaption>{title}</figcaption></figure>;
}
export function FeaturesPage(){
  const lang=useSyncExternalStore(subscribe,snapshot,serverSnapshot),text=copy[lang];
  const [activeVideo, setActiveVideo] = useState<{ id: string; title: string } | null>(null);

  useEffect(() => {
    if (!activeVideo) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveVideo(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeVideo]);

  function changeLanguage(next:Language){persistLanguage(next);window.dispatchEvent(new Event('turboism:language'));}
  return <div className={styles.site}><SiteHeader lang={lang} setLang={changeLanguage}/><main className={styles.main} lang={lang==='zh'?'zh-CN':lang}>
    <section className={styles.header} aria-labelledby="features-title">
      <p className={styles.eyebrow}>{text.eyebrow}</p>
      <h1 id="features-title">{text.title}</h1>
      <p className={styles.lead}>{text.lead}</p>
    </section>
    <div className={styles.grid}>{videos.map(([id,t])=><VideoCard key={id} id={id} title={t[lang]} play={text.play} onPlay={()=>setActiveVideo({id, title: t[lang]})}/>)}</div>
    <div className={styles.actions}><Link className={styles.primary} href="/download">{text.download}<span aria-hidden="true">↓</span></Link><a href="https://space.bilibili.com/4204300/lists/9225838?type=season" target="_blank" rel="noopener noreferrer">{text.channel}<span aria-hidden="true">↗</span></a></div>
    {activeVideo && (
      <div
        className={styles.modalBackdrop}
        onClick={() => setActiveVideo(null)}
        role="dialog"
        aria-modal="true"
        aria-label={activeVideo.title}
      >
        <div
          className={styles.modalContent}
          onClick={e => e.stopPropagation()}
        >
          <div className={styles.modalHeader}>
            <h2 className={styles.modalTitle}>{activeVideo.title}</h2>
            <button
              type="button"
              className={styles.modalClose}
              onClick={() => setActiveVideo(null)}
              aria-label={closeCopy[lang]}
            >
              ✕
            </button>
          </div>
          <div className={styles.modalPlayer}>
            <iframe
              src={`https://player.bilibili.com/player.html?bvid=${activeVideo.id}&page=1&autoplay=1&high_quality=1&danmaku=0`}
              title={activeVideo.title}
              allow="autoplay; fullscreen"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    )}
  </main><SiteFooter lang={lang}/></div>;
}
