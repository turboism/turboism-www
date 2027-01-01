import type { BrandLocale } from "@/brand/shell";
import { getHomeFeatureItems, type HomeFeatureItem } from "./features-copy";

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
    items: HomeFeatureItem[];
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
      items: getHomeFeatureItems("en"),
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
      items: getHomeFeatureItems("zh"),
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
      items: getHomeFeatureItems("ja"),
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
      items: getHomeFeatureItems("ko"),
    },
  },
};
