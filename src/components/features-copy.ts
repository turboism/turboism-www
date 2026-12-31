import type { Language } from "@/lib/i18n";

export type FeaturePillarId = "modeling" | "rigging" | "assets" | "workflow";

export type FeaturePillar = {
  id: FeaturePillarId;
  title: string;
  description: string;
};

export type FeatureVideo = {
  id: string;
  slug: string;
  anchorId: string;
  pillar: FeaturePillarId;
  title: string;
  summary: string;
  highlights: string[];
  docHref?: string;
};

export type HomeFeatureItem = {
  id: string;
  slug: string;
  title: string;
  detail: string;
  href: string;
};

export function featureAnchorId(slug: string): string {
  return `feature-${slug}`;
}

export function featureAnchorHref(slug: string): string {
  return `/features#${featureAnchorId(slug)}`;
}

export type FeaturesCopy = {
  title: string;
  lead: string;
  pillarNavLabel: string;
  pillars: FeaturePillar[];
  play: string;
  readDocs: string;
  channel: string;
  download: string;
  close: string;
  loading: string;
  failedTitle: string;
  failedBody: string;
  retry: string;
  openBilibili: string;
};

type LocalizedFeatureEntry = {
  id: string;
  slug: string;
  pillar: FeaturePillarId;
  docHref: string;
  title: Record<Language, string>;
  shortDetail: Record<Language, string>;
  summary: Record<Language, string>;
  highlights: Record<Language, [string, string]>;
};

const featureEntries: LocalizedFeatureEntry[] = [
  {
    id: "BV1rPnN6qEzy",
    slug: "selection-brush",
    pillar: "modeling",
    docHref: "use/first-party-plugins",
    title: {
      en: "Selection brush",
      zh: "选区笔刷",
      ja: "選択ブラシ",
      ko: "선택 브러시",
    },
    shortDetail: {
      en: "Brush-select vertices or objects in mesh & modeling views",
      zh: "在网格与建模视图中用笔刷选中顶点与对象",
      ja: "メッシュ・モデリング画面で頂点やオブジェクトをブラシ選択",
      ko: "메쉬·모델링 뷰에서 브러시로 정점과 오브젝트 선택",
    },
    summary: {
      en: "Paint over dense meshes to select vertices or objects smoothly instead of clicking or lassoing points one by one",
      zh: "在密集网格上直接涂抹选中顶点或对象，告别逐个点选与反复套索",
      ja: "高密度メッシュ上をなぞるだけで頂点やオブジェクトを直感的に選択でき、一点ずつの選択手間を減らします",
      ko: "조밀한 메쉬 위를 브러시로 칠하듯 드래그해 정점과 오브젝트를 빠르게 선택할 수 있습니다",
    },
    highlights: {
      en: ["Brush vertex selection", "Mesh & modeling views"],
      zh: ["笔刷框选顶点", "支持网格与建模视图"],
      ja: ["ブラシ頂点選択", "メッシュ・モデリング対応"],
      ko: ["브러시 정점 선택", "메쉬·모델링 뷰 지원"],
    },
  },
  {
    id: "BV12YnN6mEqB",
    slug: "warp-deformer-realtime-mirror",
    pillar: "modeling",
    docHref: "use/first-party-plugins",
    title: {
      en: "Real-time mirroring for warp deformers",
      zh: "弯曲变形器镜像对称编辑",
      ja: "ワープデフォーマのリアルタイムミラー操作",
      ko: "워프 디포머 실시간 미러 조작",
    },
    shortDetail: {
      en: "Hold Alt to mirror warp deformer control points live",
      zh: "按住 Alt 实时镜像对称编辑弯曲变形器控制点",
      ja: "Alt ドラッグでワープデフォーマをリアルタイム対称編集",
      ko: "Alt 드래그로 워프 디포머 제어점을 실시간 대칭 편집",
    },
    summary: {
      en: "Hold Alt while dragging Warp Deformer control points to mirror edits in real time and keep symmetrical shapes aligned",
      zh: "按住 Alt 拖动弯曲变形器控制点即可实时镜像对称变形，轻松保持左右平衡",
      ja: "Alt キーを押しながらワープデフォーマの制御点をドラッグするだけで、左右対称の変形をリアルタイムに反映します",
      ko: "Alt 키를 누른 채 워프 디포머 제어점을 드래그하면 좌우 대칭 변형이 실시간으로 반영됩니다",
    },
    highlights: {
      en: ["Alt-drag live symmetry", "Balanced deformer edits"],
      zh: ["Alt 拖动实时对称", "左右变形自动对齐"],
      ja: ["Alt ドラッグ対称変形", "左右バランス維持"],
      ko: ["Alt 드래그 실시간 대칭", "좌우 변형 균형 유지"],
    },
  },
  {
    id: "BV1tYnz61Eyo",
    slug: "warp-deformer-bbox-mirror",
    pillar: "modeling",
    docHref: "use/first-party-plugins",
    title: {
      en: "One-click bounding box mirror for warp deformers",
      zh: "弯曲变形器一键镜像对称",
      ja: "ワープデフォーマのバウンディングボックスをワンクリックでミラー",
      ko: "워프 디포머 바운딩 박스 원클릭 미러",
    },
    shortDetail: {
      en: "Mirror warp deformers across the bounding box in one click",
      zh: "在包围盒状态下一键镜像对齐弯曲变形器",
      ja: "バウンディングボックス基準でワンクリック反転・整列",
      ko: "바운딩 박스 기준으로 워프 디포머를 원클릭 반전",
    },
    summary: {
      en: "Align and mirror Warp Deformer shapes across the bounding box in one click to finish symmetric poses faster",
      zh: "在包围盒编辑状态下点击一次即可镜像对齐弯曲变形器，大幅缩短对称形态制作时间",
      ja: "バウンディングボックス操作中にワンクリックでワープデフォーマを反転・整列し、対称ポーズ作成を高速化します",
      ko: "바운딩 박스 조작 중 클릭 한 번으로 워프 디포머를 반전·정렬해 대칭 포즈 작업을 단축합니다",
    },
    highlights: {
      en: ["One-click bbox mirror", "Fast symmetric posing"],
      zh: ["包围盒一键镜像", "快速完成对称造型"],
      ja: ["ワンクリック反転", "対称ポーズを高速化"],
      ko: ["원클릭 바운딩 미러", "빠른 대칭 포즈 작업"],
    },
  },
  {
    id: "BV1A9sL6UErQ",
    slug: "artmesh-mirror-axis",
    pillar: "modeling",
    docHref: "use/first-party-plugins",
    title: {
      en: "ArtMesh mirror axis operations",
      zh: "图形网格镜像轴操作",
      ja: "アートメッシュのミラー軸操作",
      ko: "아트메쉬 미러 축 조작",
    },
    shortDetail: {
      en: "Symmetrical ArtMesh editing with a movable, rotatable axis",
      zh: "可自由移动旋转的独立镜像轴，精准对称编辑图形网格",
      ja: "移動・回転できる独立ミラー軸でアートメッシュを対称編集",
      ko: "이동·회전 가능한 독립 미러 축으로 아트메쉬 대칭 편집",
    },
    summary: {
      en: "Move and rotate an independent mirror axis for ArtMesh editing so even tilted or off-center parts stay symmetrical",
      zh: "为图形网格提供可自由移动和旋转的独立镜像轴，倾斜或偏心部件也能精确对称编辑",
      ja: "移動・回転できる独立したミラー軸でアートメッシュを編集でき、傾いたパーツでも正確に対称作業できます",
      ko: "자유롭게 이동·회전할 수 있는 독립 미러 축으로 기울어진 아트메쉬도 정밀하게 대칭 편집합니다",
    },
    highlights: {
      en: ["Movable & rotatable axis", "Off-center ArtMesh support"],
      zh: ["镜像轴自由移转", "适配倾斜偏心部件"],
      ja: ["軸の移動・回転対応", "傾いたパーツも対称編集"],
      ko: ["축 이동·회전 지원", "기울어진 파츠 대칭 편집"],
    },
  },
  {
    id: "BV1i7y2zpEDJ",
    slug: "warp-deformer-row-column",
    pillar: "modeling",
    docHref: "use/first-party-plugins",
    title: {
      en: "Row and column deformation for warp deformers",
      zh: "弯曲变形器行列变形",
      ja: "ワープデフォーマの行・列変形",
      ko: "워프 디포머 행·열 변형",
    },
    shortDetail: {
      en: "Move whole warp deformer rows or columns via edge handles",
      zh: "通过外侧手柄或网格点选整行整列移动控制点",
      ja: "外周ハンドルやグリッド指定で行・列全体を一括変形",
      ko: "외곽 핸들과 그리드 선택으로 행·열 전체를 일괄 변형",
    },
    summary: {
      en: "Drag entire rows or columns of Warp Deformer control points from edge handles or grid picks for cleaner curves",
      zh: "通过外侧边缘手柄或直接点选网格整行整列移动弯曲变形器控制点，调曲线更利落",
      ja: "外周ハンドルやグリッド指定でワープデフォーマの行・列全体を一括移動し、滑らかな曲線を作れます",
      ko: "외곽 핸들이나 그리드 선택으로 워프 디포머의 행·열 전체를 한 번에 움직여 깔끔한 곡선을 만듭니다",
    },
    highlights: {
      en: ["Whole row & column drag", "Outward edge handles"],
      zh: ["整行整列联动拖动", "外侧边缘手柄操控"],
      ja: ["行・列の一括移動", "外周エッジハンドル"],
      ko: ["행·열 일괄 드래그", "외곽 엣지 핸들 조작"],
    },
  },
  {
    id: "BV1c8WB66Ehi",
    slug: "batch-parameter-transfer",
    pillar: "rigging",
    docHref: "use/first-party-plugins",
    title: {
      en: "Batch parameter transfer",
      zh: "参数批量转移",
      ja: "パラメータの一括移行",
      ko: "파라미터 일괄 이동",
    },
    shortDetail: {
      en: "Migrate ArtMesh or Deformer parameter bindings in bulk, with optional inversion",
      zh: "批量迁移图形网格或变形器的参数绑定，支持反转",
      ja: "アートメッシュやデフォーマのパラメータ割り当てを一括移行・反転",
      ko: "아트메쉬·디포머의 파라미터 바인딩을 일괄 이전·반전",
    },
    summary: {
      en: "Move parameter bindings on an ArtMesh or Deformer to target parameters in bulk, with optional value inversion",
      zh: "将图形网格或变形器的参数绑定批量迁移至目标参数，并支持按需反转数值方向",
      ja: "アートメッシュやデフォーマのパラメータ割り当てを別パラメータへ一括移行でき、値の反転にも対応します",
      ko: "아트메쉬나 디포머의 파라미터 바인딩을 다른 파라미터로 일괄 이동하며 값 반전도 지원합니다",
    },
    highlights: {
      en: ["Bulk binding migration", "Optional value inversion"],
      zh: ["批量迁移参数绑定", "可选反转参数值"],
      ja: ["割り当て一括移行", "値反転オプション"],
      ko: ["바인딩 일괄 이전", "값 반전 옵션 지원"],
    },
  },
  {
    id: "BV1r8WB6zE36",
    slug: "parameter-lock-sync",
    pillar: "rigging",
    docHref: "use/first-party-plugins",
    title: {
      en: "Parameter lock and sync",
      zh: "参数锁定与同步",
      ja: "パラメータのロックと同期",
      ko: "파라미터 잠금 및 동기화",
    },
    shortDetail: {
      en: "Lock and sync checked parameters with normalized range mapping",
      zh: "按归一化区间实时锁定并同步已勾选参数",
      ja: "選択パラメータを正規化レンジでリアルタイム同期・ロック",
      ko: "선택한 파라미터를 정규화 범위로 실시간 잠금·동기화",
    },
    summary: {
      en: "Lock and synchronize checked parameters in real time with normalized range mapping so paired controls stay in step",
      zh: "实时锁定并联动已勾选的参数，自动按归一化区间映射数值，让成对控制器同步变化",
      ja: "選択したパラメータを正規化レンジでリアルタイム同期・ロックし、連動する動きを崩さず調整できます",
      ko: "선택한 파라미터를 정규화된 범위로 실시간 잠금·동기화해 연동 컨트롤을 일관되게 조정합니다",
    },
    highlights: {
      en: ["Real-time parameter sync", "Normalized range mapping"],
      zh: ["实时联动同步", "归一化区间映射"],
      ja: ["リアルタイム同期", "正規化レンジ対応"],
      ko: ["실시간 파라미터 동기화", "정규화 범위 매핑"],
    },
  },
  {
    id: "BV13AnB67Ejw",
    slug: "external-psd-editing",
    pillar: "assets",
    docHref: "use/first-party-plugins",
    title: {
      en: "External PSD editing",
      zh: "外部 PSD 编辑",
      ja: "外部 PSD 編集",
      ko: "외부 PSD 편집",
    },
    shortDetail: {
      en: "Edit PSD layers in Photoshop or external editors and reload directly",
      zh: "联动外部绘画软件编辑 PSD 并自动重载回 Cubism",
      ja: "Photoshop など外部エディタで PSD を編集し直接再読込",
      ko: "Photoshop 등 외부 편집기로 PSD를 수정해 바로 다시 불러오기",
    },
    summary: {
      en: "Send model layers to Photoshop or another external editor for touch-ups and reload the updated PSD back into Cubism",
      zh: "直接联动 Photoshop 等外部绘画软件导出、修图并自动重载 PSD，减少手动替换图层",
      ja: "Photoshop などの外部ペイントソフトへ PSD を書き出して修正し、そのまま Cubism へ再読み込みできます",
      ko: "Photoshop 등 외부 편집기로 PSD를 내보내 수정한 뒤 Cubism으로 바로 다시 불러올 수 있습니다",
    },
    highlights: {
      en: ["External editor round-trip", "Direct PSD reload"],
      zh: ["联动外部修图软件", "保存后直接重载 PSD"],
      ja: ["外部ソフト連携", "PSD の直接再読込"],
      ko: ["외부 편집기 왕복 연동", "PSD 즉시 다시 불러오기"],
    },
  },
  {
    id: "BV1wcnN66EfM",
    slug: "frame-animation-import",
    pillar: "assets",
    docHref: "use/first-party-plugins",
    title: {
      en: "Frame animation import",
      zh: "帧动画导入",
      ja: "フレームアニメーションのインポート",
      ko: "프레임 애니메이션 가져오기",
    },
    shortDetail: {
      en: "Import sprite sheets or image sequences and bind parameter visibility keyframes",
      zh: "导入精灵图或序列帧并自动绑定参数可见性关键帧",
      ja: "スプライトや連番画像を取り込みパラメータ表示キーを自動バインド",
      ko: "스프라이트·연속 이미지를 불러와 파라미터 가시성 키프레임 자동 바인딩",
    },
    summary: {
      en: "Import sprite sheets or image sequences directly into Cubism and auto-bind frame visibility keyframes to a parameter",
      zh: "从精灵图或序列帧图片一键导入帧动画，自动生成参数并绑定逐帧可见性关键帧",
      ja: "スプライトシートや連番画像を取り込み、フレーム表示キーをパラメータへ自動バインドします",
      ko: "스프라이트 시트나 연속 이미지를 불러와 프레임 표시 키프레임을 파라미터에 자동 바인딩합니다",
    },
    highlights: {
      en: ["Sprite sheets & image lists", "Auto visibility keyframes"],
      zh: ["支持精灵图与序列帧", "自动绑定关键帧显隐"],
      ja: ["スプライト・連番対応", "表示キーを自動生成"],
      ko: ["스프라이트·이미지 시퀀스", "가시성 키프레임 자동 바인딩"],
    },
  },
  {
    id: "BV1AFnN63EX3",
    slug: "3d-model-import",
    pillar: "assets",
    docHref: "use/first-party-plugins",
    title: {
      en: "3D model import",
      zh: "3D 模型导入",
      ja: "3D モデルのインポート",
      ko: "3D 모델 가져오기",
    },
    shortDetail: {
      en: "Import 3D meshes & textures from GLB, glTF, OBJ, or ZIP into Cubism",
      zh: "将 GLB / glTF / OBJ / ZIP 的 3D 网格与贴图直接导入 Cubism",
      ja: "GLB・glTF・OBJ・ZIP の 3D メッシュとテクスチャを直接取り込み",
      ko: "GLB·glTF·OBJ·ZIP의 3D 메쉬와 텍스처를 Cubism으로 직접 가져오기",
    },
    summary: {
      en: "Bring 3D meshes, textures, and geometry from GLB, glTF, OBJ, or ZIP packages directly into your Cubism scene",
      zh: "直接将 GLB、glTF、OBJ 或 ZIP 中的 3D 网格与贴图导入 Cubism，扩展混合创作流程",
      ja: "GLB・glTF・OBJ・ZIP 形式の 3D メッシュとテクスチャを Cubism のシーンへ直接取り込めます",
      ko: "GLB, glTF, OBJ, ZIP 패키지의 3D 메쉬와 텍스처를 Cubism 씬으로 직접 가져옵니다",
    },
    highlights: {
      en: ["GLB / glTF / OBJ / ZIP", "Meshes & textures ready"],
      zh: ["支持 GLB / glTF / OBJ / ZIP", "网格与贴图直接可用"],
      ja: ["GLB / glTF / OBJ / ZIP 対応", "メッシュとテクスチャ同時読込"],
      ko: ["GLB / glTF / OBJ / ZIP 지원", "메쉬·텍스처 즉시 가져오기"],
    },
  },
  {
    id: "BV1pFyWziEZu",
    slug: "texture-atlas-image-lock",
    pillar: "assets",
    docHref: "use/first-party-plugins",
    title: {
      en: "Texture atlas model image lock",
      zh: "纹理集模型图像锁定",
      ja: "テクスチャアトラスのモデル画像ロック",
      ko: "텍스처 아틀라스 모델 이미지 잠금",
    },
    shortDetail: {
      en: "Lock placed model images inside the texture atlas editor",
      zh: "在纹理集编辑器中锁定已排布图像，防止误触移位",
      ja: "テクスチャアトラス上で配置済み画像をロックし誤移動を防止",
      ko: "텍스처 아틀라스에서 배치된 모델 이미지를 잠가 오이동 방지",
    },
    summary: {
      en: "Lock placed model images inside the texture atlas editor to prevent accidental moves while organizing remaining parts",
      zh: "在纹理集编辑器中锁定已排布的模型图像，整理其余部件时避免误触移位",
      ja: "テクスチャアトラス上で配置済みのモデル画像をロックし、他パーツ整理中の誤操作を防ぎます",
      ko: "텍스처 아틀라스에서 배치된 모델 이미지를 잠가 다른 파츠를 정리할 때 실수로 움직이는 일을 방지합니다",
    },
    highlights: {
      en: ["Protect finalized layouts", "Safer atlas packing"],
      zh: ["锁定已定稿排布", "防止排图误操作"],
      ja: ["配置済み画像を保護", "誤移動を防止"],
      ko: ["확정된 배치 보호", "안전한 아틀라스 정리"],
    },
  },
  {
    id: "BV1U2ni6uE3j",
    slug: "shortcuts-command-palette",
    pillar: "workflow",
    docHref: "use/first-party-plugins",
    title: {
      en: "Shortcuts and command palette",
      zh: "快捷键和命令面板",
      ja: "ショートカットとコマンドパレット",
      ko: "단축키와 명령 팔레트",
    },
    shortDetail: {
      en: "Global Ctrl+K command palette with unified keybinding management",
      zh: "Ctrl+K 全局命令面板，统一管理编辑器与插件快捷键",
      ja: "Ctrl+K グローバルコマンドパレットとショートカット統合管理",
      ko: "Ctrl+K 전역 명령 팔레트와 통합 단축키 관리",
    },
    summary: {
      en: "Press Ctrl+K to search and trigger Cubism or Turboism commands immediately, paired with unified keybinding management",
      zh: "按下 Ctrl+K 唤出全局命令面板即时搜索执行命令，并统一管理 Cubism 与插件快捷键",
      ja: "Ctrl+K でグローバルコマンドパレットを開き、Cubism と Turboism の操作を即座に検索・実行できます",
      ko: "Ctrl+K 명령 팔레트로 Cubism과 Turboism 기능을 즉시 검색·실행하고 단축키를 통합 관리합니다",
    },
    highlights: {
      en: ["Global Ctrl+K palette", "Custom keybindings"],
      zh: ["Ctrl+K 全局搜索执行", "统一自定义快捷键"],
      ja: ["Ctrl+K 即時検索", "ショートカット管理"],
      ko: ["Ctrl+K 전역 명령 검색", "맞춤 단축키 관리"],
    },
  },
  {
    id: "BV11Xni6NEHn",
    slug: "custom-ui-themes",
    pillar: "workflow",
    docHref: "use/first-party-plugins",
    title: {
      en: "Custom UI themes",
      zh: "自定义 UI 主题",
      ja: "カスタム UI テーマ",
      ko: "사용자 UI 테마",
    },
    shortDetail: {
      en: "Switch built-in or custom UI themes via the theme manager",
      zh: "通过主题管理器切换内置或自定义编辑器 UI 主题",
      ja: "テーママネージャーで内蔵・カスタム UI テーマを切り替え",
      ko: "테마 관리자에서 내장 또는 사용자 지정 UI 테마 전환",
    },
    summary: {
      en: "Switch built-in or community UI themes through the theme manager to tailor Cubism Editor for long rigging sessions",
      zh: "通过主题管理器自由切换内置或自定义 UI 主题，让长时间绑骨工作界面更舒适",
      ja: "テーママネージャーから内蔵テーマやカスタム UI テーマを切り替え、長時間作業しやすい画面に整えられます",
      ko: "테마 관리자에서 내장 또는 사용자 UI 테마를 전환해 장시간 리깅 작업에 맞는 화면을 구성합니다",
    },
    highlights: {
      en: ["Built-in & custom themes", "Dedicated theme manager"],
      zh: ["内置与自定义主题", "可视化主题管理"],
      ja: ["内蔵・カスタム対応", "専用テーマ管理"],
      ko: ["내장·사용자 테마 지원", "전용 테마 관리자"],
    },
  },
  {
    id: "BV1A4WB6kE3Z",
    slug: "native-tab-enhancements",
    pillar: "workflow",
    docHref: "use/first-party-plugins",
    title: {
      en: "Native Tab enhancements",
      zh: "原生 Tab 增强",
      ja: "ネイティブ Tab 強化",
      ko: "네이티브 Tab 강화",
    },
    shortDetail: {
      en: "Add keyword filter boxes to Parameter, Deformer, Scene, and Log tabs",
      zh: "为参数、变形器、场景与日志原生面板标签页增加关键词过滤框",
      ja: "パラメータ・デフォーマ・シーン・ログの各ネイティブタブに検索枠を追加",
      ko: "파라미터·디포머·씬·로그 네이티브 탭에 키워드 필터 검색창 추가",
    },
    summary: {
      en: "Add keyword filtering and smoother tab ergonomics to native Parameter, Deformer, Scene, and Log palettes",
      zh: "为参数、变形器、场景与日志等原生面板增强关键词过滤与标签页交互，查找节点更快",
      ja: "パラメータ・デフォーマ・シーン・ログの各ネイティブタブにキーワード検索などを追加し、目的の項目へ素早く到達できます",
      ko: "파라미터·디포머·씬·로그 네이티브 탭에 키워드 필터와 편의 기능을 더해 항목을 빠르게 찾습니다",
    },
    highlights: {
      en: ["Instant palette filtering", "Native panel integration"],
      zh: ["面板关键词秒搜", "深度融入原生标签页"],
      ja: ["パレット即時絞り込み", "ネイティブ UI 統合"],
      ko: ["팔레트 즉시 필터링", "네이티브 패널 자연 통합"],
    },
  },
  {
    id: "BV1CFyWziED4",
    slug: "recent-file-thumbnails",
    pillar: "workflow",
    docHref: "use/first-party-plugins",
    title: {
      en: "Recent file preview thumbnails",
      zh: "最近预览缩略图",
      ja: "最近使ったファイルのプレビューサムネイル",
      ko: "최근 파일 미리보기 썸네일",
    },
    shortDetail: {
      en: "Hover recent projects to preview model thumbnails before opening",
      zh: "悬停最近文件列表即可查看模型预览缩略图",
      ja: "最近使ったファイルにホバーでモデルサムネイルを表示",
      ko: "최근 파일 목록에 마우스를 올려 모델 썸네일 미리보기",
    },
    summary: {
      en: "Hover over recent projects to see visual preview thumbnails so you can open the exact model file without guessing names",
      zh: "悬停最近打开的项目列表即可查看可视化缩略图，不必仅靠文件名辨认版本",
      ja: "最近使ったファイルにカーソルを合わせるだけでサムネイルが表示され、目的のモデルを迷わず開けます",
      ko: "최근 파일 목록에 마우스를 올리면 미리보기 썸네일이 표시되어 원하는 모델을 바로 열 수 있습니다",
    },
    highlights: {
      en: ["Hover project previews", "Visual file recognition"],
      zh: ["悬停即见模型缩略图", "快速区分多个工程版本"],
      ja: ["ホバーでサムネイル表示", "バージョン違いを即判別"],
      ko: ["호버 미리보기 지원", "프로젝트 버전 빠른 식별"],
    },
  },
  {
    id: "BV1tk1szSE6e",
    slug: "performance-optimizations",
    pillar: "workflow",
    docHref: "use/overview",
    title: {
      en: "Performance optimizations",
      zh: "性能优化",
      ja: "パフォーマンス最適化",
      ko: "성능 최적화",
    },
    shortDetail: {
      en: "Smoother complex scenes with live CPU, FPS, and JVM memory stats",
      zh: "降低复杂工程卡顿，内置实时 CPU / FPS / 内存监控",
      ja: "重いシーンの負荷を軽減し CPU・FPS・JVM メモリを監視",
      ko: "복잡한 씬 지연을 줄이고 CPU·FPS·JVM 메모리 실시간 모니터링",
    },
    summary: {
      en: "Reduce editor overhead on complex models and monitor live CPU, FPS, and JVM memory metrics inside Cubism",
      zh: "降低复杂工程下的编辑器开销与卡顿，并支持在 Cubism 内实时查看 CPU、FPS 与内存状态",
      ja: "複雑なモデル編集時の負荷と引っかかりを抑え、CPU・FPS・JVM メモリをリアルタイムに監視できます",
      ko: "복잡한 모델 작업 시 에디터 지연을 줄이고 CPU·FPS·JVM 메모리 상태를 실시간으로 확인합니다",
    },
    highlights: {
      en: ["Smoother complex scenes", "Live CPU / FPS / memory"],
      zh: ["复杂工程更流畅", "实时 CPU / FPS / 内存监控"],
      ja: ["重いシーンを軽快に", "CPU・FPS・メモリ可視化"],
      ko: ["복잡한 씬 반응성 개선", "실시간 CPU·FPS·메모리 확인"],
    },
  },
];

export function getFeatureVideos(lang: Language): FeatureVideo[] {
  return featureEntries.map((entry) => ({
    id: entry.id,
    slug: entry.slug,
    anchorId: featureAnchorId(entry.slug),
    pillar: entry.pillar,
    title: entry.title[lang],
    summary: entry.summary[lang],
    highlights: [...entry.highlights[lang]],
    docHref: entry.docHref,
  }));
}

export function getHomeFeatureItems(lang: Language): HomeFeatureItem[] {
  return featureEntries.map((entry) => ({
    id: entry.id,
    slug: entry.slug,
    title: entry.title[lang],
    detail: entry.shortDetail[lang],
    href: featureAnchorHref(entry.slug),
  }));
}

export const featuresCopy: Record<Language, FeaturesCopy> = {
  en: {
    title: "Built for every stage of Live2D rigging",
    lead: "Explore 16 first-party capabilities organized by workflow pillar — scan summaries and jump to documentation right away, or open any clip for a quick demo.",
    pillarNavLabel: "Workflow pillars",
    pillars: [
      {
        id: "modeling",
        title: "Modeling & Deformation",
        description:
          "Faster mesh selection, real-time symmetry, rotatable mirror axes, and row/column warp editing.",
      },
      {
        id: "rigging",
        title: "Parameters & Rigging",
        description:
          "Batch-migrate bindings and lock or synchronize paired parameters without repetitive manual tweaks.",
      },
      {
        id: "assets",
        title: "Import & Assets",
        description:
          "Round-trip PSD edits, import frame sequences or 3D meshes, and safeguard texture atlas layouts.",
      },
      {
        id: "workflow",
        title: "Workflow, UI & Performance",
        description:
          "Command palette, custom themes, searchable native tabs, project previews, and runtime optimizations.",
      },
    ],
    play: "Play demo",
    readDocs: "Read docs",
    channel: "More on Bilibili",
    download: "Get Turboism",
    close: "Close",
    loading: "Loading video player…",
    failedTitle: "Video player did not load",
    failedBody:
      "The Bilibili embed may be slow or blocked on your network. Read the feature overview below, retry, watch on Bilibili, or open the documentation.",
    retry: "Retry",
    openBilibili: "Watch on Bilibili",
  },
  zh: {
    title: "覆盖 Live2D 创作全流程的核心能力",
    lead: "按建模变形、参数绑定、资源导入与日常效率四大工作流支柱整理 16 项内置能力——无需逐个播放视频即可速览要点并直达文档。",
    pillarNavLabel: "工作流支柱导航",
    pillars: [
      {
        id: "modeling",
        title: "建模与变形",
        description: "选区笔刷、弯曲变形器实时与一键镜像、图形网格独立镜像轴以及整行整列变形。",
      },
      {
        id: "rigging",
        title: "参数与绑定",
        description: "批量迁移参数绑定并实时锁定同步成对参数，减少繁琐重复的调参工作。",
      },
      {
        id: "assets",
        title: "资源导入与资产",
        description: "外部 PSD 往返修图、帧动画与 3D 模型直接导入，以及纹理集排布锁定保护。",
      },
      {
        id: "workflow",
        title: "效率与界面",
        description: "全局命令面板、自定义主题、原生标签页增强、工程预览缩略图与整体性能优化。",
      },
    ],
    play: "播放演示",
    readDocs: "查看文档",
    channel: "更多视频见哔哩哔哩",
    download: "下载 Turboism",
    close: "关闭",
    loading: "正在加载视频播放器…",
    failedTitle: "视频播放器未能加载",
    failedBody:
      "哔哩哔哩嵌入式播放器可能加载较慢或被当前网络拦截。你可以先阅读下方功能摘要，重试加载、前往哔哩哔哩观看，或直接查阅文档。",
    retry: "重试",
    openBilibili: "在哔哩哔哩观看",
  },
  ja: {
    title: "Live2D 制作の全工程を支える機能",
    lead: "モデリング、リギング、素材インポート、作業効率の 4 つの柱で 16 の機能を整理しました。動画を再生しなくても要約とドキュメントから全体像を把握できます。",
    pillarNavLabel: "ワークフローの柱",
    pillars: [
      {
        id: "modeling",
        title: "モデリングと変形",
        description:
          "選択ブラシ、ワープデフォーマの対称編集、自在なミラー軸、行・列単位の変形ツール。",
      },
      {
        id: "rigging",
        title: "パラメータとリギング",
        description:
          "パラメータ割り当ての一括移行やリアルタイム同期で、反復的なリギング作業を効率化します。",
      },
      {
        id: "assets",
        title: "素材インポートとアセット",
        description:
          "外部 PSD 連携、連番アニメーションや 3D モデルの取り込み、テクスチャアトラス保護。",
      },
      {
        id: "workflow",
        title: "ワークフロー・UI・パフォーマンス",
        description:
          "コマンドパレット、カスタムテーマ、ネイティブタブ強化、サムネイルプレビューと最適化。",
      },
    ],
    play: "デモを再生",
    readDocs: "ドキュメントを見る",
    channel: "Bilibili でもっと見る",
    download: "Turboism を入手",
    close: "閉じる",
    loading: "動画プレーヤーを読み込んでいます…",
    failedTitle: "動画プレーヤーを読み込めませんでした",
    failedBody:
      "Bilibili の埋め込みプレーヤーが低速、またはネットワークでブロックされている可能性があります。下の機能概要を確認するか、再試行・Bilibili 視聴・ドキュメント閲覧をご利用ください。",
    retry: "再試行",
    openBilibili: "Bilibili で視聴",
  },
  ko: {
    title: "Live2D 리깅 전 과정을 위한 핵심 기능",
    lead: "모델링, 리깅, 에셋 가져오기, 작업 효율의 4가지 워크플로 축으로 16개 기능을 정리했습니다. 영상을 재생하지 않아도 요약과 문서 링크로 빠르게 살펴볼 수 있습니다.",
    pillarNavLabel: "워크플로 영역 탐색",
    pillars: [
      {
        id: "modeling",
        title: "모델링 및 변형",
        description:
          "선택 브러시, 워프 디포머 실시간·원클릭 대칭, 자유로운 미러 축, 행·열 단위 변형 기능.",
      },
      {
        id: "rigging",
        title: "파라미터 및 리깅",
        description:
          "파라미터 바인딩 일괄 이전과 실시간 잠금·동기화로 반복적인 리깅 조정을 줄여줍니다.",
      },
      {
        id: "assets",
        title: "가져오기 및 에셋",
        description:
          "외부 PSD 편집 왕복 연동, 프레임 애니메이션·3D 모델 가져오기, 텍스처 아틀라스 잠금.",
      },
      {
        id: "workflow",
        title: "워크플로·UI·성능",
        description:
          "명령 팔레트, 사용자 테마, 네이티브 탭 강화, 최근 파일 썸네일 미리보기와 성능 최적화.",
      },
    ],
    play: "데모 재생",
    readDocs: "문서 보기",
    channel: "Bilibili에서 더 보기",
    download: "Turboism 다운로드",
    close: "닫기",
    loading: "동영상 플레이어를 불러오는 중…",
    failedTitle: "동영상 플레이어를 불러오지 못했습니다",
    failedBody:
      "Bilibili 임베드 플레이어가 느리거나 네트워크에서 차단되었을 수 있습니다. 아래 기능 요약을 확인하거나 다시 시도, Bilibili 시청, 문서 보기를 이용하세요.",
    retry: "다시 시도",
    openBilibili: "Bilibili에서 보기",
  },
};
