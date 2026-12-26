import type { Language } from "@/lib/i18n";

export type FeatureVideo = {
  id: string;
  title: string;
};

export type FeaturesCopy = {
  title: string;
  play: string;
  channel: string;
  download: string;
  close: string;
  loading: string;
  failedTitle: string;
  failedBody: string;
  retry: string;
  openBilibili: string;
};

const featureVideos: [string, Record<Language, string>][] = [
  [
    "BV1U2ni6uE3j",
    {
      en: "Shortcuts and command palette",
      zh: "快捷键和命令面板",
      ja: "ショートカットとコマンドパレット",
      ko: "단축키와 명령 팔레트",
    },
  ],
  [
    "BV13AnB67Ejw",
    {
      en: "External PSD editing",
      zh: "外部 PSD 编辑",
      ja: "外部 PSD 編集",
      ko: "외부 PSD 편집",
    },
  ],
  [
    "BV1rPnN6qEzy",
    {
      en: "Selection brush",
      zh: "选区笔刷",
      ja: "選択ブラシ",
      ko: "선택 브러시",
    },
  ],
  [
    "BV12YnN6mEqB",
    {
      en: "Real-time mirroring for warp deformers",
      zh: "弯曲变形器实时镜像操作",
      ja: "ワープデフォーマのリアルタイムミラー操作",
      ko: "워프 디포머 실시간 미러 조작",
    },
  ],
  [
    "BV1tYnz61Eyo",
    {
      en: "One-click bounding box mirror for warp deformers",
      zh: "弯曲变形器包围框一键镜像",
      ja: "ワープデフォーマのバウンディングボックスをワンクリックでミラー",
      ko: "워프 디포머 바운딩 박스 원클릭 미러",
    },
  ],
  [
    "BV1wcnN66EfM",
    {
      en: "Frame animation import",
      zh: "帧动画导入",
      ja: "フレームアニメーションのインポート",
      ko: "프레임 애니메이션 가져오기",
    },
  ],
  [
    "BV1AFnN63EX3",
    {
      en: "3D model import",
      zh: "3D 模型导入",
      ja: "3D モデルのインポート",
      ko: "3D 모델 가져오기",
    },
  ],
  [
    "BV11Xni6NEHn",
    {
      en: "Custom UI themes",
      zh: "自定义 UI 主题",
      ja: "カスタム UI テーマ",
      ko: "사용자 UI 테마",
    },
  ],
  [
    "BV1A4WB6kE3Z",
    {
      en: "Native Tab enhancements",
      zh: "原生 Tab 增强",
      ja: "ネイティブ Tab 強化",
      ko: "네이티브 Tab 강화",
    },
  ],
  [
    "BV1c8WB66Ehi",
    {
      en: "Batch parameter transfer",
      zh: "参数批量转移",
      ja: "パラメータの一括移行",
      ko: "파라미터 일괄 이동",
    },
  ],
  [
    "BV1r8WB6zE36",
    {
      en: "Parameter lock and sync",
      zh: "参数锁定与同步",
      ja: "パラメータのロックと同期",
      ko: "파라미터 잠금 및 동기화",
    },
  ],
  [
    "BV1A9sL6UErQ",
    {
      en: "ArtMesh mirror axis operations",
      zh: "图形网格镜像轴操作",
      ja: "アートメッシュのミラー軸操作",
      ko: "아트메쉬 미러 축 조작",
    },
  ],
  [
    "BV1CFyWziED4",
    {
      en: "Recent file preview thumbnails",
      zh: "最近预览缩略图",
      ja: "最近使ったファイルのプレビューサムネイル",
      ko: "최근 파일 미리보기 썸네일",
    },
  ],
  [
    "BV1pFyWziEZu",
    {
      en: "Texture atlas model image lock",
      zh: "纹理集模型图像锁定",
      ja: "テクスチャアトラスのモデル画像ロック",
      ko: "텍스처 아틀라스 모델 이미지 잠금",
    },
  ],
  [
    "BV1i7y2zpEDJ",
    {
      en: "Row and column deformation for warp deformers",
      zh: "曲面变形器行列变形",
      ja: "ワープデフォーマの行・列変形",
      ko: "워프 디포머 행·열 변형",
    },
  ],
  [
    "BV1tk1szSE6e",
    {
      en: "Performance optimizations",
      zh: "性能优化",
      ja: "パフォーマンス最適化",
      ko: "성능 최적화",
    },
  ],
];

export function getFeatureVideos(lang: Language): FeatureVideo[] {
  return featureVideos.map(([id, titles]) => ({ id, title: titles[lang] }));
}

export const featuresCopy: Record<Language, FeaturesCopy> = {
  en: {
    title: "See it in action",
    play: "Play",
    channel: "More on Bilibili",
    download: "Get Turboism",
    close: "Close",
    loading: "Loading video player…",
    failedTitle: "Video player did not load",
    failedBody:
      "The Bilibili embed may be slow or blocked on your network. You can retry or watch directly on Bilibili.",
    retry: "Retry",
    openBilibili: "Watch on Bilibili",
  },
  zh: {
    title: "看看它能做什么",
    play: "播放",
    channel: "更多视频见哔哩哔哩",
    download: "下载 Turboism",
    close: "关闭",
    loading: "正在加载视频播放器…",
    failedTitle: "视频播放器未能加载",
    failedBody:
      "哔哩哔哩嵌入式播放器可能加载较慢或被当前网络拦截。你可以重试，或直接前往哔哩哔哩观看。",
    retry: "重试",
    openBilibili: "在哔哩哔哩观看",
  },
  ja: {
    title: "動作を見る",
    play: "再生",
    channel: "Bilibili でもっと見る",
    download: "Turboism を入手",
    close: "閉じる",
    loading: "動画プレーヤーを読み込んでいます…",
    failedTitle: "動画プレーヤーを読み込めませんでした",
    failedBody:
      "Bilibili の埋め込みプレーヤーが低速、またはネットワークでブロックされている可能性があります。再試行するか、Bilibili で直接視聴できます。",
    retry: "再試行",
    openBilibili: "Bilibili で視聴",
  },
  ko: {
    title: "직접 확인해 보세요",
    play: "재생",
    channel: "Bilibili에서 더 보기",
    download: "Turboism 다운로드",
    close: "닫기",
    loading: "동영상 플레이어를 불러오는 중…",
    failedTitle: "동영상 플레이어를 불러오지 못했습니다",
    failedBody:
      "Bilibili 임베드 플레이어가 느리거나 네트워크에서 차단되었을 수 있습니다. 다시 시도하거나 Bilibili에서 직접 시청할 수 있습니다.",
    retry: "다시 시도",
    openBilibili: "Bilibili에서 보기",
  },
};
