import type { BrandLocale } from "@/brand/shell";

/** Build a locale-preserving apex-relative path into mounted `/docs`. */
export function docsPath(locale: BrandLocale, subpath = ""): string {
  const clean = subpath.replace(/^\/+/, "");
  return clean ? `/docs/${locale}/${clean}` : `/docs/${locale}`;
}

/** Build a locale-preserving apex-relative path into mounted `/learn`. */
export function learnPath(locale: BrandLocale): string {
  return `/learn?lang=${locale}`;
}

export type PreviewTabId = "workflow" | "performance" | "mcp";

export interface HomeSectionCopy {
  preview: {
    ariaLabel: string;
    windowTitle: string;
    agentBadge: string;
    statusRight: string;
    tabs: Record<PreviewTabId, string>;
    workflow: {
      panelTitle: string;
      paramsHeading: string;
      actionBadge: string;
      paramRows: ReadonlyArray<{ name: string; value: string; synced?: boolean }>;
      contextTitle: string;
      contextItems: readonly string[];
      canvasCaption: string;
      historyHeading: string;
      historyItems: readonly string[];
    };
    performance: {
      panelTitle: string;
      summaryBadge: string;
      headline: string;
      subline: string;
      metrics: ReadonlyArray<{ label: string; value: string; note: string }>;
      barsTitle: string;
      bars: ReadonlyArray<{ label: string; value: string; pct: number; active?: boolean }>;
      targetLine: string;
    };
    mcp: {
      panelTitle: string;
      palettePlaceholder: string;
      shortcutHint: string;
      commands: ReadonlyArray<{ label: string; category: string; shortcut?: string }>;
      agentHeading: string;
      agentStatus: string;
      toolCalls: ReadonlyArray<{ tool: string; result: string }>;
    };
  };
  highlights: {
    eyebrow: string;
    heading: string;
    lead: string;
    cta: string;
    items: ReadonlyArray<{
      index: string;
      tag: string;
      title: string;
      body: string;
    }>;
  };
  ecosystem: {
    eyebrow: string;
    heading: string;
    lead: string;
    pluginsTitle: string;
    pluginsBody: string;
    pluginsTags: readonly string[];
    pluginsLink: string;
    sdkLink: string;
    docsLink: string;
    mcpTitle: string;
    mcpBody: string;
    mcpCodeCaption: string;
    mcpSnippet: readonly string[];
    mcpDocsLink: string;
    learnLink: string;
  };
  closing: {
    eyebrow: string;
    heading: string;
    body: string;
    rangeLabel: string;
    rangeValue: string;
    platformLabel: string;
    platformValue: string;
    licenseLabel: string;
    licenseValue: string;
    downloadCta: string;
    compatibilityLink: string;
    changelogLink: string;
    aboutLink: string;
  };
}

export const homeSectionCopy: Record<BrandLocale, HomeSectionCopy> = {
  en: {
    preview: {
      ariaLabel: "Interactive Cubism Editor and Turboism workspace preview",
      windowTitle: "Live2D Cubism Editor 5.3.05 — Model_Rig.cmo3",
      agentBadge: "Turboism Agent",
      statusRight: "60 FPS · Verified",
      tabs: {
        workflow: "Workflow & Parameters",
        performance: "Performance Monitor",
        mcp: "Command Palette & MCP",
      },
      workflow: {
        panelTitle: "Turboism Parameter Tools",
        paramsHeading: "Parameters",
        actionBadge: "Batch Transfer",
        paramRows: [
          { name: "ParamAngleX", value: "0.0", synced: true },
          { name: "ParamAngleY", value: "0.0", synced: true },
          { name: "ParamEyeLOpen", value: "1.0" },
          { name: "ParamMouthForm", value: "0.6" },
        ],
        contextTitle: "Quick Actions",
        contextItems: [
          "Batch transfer parameters (invert & mirror)",
          "Lock & sync deformer bounds",
          "Import PSD clipping masks",
        ],
        canvasCaption: "ArtMesh mirror axis · Selection brush active",
        historyHeading: "History & Atlas",
        historyItems: [
          "Auto-packed texture atlas (4096 × 4096)",
          "Synced external PSD edits (12 layers)",
          "Duplicate mask check: 0 conflicts",
        ],
      },
      performance: {
        panelTitle: "Live Performance Telemetry",
        summaryBadge: "5.4× faster drag",
        headline: "Heavy parent deformer drag reduced from 97.3 ms to 18.2 ms",
        subline:
          "Measured on a 427 MB project (719 meshes · 466 deformers) with continuous viewport dragging.",
        metrics: [
          { label: "Viewport FPS", value: "60.0", note: "Smooth 16.6 ms budget" },
          { label: "CPU Usage", value: "11.4%", note: "Low idle overhead" },
          { label: "JVM Heap", value: "1.28 GB", note: "0.4 ms GC pause" },
        ],
        barsTitle: "Single-frame CPU time (lower is smoother)",
        bars: [
          { label: "Baseline", value: "70.3 ms", pct: 100 },
          { label: "Pass 2", value: "46.0 ms", pct: 65 },
          { label: "Pass 3", value: "23.8 ms", pct: 34 },
          { label: "Turboism", value: "18.2 ms", pct: 26, active: true },
        ],
        targetLine: "60 FPS target · 16.6 ms",
      },
      mcp: {
        panelTitle: "Command Palette (Ctrl+K) & MCP Server",
        palettePlaceholder: "Type a command, tool, or plugin action…",
        shortcutHint: "Ctrl+K",
        commands: [
          {
            label: "Batch transfer selected parameters",
            category: "Parameters",
            shortcut: "Alt+T",
          },
          {
            label: "Auto-pack texture atlas with image lock",
            category: "Atlas",
            shortcut: "Alt+P",
          },
          { label: "Open current PSD in external editor", category: "PSD Sync", shortcut: "Alt+E" },
        ],
        agentHeading: "ACP / MCP Session",
        agentStatus: "Local stdio · Ready",
        toolCalls: [
          { tool: "parameters.batch_transfer", result: "14 keyframes mirrored" },
          { tool: "atlas.auto_pack", result: "94.2% occupancy · 0 overlaps" },
          { tool: "masks.check_duplicates", result: "Verified clean" },
        ],
      },
    },
    highlights: {
      eyebrow: "CORE WORKFLOW",
      heading: "Built for real Cubism production bottlenecks",
      lead: "Every tool targets repetitive rigging steps and heavy-project sluggishness inside Cubism Editor.",
      cta: "Watch all 16 short demos",
      items: [
        {
          index: "01",
          tag: "Atlas & Masks",
          title: "Texture atlas packing & mask checks",
          body: "Automatically pack texture atlases, lock model images during edits, and catch duplicate clipping masks before export.",
        },
        {
          index: "02",
          tag: "Rigging",
          title: "Batch parameter transfer & mirror editing",
          body: "Transfer parameters in bulk with invert and self-invert modes, paint selections with a brush, and mirror warp deformers in real time.",
        },
        {
          index: "03",
          tag: "PSD Pipeline",
          title: "External PSD editing & clipping masks",
          body: "Edit source layers in Photoshop or Clip Studio Paint and auto-replace in Cubism on save, with native PSD clipping mask import.",
        },
        {
          index: "04",
          tag: "Performance",
          title: "Editor performance tuning & telemetry",
          body: "Eliminate frame drops on dense deformer hierarchies, monitor CPU, FPS, and JVM memory live, and keep projects safe with WebDAV auto-backup.",
        },
      ],
    },
    ecosystem: {
      eyebrow: "EXTENSIBILITY & AUTOMATION",
      heading: "Plugins, SDK, and AI agents working natively inside Cubism",
      lead: "Extend the editor with community plugins, build your own in Java/Kotlin, or connect MCP-compatible AI assistants directly to your open model.",
      pluginsTitle: "Plugin Ecosystem & SDK",
      pluginsBody:
        "Install focused utilities from the Plugin Directory, customize editor themes and palette label colors, or scaffold a new plugin from the official SDK and template.",
      pluginsTags: ["Plugin Directory", "Java / Kotlin SDK", "Custom Themes", "Palette Filters"],
      pluginsLink: "Browse plugins",
      sdkLink: "Explore SDK",
      docsLink: "Read the docs",
      mcpTitle: "AI Agent (ACP) & MCP Integration",
      mcpBody:
        "Expose Cubism workspace context safely to local AI agents via Model Context Protocol (MCP) and ACP, turning tedious inspection and batch parameter operations into repeatable commands.",
      mcpCodeCaption: "turboism-mcp · local workspace bridge",
      mcpSnippet: [
        "$ turboism-mcp --workspace Model_Rig.cmo3",
        "→ parameters.batch_transfer({ mirror: true })",
        "→ atlas.auto_pack({ lockModelImages: true })",
        "✓ 14 parameters updated · atlas verified",
      ],
      mcpDocsLink: "MCP & agent docs",
      learnLink: "Interactive tutorials",
    },
    closing: {
      eyebrow: "COMPATIBILITY & DOWNLOAD",
      heading: "Ready for your Cubism Editor workflow",
      body: "Free and open-source. Download verified builds with published checksums and release notes.",
      rangeLabel: "Supported Cubism Editor",
      rangeValue: "5.0.00 – 5.3.05",
      platformLabel: "Platforms",
      platformValue: "Windows & macOS",
      licenseLabel: "Distribution",
      licenseValue: "Open-source · Verified checksums",
      downloadCta: "Get Turboism",
      compatibilityLink: "Compatibility notes",
      changelogLink: "Release changelog",
      aboutLink: "What is this?",
    },
  },
  zh: {
    preview: {
      ariaLabel: "Cubism Editor 与 Turboism 实机工作区交互预览",
      windowTitle: "Live2D Cubism Editor 5.3.05 — Model_Rig.cmo3",
      agentBadge: "Turboism 插件已加载",
      statusRight: "60 FPS · 已校验",
      tabs: {
        workflow: "工作流与参数",
        performance: "实时性能监测",
        mcp: "命令面板与 MCP",
      },
      workflow: {
        panelTitle: "Turboism 参数工具",
        paramsHeading: "参数面板",
        actionBadge: "批量转移",
        paramRows: [
          { name: "角度 X (ParamAngleX)", value: "0.0", synced: true },
          { name: "角度 Y (ParamAngleY)", value: "0.0", synced: true },
          { name: "左眼开闭", value: "1.0" },
          { name: "嘴部变形", value: "0.6" },
        ],
        contextTitle: "快捷操作",
        contextItems: [
          "参数批量转移（支持反转与自反转）",
          "弯曲变形器实时镜像与包围框对齐",
          "从 PSD 导入剪贴蒙版关系",
        ],
        canvasCaption: "图形网格镜像轴 · 选区笔刷已启用",
        historyHeading: "历史与纹理集",
        historyItems: [
          "纹理集自动排版完成（4096 × 4096）",
          "外部 PSD 保存自动同步（12 个图层）",
          "蒙版重复检查：0 处冲突",
        ],
      },
      performance: {
        panelTitle: "实时性能监测",
        summaryBadge: "拖动提速 5.4×",
        headline: "重型父变形器连续拖动，单帧计算从 97.3 ms 压至 18.2 ms",
        subline: "基于 427 MB 重型工程（719 网格 · 466 变形器）连续视口拖动实测。",
        metrics: [
          { label: "视口帧率", value: "60.0", note: "稳守 16.6 ms 流畅线" },
          { label: "CPU 占用", value: "11.4%", note: "低后台开销" },
          { label: "JVM 堆内存", value: "1.28 GB", note: "GC 暂停 0.4 ms" },
        ],
        barsTitle: "单帧 CPU 耗时（越低越跟手）",
        bars: [
          { label: "早期基线", value: "70.3 ms", pct: 100 },
          { label: "第 2 轮", value: "46.0 ms", pct: 65 },
          { label: "第 3 轮", value: "23.8 ms", pct: 34 },
          { label: "Turboism", value: "18.2 ms", pct: 26, active: true },
        ],
        targetLine: "60 FPS 流畅线 · 16.6 ms",
      },
      mcp: {
        panelTitle: "命令面板 (Ctrl+K) 与 MCP 桥接",
        palettePlaceholder: "搜索命令、快捷工具或插件操作…",
        shortcutHint: "Ctrl+K",
        commands: [
          { label: "批量转移所选参数关键帧", category: "参数", shortcut: "Alt+T" },
          { label: "纹理集自动排版并锁定模型图像", category: "纹理集", shortcut: "Alt+P" },
          { label: "在外部绘图软件中编辑当前 PSD", category: "PSD 同步", shortcut: "Alt+E" },
        ],
        agentHeading: "ACP / MCP 会话",
        agentStatus: "本地 stdio · 已连接",
        toolCalls: [
          { tool: "parameters.batch_transfer", result: "已镜像同步 14 个关键帧" },
          { tool: "atlas.auto_pack", result: "利用率 94.2% · 0 重叠" },
          { tool: "masks.check_duplicates", result: "检查通过" },
        ],
      },
    },
    highlights: {
      eyebrow: "核心工作流",
      heading: "直击 Cubism 真实制作痛点",
      lead: "每一项能力都针对高频重复的绑定操作与重型工程的编辑器卡顿而打磨。",
      cta: "查看全部 16 个功能演示",
      items: [
        {
          index: "01",
          tag: "纹理集与蒙版",
          title: "纹理集自动排版与蒙版检查",
          body: "自动优化纹理集排版、锁定模型图像防止误操作，并在导出前排查重复剪贴蒙版。",
        },
        {
          index: "02",
          tag: "高效绑定",
          title: "参数批量转移与实时镜像编辑",
          body: "支持反转与自反转的参数批量转移，配合选区笔刷与弯曲变形器实时镜像，告别机械重复。",
        },
        {
          index: "03",
          tag: "PSD 协作",
          title: "外部 PSD 编辑与剪贴蒙版导入",
          body: "在 Photoshop 或 CSP 中直接修改原图，保存时自动导入 Cubism 替换，并完整保留剪贴蒙版。",
        },
        {
          index: "04",
          tag: "性能优化",
          title: "编辑器性能优化与实时监测",
          body: "大幅降低重型工程拖动延迟，实时查看 CPU / FPS / 内存监测，并提供 WebDAV 自动备份。",
        },
      ],
    },
    ecosystem: {
      eyebrow: "扩展与自动化",
      heading: "插件生态、开放 SDK 与 AI 智能体原生协作",
      lead: "既可以按需安装社区插件、基于 SDK 编写专属工具，也可以通过 MCP / ACP 让 AI 助手直接协助模型检查与批处理。",
      pluginsTitle: "插件目录与开放 SDK",
      pluginsBody:
        "在插件目录中发现更多实用工具，自定义 UI 主题与面板标签配色，或使用官方插件 SDK 与模板快速开发新扩展。",
      pluginsTags: ["插件目录", "插件 SDK 与模板", "自定义主题", "面板关键词过滤"],
      pluginsLink: "浏览插件目录",
      sdkLink: "查看 SDK 文档",
      docsLink: "阅读完整文档",
      mcpTitle: "AI 智能体（ACP）与 MCP 集成",
      mcpBody:
        "通过 Model Context Protocol (MCP) 与 ACP 智能体协议，将当前 Cubism 工作区安全暴露给本地 AI 助手，把繁琐的批量参数与巡检流程自动化。",
      mcpCodeCaption: "turboism-mcp · 本地工作区桥接",
      mcpSnippet: [
        "$ turboism-mcp --workspace Model_Rig.cmo3",
        "→ parameters.batch_transfer({ mirror: true })",
        "→ atlas.auto_pack({ lockModelImages: true })",
        "✓ 已更新 14 组参数 · 纹理集校验通过",
      ],
      mcpDocsLink: "了解 MCP 与智能体",
      learnLink: "交互式教程",
    },
    closing: {
      eyebrow: "兼容性与下载",
      heading: "融入你的 Cubism Editor 工作流",
      body: "开源免费，下载页提供经过校验的安装包、哈希摘要与完整更新日志。",
      rangeLabel: "支持 Cubism Editor 版本",
      rangeValue: "5.0.00 – 5.3.05",
      platformLabel: "支持平台",
      platformValue: "Windows / macOS",
      licenseLabel: "发布方式",
      licenseValue: "开源免费 · 校验和可验证",
      downloadCta: "下载 Turboism",
      compatibilityLink: "兼容性说明",
      changelogLink: "更新日志",
      aboutLink: "这是什么？",
    },
  },
  ja: {
    preview: {
      ariaLabel: "Cubism Editor と Turboism のワークスペースプレビュー",
      windowTitle: "Live2D Cubism Editor 5.3.05 — Model_Rig.cmo3",
      agentBadge: "Turboism 稼働中",
      statusRight: "60 FPS · 検証済み",
      tabs: {
        workflow: "ワークフローとパラメータ",
        performance: "パフォーマンス監視",
        mcp: "コマンドパレットと MCP",
      },
      workflow: {
        panelTitle: "Turboism パラメータツール",
        paramsHeading: "パラメータ",
        actionBadge: "一括転送",
        paramRows: [
          { name: "角度 X (ParamAngleX)", value: "0.0", synced: true },
          { name: "角度 Y (ParamAngleY)", value: "0.0", synced: true },
          { name: "左目 開閉", value: "1.0" },
          { name: "口 変形", value: "0.6" },
        ],
        contextTitle: "クイック操作",
        contextItems: [
          "パラメータ一括転送（反転・自己反転対応）",
          "ワープデフォーマのリアルタイムミラー編集",
          "PSD クリッピングマスク読み込み",
        ],
        canvasCaption: "アートメッシュのミラー軸 · 選択ブラシ有効",
        historyHeading: "履歴とアトラス",
        historyItems: [
          "テクスチャアトラス自動配置（4096 × 4096）",
          "外部 PSD の保存を自動同期（12 レイヤー）",
          "マスク重複チェック：競合 0 件",
        ],
      },
      performance: {
        panelTitle: "リアルタイムパフォーマンス監視",
        summaryBadge: "ドラッグ 5.4× 高速化",
        headline: "高負荷な親デフォーマのドラッグを 97.3 ms から 18.2 ms へ短縮",
        subline: "427 MB プロジェクト（719 メッシュ・466 デフォーマ）での連続ドラッグ実測。",
        metrics: [
          { label: "ビューポート FPS", value: "60.0", note: "16.6 ms 以内を維持" },
          { label: "CPU 使用率", value: "11.4%", note: "低オーバーヘッド" },
          { label: "JVM ヒープ", value: "1.28 GB", note: "GC 停止 0.4 ms" },
        ],
        barsTitle: "1 フレームあたりの CPU 時間（低いほど滑らか）",
        bars: [
          { label: "ベースライン", value: "70.3 ms", pct: 100 },
          { label: "改善 2", value: "46.0 ms", pct: 65 },
          { label: "改善 3", value: "23.8 ms", pct: 34 },
          { label: "Turboism", value: "18.2 ms", pct: 26, active: true },
        ],
        targetLine: "60 FPS 基準 · 16.6 ms",
      },
      mcp: {
        panelTitle: "コマンドパレット (Ctrl+K) と MCP 連携",
        palettePlaceholder: "コマンド、ツール、プラグイン操作を検索…",
        shortcutHint: "Ctrl+K",
        commands: [
          { label: "選択パラメータを一括転送", category: "パラメータ", shortcut: "Alt+T" },
          {
            label: "テクスチャアトラスを自動配置（画像ロック）",
            category: "アトラス",
            shortcut: "Alt+P",
          },
          { label: "外部エディタで現在の PSD を編集", category: "PSD 同期", shortcut: "Alt+E" },
        ],
        agentHeading: "ACP / MCP セッション",
        agentStatus: "ローカル stdio · 接続済み",
        toolCalls: [
          { tool: "parameters.batch_transfer", result: "14 キーフレームをミラー同期" },
          { tool: "atlas.auto_pack", result: "充填率 94.2% · 重複 0" },
          { tool: "masks.check_duplicates", result: "問題なし" },
        ],
      },
    },
    highlights: {
      eyebrow: "コアワークフロー",
      heading: "Cubism 制作現場のボトルネックを解消",
      lead: "繰り返しの多いリギング作業や大規模モデルの動作低下を、エディタ内から直接改善します。",
      cta: "16 本の短いデモを見る",
      items: [
        {
          index: "01",
          tag: "アトラスとマスク",
          title: "テクスチャアトラス自動配置とマスク検証",
          body: "アトラスの自動配置やモデル画像のロックに対応し、書き出し前のマスク重複を素早く検出します。",
        },
        {
          index: "02",
          tag: "リギング",
          title: "パラメータ一括転送とミラー編集",
          body: "反転対応の一括転送、選択ブラシ、ワープデフォーマのリアルタイムミラーで手作業を大幅に削減します。",
        },
        {
          index: "03",
          tag: "PSD 連携",
          title: "外部 PSD 編集とクリッピングマスク読み込み",
          body: "外部ペイントソフトで編集・保存するだけで Cubism 側を自動更新し、クリッピングマスクもそのまま取り込みます。",
        },
        {
          index: "04",
          tag: "パフォーマンス",
          title: "エディタ最適化とリアルタイム監視",
          body: "複雑なデフォーマ操作を滑らかに保ち、CPU / FPS / メモリを常時確認。WebDAV 自動バックアップにも対応します。",
        },
      ],
    },
    ecosystem: {
      eyebrow: "拡張性と自動化",
      heading: "プラグイン、SDK、AI エージェントを Cubism に統合",
      lead: "プラグインディレクトリからの機能追加、独自プラグイン開発、MCP 対応 AI エージェント連携まで一貫してサポートします。",
      pluginsTitle: "プラグインエコシステムと SDK",
      pluginsBody:
        "公式ディレクトリから必要なプラグインを導入し、カスタムテーマやラベル色分けを活用。SDK とテンプレートで独自拡張も開発できます。",
      pluginsTags: [
        "プラグインディレクトリ",
        "SDK とテンプレート",
        "カスタムテーマ",
        "キーワード絞り込み",
      ],
      pluginsLink: "プラグインを見る",
      sdkLink: "SDK リファレンス",
      docsLink: "ドキュメントを読む",
      mcpTitle: "AI エージェント（ACP）と MCP 連携",
      mcpBody:
        "Model Context Protocol (MCP) と ACP により、開いているモデル情報をローカル AI へ安全に連携し、検査や一括操作を自動化します。",
      mcpCodeCaption: "turboism-mcp · ローカルワークスペース連携",
      mcpSnippet: [
        "$ turboism-mcp --workspace Model_Rig.cmo3",
        "→ parameters.batch_transfer({ mirror: true })",
        "→ atlas.auto_pack({ lockModelImages: true })",
        "✓ 14 パラメータを更新 · アトラス検証完了",
      ],
      mcpDocsLink: "MCP・エージェントガイド",
      learnLink: "チュートリアル",
    },
    closing: {
      eyebrow: "互換性とダウンロード",
      heading: "いつもの Cubism Editor にそのまま導入",
      body: "オープンソース・無料。チェックサム検証済みのビルドとリリースノートをダウンロードページで公開しています。",
      rangeLabel: "対応 Cubism Editor",
      rangeValue: "5.0.00 – 5.3.05",
      platformLabel: "対応 OS",
      platformValue: "Windows / macOS",
      licenseLabel: "配布形式",
      licenseValue: "オープンソース · チェックサム検証済み",
      downloadCta: "Turboism を入手",
      compatibilityLink: "互換性について",
      changelogLink: "更新履歴",
      aboutLink: "これは何？",
    },
  },
  ko: {
    preview: {
      ariaLabel: "Cubism Editor와 Turboism 작업 공간 인터랙티브 미리보기",
      windowTitle: "Live2D Cubism Editor 5.3.05 — Model_Rig.cmo3",
      agentBadge: "Turboism 에이전트",
      statusRight: "60 FPS · 검증됨",
      tabs: {
        workflow: "워크플로 및 파라미터",
        performance: "성능 모니터",
        mcp: "명령 팔레트 및 MCP",
      },
      workflow: {
        panelTitle: "Turboism 파라미터 도구",
        paramsHeading: "파라미터",
        actionBadge: "일괄 전송",
        paramRows: [
          { name: "각도 X (ParamAngleX)", value: "0.0", synced: true },
          { name: "각도 Y (ParamAngleY)", value: "0.0", synced: true },
          { name: "왼쪽 눈 개폐", value: "1.0" },
          { name: "입 변형", value: "0.6" },
        ],
        contextTitle: "빠른 작업",
        contextItems: [
          "파라미터 일괄 전송 (반전·자가 반전 지원)",
          "워프 디포머 실시간 미러 및 바운딩 박스 정렬",
          "PSD 클리핑 마스크 가져오기",
        ],
        canvasCaption: "아트메쉬 미러 축 · 선택 브러시 활성",
        historyHeading: "기록 및 아틀라스",
        historyItems: [
          "텍스처 아틀라스 자동 배치 (4096 × 4096)",
          "외부 PSD 저장 시 자동 동기화 (12개 레이어)",
          "마스크 중복 검사: 충돌 0건",
        ],
      },
      performance: {
        panelTitle: "실시간 성능 모니터링",
        summaryBadge: "드래그 5.4× 향상",
        headline: "무거운 상위 디포머 드래그 지연 시간을 97.3 ms에서 18.2 ms로 단축",
        subline: "427 MB 프로젝트(메쉬 719개 · 디포머 466개) 연속 드래그 실측 결과입니다.",
        metrics: [
          { label: "뷰포트 FPS", value: "60.0", note: "16.6 ms 예산 유지" },
          { label: "CPU 점유율", value: "11.4%", note: "낮은 유휴 부하" },
          { label: "JVM 힙", value: "1.28 GB", note: "GC 일시 정지 0.4 ms" },
        ],
        barsTitle: "단일 프레임 CPU 소요 시간 (낮을수록 부드러움)",
        bars: [
          { label: "초기 기준", value: "70.3 ms", pct: 100 },
          { label: "2차 최적화", value: "46.0 ms", pct: 65 },
          { label: "3차 최적화", value: "23.8 ms", pct: 34 },
          { label: "Turboism", value: "18.2 ms", pct: 26, active: true },
        ],
        targetLine: "60 FPS 기준선 · 16.6 ms",
      },
      mcp: {
        panelTitle: "명령 팔레트 (Ctrl+K) 및 MCP 서버",
        palettePlaceholder: "명령, 도구 또는 플러그인 작업 검색…",
        shortcutHint: "Ctrl+K",
        commands: [
          { label: "선택한 파라미터 일괄 전송", category: "파라미터", shortcut: "Alt+T" },
          {
            label: "모델 이미지 잠금으로 아틀라스 자동 배치",
            category: "아틀라스",
            shortcut: "Alt+P",
          },
          { label: "외부 편집기에서 현재 PSD 열기", category: "PSD 동기화", shortcut: "Alt+E" },
        ],
        agentHeading: "ACP / MCP 세션",
        agentStatus: "로컬 stdio · 준비됨",
        toolCalls: [
          { tool: "parameters.batch_transfer", result: "키프레임 14개 미러 동기화" },
          { tool: "atlas.auto_pack", result: "효율 94.2% · 겹침 0건" },
          { tool: "masks.check_duplicates", result: "이상 없음 확인" },
        ],
      },
    },
    highlights: {
      eyebrow: "핵심 워크플로",
      heading: "실제 Cubism 작업의 병목을 해결합니다",
      lead: "반복적인 리깅 작업과 대형 프로젝트의 에디터 성능 저하를 작업 환경 안에서 바로 개선합니다.",
      cta: "16개 짧은 기능 데모 보기",
      items: [
        {
          index: "01",
          tag: "아틀라스 및 마스크",
          title: "텍스처 아틀라스 자동 배치와 마스크 검사",
          body: "아틀라스를 자동으로 정리하고 모델 이미지를 잠그며, 내보내기 전에 중복 클리핑 마스크를 미리 찾아냅니다.",
        },
        {
          index: "02",
          tag: "리깅 자동화",
          title: "파라미터 일괄 전송 및 실시간 미러 편집",
          body: "반전 옵션을 포함한 파라미터 일괄 전송, 선택 브러시, 워프 디포머 실시간 미러로 반복 작업을 줄입니다.",
        },
        {
          index: "03",
          tag: "PSD 연동",
          title: "외부 PSD 편집 및 클리핑 마스크 가져오기",
          body: "외부 그래픽 도구에서 수정 후 저장하면 Cubism에 자동 반영되며, PSD 클리핑 마스크도 그대로 가져옵니다.",
        },
        {
          index: "04",
          tag: "성능 최적화",
          title: "에디터 성능 최적화와 실시간 모니터링",
          body: "복잡한 디포머 조작을 부드럽게 유지하고 CPU / FPS / 메모리를 실시간으로 확인하며 WebDAV 자동 백업을 지원합니다.",
        },
      ],
    },
    ecosystem: {
      eyebrow: "확장성과 자동화",
      heading: "플러그인, SDK, AI 에이전트를 Cubism 안에서",
      lead: "커뮤니티 플러그인 설치부터 SDK 기반 확장 개발, MCP 호환 AI 에이전트 연동까지 한곳에서 지원합니다.",
      pluginsTitle: "플러그인 생태계 및 SDK",
      pluginsBody:
        "플러그인 디렉터리에서 필요한 도구를 설치하고 사용자 테마와 라벨 색상을 적용하거나, 공식 SDK와 템플릿으로 직접 플러그인을 제작하세요.",
      pluginsTags: [
        "플러그인 디렉터리",
        "플러그인 SDK 및 템플릿",
        "사용자 테마",
        "팔레트 키워드 필터",
      ],
      pluginsLink: "플러그인 둘러보기",
      sdkLink: "SDK 살펴보기",
      docsLink: "문서 읽기",
      mcpTitle: "AI 에이전트 (ACP) 및 MCP 통합",
      mcpBody:
        "Model Context Protocol(MCP)과 ACP를 통해 열려 있는 Cubism 작업 공간을 로컬 AI 에이전트에 안전하게 연결해 반복 검사와 일괄 작업을 자동화합니다.",
      mcpCodeCaption: "turboism-mcp · 로컬 작업 공간 브리지",
      mcpSnippet: [
        "$ turboism-mcp --workspace Model_Rig.cmo3",
        "→ parameters.batch_transfer({ mirror: true })",
        "→ atlas.auto_pack({ lockModelImages: true })",
        "✓ 파라미터 14개 업데이트 · 아틀라스 검증 완료",
      ],
      mcpDocsLink: "MCP 및 에이전트 문서",
      learnLink: "인터랙티브 튜토리얼",
    },
    closing: {
      eyebrow: "호환성 및 다운로드",
      heading: "지금 바로 Cubism Editor 워크플로에 적용하세요",
      body: "오픈소스 무료 소프트웨어입니다. 검증된 체크섬과 릴리스 노트가 포함된 빌드를 다운로드 페이지에서 제공합니다.",
      rangeLabel: "지원 Cubism Editor",
      rangeValue: "5.0.00 – 5.3.05",
      platformLabel: "지원 플랫폼",
      platformValue: "Windows / macOS",
      licenseLabel: "배포",
      licenseValue: "오픈소스 · 체크섬 검증",
      downloadCta: "Turboism 다운로드",
      compatibilityLink: "호환성 안내",
      changelogLink: "변경 로그",
      aboutLink: "이게 무엇인가요?",
    },
  },
};
