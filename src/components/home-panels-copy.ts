import type { BrandLocale } from "@/brand/shell";

export type PanelsTabKey = "acp" | "perf" | "features" | "sdk";

export type PanelsCopy = {
  region: string;
  tabsLabel: string;
  rotate: { pause: string; resume: string };
  tabs: { acp: string; perf: string; features: string; sdk: string };
  caption: { acp: string; perf: string; features: string; sdk: string };
  perf: {
    title: string;
    scope: string;
    demo: string;
    columns: { metric: string; before: string; after: string; change: string };
    rows: { label: string; note?: string; before: string; after: string; delta: string }[];
  };
  features: {
    title: string;
    subtitle: string;
    more: string;
    items: { title: string; detail: string }[];
  };
  sdk: DocCopy;
};

type DocCopy = {
  title: string;
  subtitle: string;
  more: string;
  rows: { title: string; detail: string }[];
  code: { label: string; langs: DocSample[] };
};

type DocSample = {
  key: "java" | "python";
  label: string;
  caption: string;
  docHref: string;
  lines: string[];
};

export const panelsCopy: Record<BrandLocale, PanelsCopy> = {
  en: {
    region: "Turboism interface previews",
    tabsLabel: "Preview pages",
    rotate: { pause: "Pause tab rotation", resume: "Resume tab rotation" },
    tabs: { acp: "MCP & ACP", perf: "Performance", features: "Features", sdk: "SDK" },
    caption: {
      acp: "Turboism MCP & ACP · interface preview",
      perf: "Turboism · performance preview",
      features: "Turboism · feature preview",
      sdk: "Turboism · SDK preview",
    },
    sdk: {
      title: "Plugin SDK",
      subtitle: "Java plugin SDK on Stable 0.70.16; Python SDK on Beta 0.70.17+",
      more: "Read the docs",
      rows: [
        {
          title: "Java and Python",
          detail: "Java SDK in Stable 0.70.16; Python SDK in Beta 0.70.17+",
        },
        { title: "Plugin template", detail: "Scaffold a project and package it in one command" },
        { title: "UI injection", detail: "Custom panels embed straight into the workspace" },
        { title: "Dynamic loading", detail: "Install, unload and reload plugins at runtime" },
      ],
      code: {
        label: "Code sample language",
        langs: [
          {
            key: "java",
            label: "Java",
            caption: "HelloPlugin.java",
            docHref: "build-a-plugin/overview",
            lines: [
              "// META-INF/turboism/plugin.json declares entrypoints",
              "public final class HelloPlugin implements TurboismPlugin {",
              "  private PluginContext ctx;",
              "  @Override public void init(PluginContext ctx) { this.ctx = ctx; }",
              '  @Override public void enable() { ctx.logger().info("Hello"); }',
              "  @Override public void disable() {}",
              "  @Override public void shutdown() { ctx = null; }",
              "}",
            ],
          },
          {
            key: "python",
            label: "Python (Beta)",
            caption: "main.py",
            docHref: "beta/build-a-plugin/overview",
            lines: [
              '# plugin.json: "language": "py", "entry": "main.py:HelloPlugin"',
              "class HelloPlugin:",
              "    def init(self, ctx): self.ctx = ctx",
              '    def enable(self): self.ctx.logger().info("Hello")',
              "    def disable(self): pass",
              "    def shutdown(self): self.ctx = None",
            ],
          },
        ],
      },
    },
    perf: {
      title: "Performance",
      scope:
        "814 MB real project · Cubism 5.3.04 · Windows · median of 3 runs for open and memory, 1 run each for save, texture atlas and export",
      demo: "Measured on a real project",
      columns: { metric: "Metric", before: "Before", after: "After", change: "Gain" },
      rows: [
        { label: "Project open", before: "14.2s", after: "6.8s", delta: "-52%" },
        { label: "Project save", before: "37.5s", after: "5.3s", delta: "-86%" },
        {
          label: "Texture atlas window",
          note: "includes auto relocation",
          before: "159s",
          after: "17.5s",
          delta: "-89%",
        },
        {
          label: "Export runtime",
          note: "moc3 plus textures",
          before: "173s",
          after: "2.6s",
          delta: "-98%",
        },
        {
          label: "Peak memory",
          note: "peak RSS while loading",
          before: "8.7GB",
          after: "4.1GB",
          delta: "-53%",
        },
      ],
    },
    features: {
      title: "Features",
      subtitle: "Every plugin feature shipping today",
      more: "Explore features",
      items: [
        {
          title: "Shortcuts and command palette",
          detail: "A searchable palette for frequent editor actions",
        },
        {
          title: "External PSD editing",
          detail: "Edit the PSD in Photoshop and textures update on return",
        },
        { title: "Selection brush", detail: "Brush over the canvas to select art meshes directly" },
        {
          title: "Real-time warp deformer mirroring",
          detail: "Mirror warp deformer edits to the other side live",
        },
        {
          title: "Bounding box one-click mirror",
          detail: "One click mirrors a warp deformer by its bounding box",
        },
        {
          title: "Frame animation import",
          detail:
            "Import sprite sheets or image sequences and bind frame visibility keys to a parameter",
        },
        {
          title: "3D model import",
          detail: "Import GLB, glTF, OBJ, or ZIP 3D meshes and textures directly into Cubism",
        },
        { title: "Custom UI themes", detail: "Restyle the editor with custom UI themes" },
        {
          title: "Native tab enhancements",
          detail: "Add keyword filtering to native Parameter, Deformer, Scene, and Log panels",
        },
        {
          title: "Batch parameter transfer",
          detail: "Copy values and keys between parameters in bulk",
        },
        { title: "Parameter lock and sync", detail: "Lock parameters and keep both sides in sync" },
        {
          title: "ArtMesh mirror axis operations",
          detail: "Mirror art meshes across axes in batch",
        },
        { title: "Recent file thumbnails", detail: "Recent files show model preview thumbnails" },
        { title: "Texture atlas image lock", detail: "Lock chosen images while packing the atlas" },
        {
          title: "Warp deformer row and column deform",
          detail: "Deform warp deformer rows and columns as a whole",
        },
        {
          title: "Performance optimizations",
          detail: "Faster open, save, export and real-time editing",
        },
      ],
    },
  },
  zh: {
    region: "Turboism 界面预览",
    tabsLabel: "预览页面",
    rotate: { pause: "暂停自动轮换", resume: "继续自动轮换" },
    tabs: { acp: "MCP&ACP", perf: "性能优化", features: "功能", sdk: "SDK" },
    caption: {
      acp: "Turboism MCP & ACP · 界面预览",
      perf: "Turboism · 性能优化预览",
      features: "Turboism · 功能预览",
      sdk: "Turboism · SDK 预览",
    },
    sdk: {
      title: "插件 SDK",
      subtitle: "Stable 0.70.16 提供 Java 插件 SDK，Beta 0.70.17+ 新增 Python SDK",
      more: "阅读文档",
      rows: [
        {
          title: "Java 与 Python",
          detail: "Stable 0.70.16 支持 Java SDK，Beta 0.70.17+ 支持 Python SDK",
        },
        { title: "插件模板", detail: "从模板创建工程，一条命令完成打包" },
        { title: "UI 注入", detail: "自定义面板直接嵌入编辑器工作区" },
        { title: "动态加载", detail: "运行时安装、卸载与重载插件" },
      ],
      code: {
        label: "代码示例语言",
        langs: [
          {
            key: "java",
            label: "Java",
            caption: "HelloPlugin.java",
            docHref: "build-a-plugin/overview",
            lines: [
              "// META-INF/turboism/plugin.json declares entrypoints",
              "public final class HelloPlugin implements TurboismPlugin {",
              "  private PluginContext ctx;",
              "  @Override public void init(PluginContext ctx) { this.ctx = ctx; }",
              '  @Override public void enable() { ctx.logger().info("Hello"); }',
              "  @Override public void disable() {}",
              "  @Override public void shutdown() { ctx = null; }",
              "}",
            ],
          },
          {
            key: "python",
            label: "Python (Beta)",
            caption: "main.py",
            docHref: "beta/build-a-plugin/overview",
            lines: [
              '# plugin.json: "language": "py", "entry": "main.py:HelloPlugin"',
              "class HelloPlugin:",
              "    def init(self, ctx): self.ctx = ctx",
              '    def enable(self): self.ctx.logger().info("Hello")',
              "    def disable(self): pass",
              "    def shutdown(self): self.ctx = None",
            ],
          },
        ],
      },
    },
    perf: {
      title: "性能优化",
      scope:
        "814MB 真实工程 · Cubism 5.3.04 · Windows · 打开/内存各 3 次取中位数，保存、纹理集与导出各 1 次",
      demo: "真实工程实测",
      columns: { metric: "指标", before: "优化前", after: "优化后", change: "提升" },
      rows: [
        { label: "工程打开耗时", before: "14.2s", after: "6.8s", delta: "-52%" },
        { label: "工程保存耗时", before: "37.5s", after: "5.3s", delta: "-86%" },
        { label: "纹理集窗口", note: "含自动重排", before: "159s", after: "17.5s", delta: "-89%" },
        { label: "导出运行档", note: "moc3 与贴图", before: "173s", after: "2.6s", delta: "-98%" },
        { label: "内存峰值", note: "加载期间峰值", before: "8.7GB", after: "4.1GB", delta: "-53%" },
      ],
    },
    features: {
      title: "功能",
      subtitle: "当前插件已提供的功能",
      more: "查看全部功能",
      items: [
        { title: "快捷键和命令面板", detail: "为高频操作提供可搜索的命令面板" },
        { title: "外部 PSD 编辑", detail: "在 Photoshop 里改图，回来后贴图自动更新" },
        { title: "选区笔刷", detail: "用笔刷直接在画布上选择图形网格" },
        { title: "弯曲变形器镜像对称编辑", detail: "编辑时另一侧实时镜像同步" },
        { title: "弯曲变形器一键镜像对称", detail: "按包围框一键镜像弯曲变形器" },
        { title: "帧动画导入", detail: "从精灵图或序列帧导入，将逐帧可见性关键帧绑定到参数" },
        { title: "3D 模型导入", detail: "直接导入 GLB、glTF、OBJ 或 ZIP 中的 3D 网格与贴图" },
        { title: "自定义 UI 主题", detail: "为编辑器换上自定义主题" },
        { title: "原生 Tab 增强", detail: "为参数、变形器、场景与日志等原生面板提供关键词过滤" },
        { title: "参数批量转移", detail: "在参数之间批量复制数值与关键帧" },
        { title: "参数锁定与同步", detail: "锁定参数并保持两侧同步" },
        { title: "图形网格镜像轴操作", detail: "按轴批量镜像图形网格" },
        { title: "最近预览缩略图", detail: "最近文件列表显示模型缩略图" },
        { title: "纹理集图像锁定", detail: "打包图集时锁定指定的模型图像" },
        { title: "弯曲变形器行列变形", detail: "按行、列整体调整弯曲变形器" },
        { title: "性能优化", detail: "打开、保存、导出与实时编辑全面提速" },
      ],
    },
  },
  ja: {
    region: "Turboism インターフェースプレビュー",
    tabsLabel: "プレビューページ",
    rotate: { pause: "タブの自動切り替えを停止", resume: "タブの自動切り替えを再開" },
    tabs: { acp: "MCP&ACP", perf: "パフォーマンス", features: "機能", sdk: "SDK" },
    caption: {
      acp: "Turboism MCP & ACP · インターフェースプレビュー",
      perf: "Turboism · パフォーマンスプレビュー",
      features: "Turboism · 機能プレビュー",
      sdk: "Turboism · SDK プレビュー",
    },
    sdk: {
      title: "プラグイン SDK",
      subtitle: "Stable 0.70.16 は Java SDK、Beta 0.70.17+ で Python SDK に対応",
      more: "ドキュメントを読む",
      rows: [
        {
          title: "Java と Python",
          detail: "Stable 0.70.16 で Java SDK、Beta 0.70.17+ で Python SDK を提供",
        },
        {
          title: "プラグインテンプレート",
          detail: "テンプレートから作成し、1コマンドでパッケージ化",
        },
        { title: "UI 注入", detail: "カスタムパネルをワークスペースに埋め込み" },
        { title: "動的ロード", detail: "実行時にインストール・アンロード・リロード" },
      ],
      code: {
        label: "コードサンプルの言語",
        langs: [
          {
            key: "java",
            label: "Java",
            caption: "HelloPlugin.java",
            docHref: "build-a-plugin/overview",
            lines: [
              "// META-INF/turboism/plugin.json declares entrypoints",
              "public final class HelloPlugin implements TurboismPlugin {",
              "  private PluginContext ctx;",
              "  @Override public void init(PluginContext ctx) { this.ctx = ctx; }",
              '  @Override public void enable() { ctx.logger().info("Hello"); }',
              "  @Override public void disable() {}",
              "  @Override public void shutdown() { ctx = null; }",
              "}",
            ],
          },
          {
            key: "python",
            label: "Python (Beta)",
            caption: "main.py",
            docHref: "beta/build-a-plugin/overview",
            lines: [
              '# plugin.json: "language": "py", "entry": "main.py:HelloPlugin"',
              "class HelloPlugin:",
              "    def init(self, ctx): self.ctx = ctx",
              '    def enable(self): self.ctx.logger().info("Hello")',
              "    def disable(self): pass",
              "    def shutdown(self): self.ctx = None",
            ],
          },
        ],
      },
    },
    perf: {
      title: "パフォーマンス最適化",
      scope:
        "814MB の実プロジェクト・Cubism 5.3.04・Windows・開く/メモリは各3回の中央値、保存・テクスチャアトラス・書き出しは各1回",
      demo: "実プロジェクトで計測",
      columns: { metric: "項目", before: "最適化前", after: "最適化後", change: "改善" },
      rows: [
        { label: "プロジェクトを開く", before: "14.2s", after: "6.8s", delta: "-52%" },
        { label: "プロジェクトの保存", before: "37.5s", after: "5.3s", delta: "-86%" },
        {
          label: "テクスチャアトラス",
          note: "自動再配置を含む",
          before: "159s",
          after: "17.5s",
          delta: "-89%",
        },
        {
          label: "ランタイムの書き出し",
          note: "moc3 とテクスチャ",
          before: "173s",
          after: "2.6s",
          delta: "-98%",
        },
        {
          label: "ピークメモリ",
          note: "読み込み中のピーク",
          before: "8.7GB",
          after: "4.1GB",
          delta: "-53%",
        },
      ],
    },
    features: {
      title: "機能",
      subtitle: "現在のプラグインが提供する機能",
      more: "機能を見る",
      items: [
        {
          title: "ショートカットとコマンドパレット",
          detail: "頻繁な操作を検索できるコマンドパレット",
        },
        { title: "外部 PSD 編集", detail: "Photoshop で編集するとテクスチャが自動更新" },
        { title: "選択ブラシ", detail: "ブラシでキャンバス上のアートメッシュを直接選択" },
        {
          title: "ワープデフォーマのリアルタイムミラー",
          detail: "編集内容を反対側へリアルタイムに鏡像",
        },
        {
          title: "バウンディングボックスのワンクリックミラー",
          detail: "包囲枠ごとワープデフォーマを一括ミラー",
        },
        {
          title: "フレームアニメーションのインポート",
          detail: "スプライトシートや連番画像を取り込み、表示キーをパラメータへ自動バインド",
        },
        {
          title: "3D モデルのインポート",
          detail: "GLB・glTF・OBJ・ZIP の 3D メッシュとテクスチャを直接取り込み",
        },
        { title: "カスタム UI テーマ", detail: "エディターに独自のテーマを適用" },
        {
          title: "ネイティブ Tab 強化",
          detail: "パラメータ・デフォーマ・シーン・ログの各ネイティブパネルにキーワード検索を追加",
        },
        { title: "パラメータの一括移行", detail: "値とキーをパラメータ間で一括コピー" },
        { title: "パラメータのロックと同期", detail: "パラメータをロックして両側を同期" },
        { title: "アートメッシュのミラー軸操作", detail: "軸に沿ってアートメッシュを一括ミラー" },
        {
          title: "最近使ったファイルのサムネイル",
          detail: "最近のファイルにモデルのサムネイルを表示",
        },
        { title: "テクスチャアトラスの画像ロック", detail: "アトラス化時に指定画像をロック" },
        { title: "ワープデフォーマの行・列変形", detail: "行や列ごとにワープデフォーマを変形" },
        { title: "パフォーマンス最適化", detail: "開く・保存・書き出し・リアルタイム編集を高速化" },
      ],
    },
  },
  ko: {
    region: "Turboism 인터페이스 미리보기",
    tabsLabel: "미리보기 페이지",
    rotate: { pause: "탭 자동 전환 일시정지", resume: "탭 자동 전환 다시 시작" },
    tabs: { acp: "MCP&ACP", perf: "성능 최적화", features: "기능", sdk: "SDK" },
    caption: {
      acp: "Turboism MCP & ACP · 인터페이스 미리보기",
      perf: "Turboism · 성능 미리보기",
      features: "Turboism · 기능 미리보기",
      sdk: "Turboism · SDK 미리보기",
    },
    sdk: {
      title: "플러그인 SDK",
      subtitle: "Stable 0.70.16은 Java SDK, Beta 0.70.17+는 Python SDK 지원",
      more: "문서 읽기",
      rows: [
        {
          title: "Java와 Python",
          detail: "Stable 0.70.16은 Java SDK, Beta 0.70.17+는 Python SDK 지원",
        },
        { title: "플러그인 템플릿", detail: "템플릿으로 시작하고 한 번의 명령으로 패키징" },
        { title: "UI 주입", detail: "사용자 패널을 작업 영역에 그대로 삽입" },
        { title: "동적 로드", detail: "런타임에 설치·언로드·리로드" },
      ],
      code: {
        label: "코드 샘플 언어",
        langs: [
          {
            key: "java",
            label: "Java",
            caption: "HelloPlugin.java",
            docHref: "build-a-plugin/overview",
            lines: [
              "// META-INF/turboism/plugin.json declares entrypoints",
              "public final class HelloPlugin implements TurboismPlugin {",
              "  private PluginContext ctx;",
              "  @Override public void init(PluginContext ctx) { this.ctx = ctx; }",
              '  @Override public void enable() { ctx.logger().info("Hello"); }',
              "  @Override public void disable() {}",
              "  @Override public void shutdown() { ctx = null; }",
              "}",
            ],
          },
          {
            key: "python",
            label: "Python (Beta)",
            caption: "main.py",
            docHref: "beta/build-a-plugin/overview",
            lines: [
              '# plugin.json: "language": "py", "entry": "main.py:HelloPlugin"',
              "class HelloPlugin:",
              "    def init(self, ctx): self.ctx = ctx",
              '    def enable(self): self.ctx.logger().info("Hello")',
              "    def disable(self): pass",
              "    def shutdown(self): self.ctx = None",
            ],
          },
        ],
      },
    },
    perf: {
      title: "성능 최적화",
      scope:
        "814MB 실제 프로젝트 · Cubism 5.3.04 · Windows · 열기·메모리는 3회 중앙값, 저장·텍스처 아틀라스·내보내기는 1회",
      demo: "실제 프로젝트 측정",
      columns: { metric: "지표", before: "최적화 전", after: "최적화 후", change: "개선" },
      rows: [
        { label: "프로젝트 열기", before: "14.2s", after: "6.8s", delta: "-52%" },
        { label: "프로젝트 저장", before: "37.5s", after: "5.3s", delta: "-86%" },
        {
          label: "텍스처 아틀라스",
          note: "자동 재배치 포함",
          before: "159s",
          after: "17.5s",
          delta: "-89%",
        },
        {
          label: "런타임 내보내기",
          note: "moc3 + 텍스처",
          before: "173s",
          after: "2.6s",
          delta: "-98%",
        },
        {
          label: "피크 메모리",
          note: "로딩 중 피크",
          before: "8.7GB",
          after: "4.1GB",
          delta: "-53%",
        },
      ],
    },
    features: {
      title: "기능",
      subtitle: "현재 플러그인이 제공하는 기능",
      more: "기능 살펴보기",
      items: [
        { title: "단축키와 명령 팔레트", detail: "자주 쓰는 작업을 검색으로 실행하는 팔레트" },
        { title: "외부 PSD 편집", detail: "Photoshop에서 수정하면 텍스처가 자동 갱신" },
        { title: "선택 브러시", detail: "브러시로 캔버스 위 아트메시를 직접 선택" },
        { title: "워프 디포머 실시간 미러", detail: "편집 내용을 반대쪽에 실시간으로 반영" },
        { title: "경계 상자 원클릭 미러", detail: "경계 상자 기준으로 한 번에 미러" },
        {
          title: "프레임 애니메이션 가져오기",
          detail: "스프라이트 시트나 연속 이미지를 불러와 프레임 표시 키를 파라미터에 바인딩",
        },
        {
          title: "3D 모델 가져오기",
          detail: "GLB, glTF, OBJ, ZIP의 3D 메쉬와 텍스처를 직접 가져오기",
        },
        { title: "사용자 UI 테마", detail: "에디터에 사용자 지정 테마 적용" },
        {
          title: "네이티브 Tab 강화",
          detail: "파라미터·디포머·씬·로그 네이티브 패널에 키워드 필터 추가",
        },
        { title: "파라미터 일괄 이동", detail: "값과 키를 파라미터 사이에 일괄 복사" },
        { title: "파라미터 잠금 및 동기화", detail: "파라미터를 잠그고 양쪽을 동기화" },
        { title: "아트메쉬 미러 축 조작", detail: "축을 기준으로 아트메쉬를 일괄 미러" },
        { title: "최근 파일 썸네일", detail: "최근 파일에 모델 썸네일 표시" },
        { title: "텍스처 아틀라스 이미지 잠금", detail: "아틀라스 묶기 때 지정 이미지 고정" },
        { title: "워프 디포머 행·열 변형", detail: "행과 열 단위로 워프 디포머를 변형" },
        { title: "성능 최적화", detail: "열기·저장·내보내기·실시간 편집 가속" },
      ],
    },
  },
};
