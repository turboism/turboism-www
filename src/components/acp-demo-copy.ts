import type { BrandLocale } from "@/brand/shell";

/**
 * Interface copy for the homepage ACP preview. Labels follow the strings
 * shipped by the ACP plugin itself so the demo reads like the real window.
 */
export type AcpToolState = "done" | "run" | "wait";

export type AcpTool = {
  name: string;
  detail: string;
  state: AcpToolState;
};

export type AcpBlock =
  | { kind: "text"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "tools"; items: AcpTool[] }
  | { kind: "prompt"; text: string };

export type AcpSession = {
  title: string;
  date: string;
  meta: string;
  prompt: string;
  blocks: AcpBlock[];
};

export type AcpCopy = {
  region: string;
  transcriptLabel: string;
  /** Message rail: one tick per user turn; {turn} is replaced with the 1-based index. */
  rail: { label: string; jump: string };
  controls: {
    reload: string;
    settings: string;
    minimize: string;
    maximize: string;
    restore: string;
    close: string;
  };
  reopen: string;
  sessions: {
    label: string;
    listLabel: string;
    create: string;
    items: AcpSession[];
  };
  modes: { read: string; write: string; readHint: string; writeHint: string };
  approval: { auto: string; ask: string; label: string };
  quick: { label: string; items: { label: string; body: string }[] };
  composer: {
    hint: string;
    send: string;
    attach: string;
    agent: string;
    model: string;
    sdk: string;
    manageAgents: string;
    sdks: string[];
    models: { name: string; channel: string }[];
  };
  status: {
    connected: string;
    connecting: string;
    connectingShort: string;
    reconnect: string;
    guide: string;
  };
  tools: { running: string; done: string; wait: string };
  notice: string;
  settings: {
    title: string;
    agent: string;
    detect: string;
    detected: string;
    custom: string;
    customHint: string;
    install: string;
    proxy: string;
    proxyHint: string;
    signIn: string;
    signOut: string;
    initial: string;
    initialValue: string;
    preview: string;
    save: string;
    reconnect: string;
    close: string;
  };
};

const quickBody = {
  en: [
    "Inspect the model and complete the head and body nine-point grids, facial features, physics for the chest, hair, eyelashes and clothing, and effects.",
    "Organize parameters and groups, apply gradient group colors and configure VBridger parameters.",
    "Find unused parameters and deformers, check indirect references and report potential savings.",
    "Read the plugin development guide, then create a new Turboism plugin for: <describe your plugin>.",
  ],
  zh: [
    "检查模型并补全头部与身体的九宫格、五官，以及胸部、头发、睫毛、衣物的物理和效果。",
    "整理参数与分组，应用分组渐变色，并配置 VBridger 参数。",
    "查找未使用的参数和变形器，检查间接引用并报告可优化空间。",
    "阅读插件开发指南，然后为：<描述你的插件> 创建一个 Turboism 插件。",
  ],
  ja: [
    "モデルを確認し、頭部と身体の9分割、顔パーツ、胸・髪・まつ毛・衣装の物理とエフェクトを補完します。",
    "パラメーターとグループを整理し、グループのグラデーション色と VBridger パラメーターを設定します。",
    "未使用のパラメーターとデフォーマーを探し、間接参照と削減可能量を報告します。",
    "プラグイン開発ガイドを読み、次の Turboism プラグインを作成します：<説明>。",
  ],
  ko: [
    "모델을 확인하고 머리와 몸의 9분할, 얼굴 파츠, 가슴·머리카락·속눈썹·의상의 물리와 효과를 완성합니다.",
    "파라미터와 그룹을 정리하고 그룹 그라데이션 색과 VBridger 파라미터를 설정합니다.",
    "사용되지 않는 파라미터와 디포머를 찾고 간접 참조와 절감 가능량을 보고합니다.",
    "플러그인 개발 가이드를 읽고 다음 Turboism 플러그인을 만듭니다: <설명>.",
  ],
} as const;

/** Mirrors the model channels Pi reports: display name plus provider/model id. */
const demoModels: { name: string; channel: string }[] = [
  { name: "DeepSeek V4.1 Flash", channel: "deepseek/deepseek-v4.1-flash" },
  { name: "Claude Opus 5.5", channel: "anthropic/claude-opus-5-5" },
  { name: "GPT-6.3 Astra", channel: "openai/gpt-6.3-astra" },
  { name: "Gemini 4 Neon", channel: "google/gemini-4-neon" },
];

const quickLabels = {
  en: ["Rig model", "Set up parameters", "Check performance", "Create a plugin"],
  zh: ["完成建模", "设置参数", "检查模型性能", "创建新插件"],
  ja: ["モデリング", "パラメータ設定", "性能チェック", "プラグインを作成"],
  ko: ["모델링 완성", "파라미터 설정", "성능 검사", "플러그인 만들기"],
} as const;

export const acpCopy: Record<BrandLocale, AcpCopy> = {
  en: {
    region: "Turboism ACP interface preview",
    transcriptLabel: "Conversation transcript",
    rail: { label: "Message turns", jump: "Go to turn {turn}" },
    controls: {
      reload: "Reload conversation",
      settings: "Open Agent Settings",
      minimize: "Minimize",
      maximize: "Maximize",
      restore: "Restore",
      close: "Close",
    },
    reopen: "Reopen the ACP window",
    sessions: {
      label: "Sessions",
      listLabel: "Demo sessions",
      create: "New session",
      items: [
        {
          title: "Head 9-axis check",
          date: "2026-12-23 10:19",
          meta: "Pi · 10:19",
          prompt: "Check the head 9-axis setup and tell me what is still missing.",
          blocks: [
            {
              kind: "text",
              text: "Reading parameters and deformers first. Nothing is written until you switch to Write.",
            },
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.model_objects.read",
                  detail: "512 parameters · 96 deformers",
                  state: "done",
                },
                { name: "turboism.render.pose_grid", detail: "9-grid render ready", state: "done" },
              ],
            },
            {
              kind: "text",
              text: "X/Y/Z and XY/XZ/YZ are bound. Eyelid follow is still open — about three bindings.",
            },
            { kind: "prompt", text: "Add those three eyelid bindings." },
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.parameter_bindings.write",
                  detail: "3 eyelid bindings ready",
                  state: "wait",
                },
              ],
            },
            {
              kind: "text",
              text: "Switch to Write and I will bind them. The Cubism undo stack stays intact.",
            },
          ],
        },
        {
          title: "Mask workflow",
          date: "2026-12-22 22:58",
          meta: "Pi · 22:58",
          prompt: "Import these PSD clipping masks for every mesh group.",
          blocks: [
            {
              kind: "text",
              text: "I found three duplicate masks. Importing relations in one pass keeps the Cubism undo stack intact.",
            },
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.authoring.masks.read",
                  detail: "3 duplicate masks found",
                  state: "done",
                },
                {
                  name: "turboism.authoring.masks.write",
                  detail: "12 groups ready",
                  state: "wait",
                },
              ],
            },
            { kind: "text", text: "Switch to Write before the second step can run." },
          ],
        },
        {
          title: "Summarize my preferences",
          date: "2026-12-16 15:38",
          meta: "Pi · 15:40",
          prompt: "Summarize my rigging preferences from this model.",
          blocks: [
            { kind: "text", text: "Saved as your default profile:" },
            {
              kind: "list",
              items: [
                "Head 9-axis keeps a 15° margin",
                "Multi-stage physics for hair and chest",
                "Parameter folders grouped by part",
              ],
            },
          ],
        },
        {
          title: "Inspect current model",
          date: "2026-12-17 10:51",
          meta: "Pi · 10:51",
          prompt: "What can you do with the current Cubism model?",
          blocks: [
            {
              kind: "text",
              text: "Read parameters, deformers, atlas and physics; edit only while Write is on.",
            },
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.documents.read",
                  detail: "active model · stdio bridge",
                  state: "done",
                },
                {
                  name: "turboism.atlas.plan",
                  detail: "layout plan · 94.2% coverage · 0 overlaps",
                  state: "done",
                },
              ],
            },
            { kind: "text", text: "Ask for a pose preview, then check the result together." },
          ],
        },
        {
          title: "How does it look?",
          date: "2026-12-13 13:19",
          meta: "Pi · 13:22",
          prompt: "How does this model look so far?",
          blocks: [
            {
              kind: "text",
              text: "Silhouette holds at 60°; the hair physics is the only part that reads stiff.",
            },
          ],
        },
        {
          title: "Batch parameter transfer",
          date: "2026-12-12 12:08",
          meta: "Pi · 12:09",
          prompt: "Copy the eye parameters to the other three expressions.",
          blocks: [
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.parameter_bindings.write",
                  detail: "3 targets · 18 parameters",
                  state: "done",
                },
              ],
            },
            { kind: "text", text: "Copied with links kept; nothing overwrote the existing keys." },
          ],
        },
        {
          title: "Parameter group colors",
          date: "2026-12-11 01:28",
          meta: "Pi · 01:30",
          prompt: "Apply a gradient to each parameter group.",
          blocks: [
            {
              kind: "text",
              text: "Nine groups shaded from #6051CF to #B3AAF6, lightest at the top.",
            },
          ],
        },
        {
          title: "Session 10",
          date: "2026-12-10 02:51",
          meta: "Pi · 02:52",
          prompt: "Continue the previous session.",
          blocks: [
            { kind: "text", text: "Restored the last model state and the pending three bindings." },
          ],
        },
        {
          title: "Duplicate mask check",
          date: "2026-12-09 22:14",
          meta: "Pi · 22:15",
          prompt: "Check every mesh for duplicate masks.",
          blocks: [{ kind: "text", text: "3 duplicates found; none are bound to a deformer." }],
        },
        {
          title: "Safe export",
          date: "2026-12-08 09:03",
          meta: "Pi · 09:04",
          prompt: "Is it safe to export this model?",
          blocks: [
            { kind: "text", text: "Save is clean; the protected export will include a checksum." },
          ],
        },
      ],
    },
    modes: {
      read: "Read",
      write: "Write",
      readHint: "Read mode — project edits are blocked",
      writeHint: "Write mode — project edits are allowed",
    },
    approval: { auto: "Auto approve", ask: "Ask permissions", label: "Agent approvals" },
    quick: {
      label: "Quick commands",
      items: quickLabels.en.map((label, index) => ({ label, body: quickBody.en[index] })),
    },
    composer: {
      hint: "Ask about your model or describe an edit…",
      send: "Send",
      attach: "Attach files or images",
      agent: "Agent",
      model: "Model",
      sdk: "Target SDK",
      manageAgents: "Manage agents…",
      sdks: ["5.0", "5.3", "Auto"],
      models: demoModels,
    },
    status: {
      connected: "Connected (preview)",
      connecting: "Connecting to the agent…",
      connectingShort: "Connecting…",
      reconnect: "Reconnect",
      guide: "Guide",
    },
    tools: { running: "Running", done: "Done", wait: "Needs Write" },
    notice: "Demo window — messages are not sent.",
    settings: {
      title: "Agent Settings",
      agent: "Agent",
      detect: "Detect",
      detected: "Detected: C:\\Users\\<user>\\pi\\agent\\bin\\pi.cmd (version 1.10.0)",
      custom: "Custom agent command (advanced)",
      customHint: "An absolute executable path plus optional arguments.",
      install: "Install: https://pi.dev",
      proxy: "Proxy (optional)",
      proxyHint: "http://127.0.0.1:7897",
      signIn: "Sign in in terminal…",
      signOut: "Sign out",
      initial: "Initial prompt",
      initialValue:
        "You are an Agent assisting users with Live2D modeling. You can operate Live2D Cubism Editor through MCP.",
      preview: "Preview only — no agent is connected.",
      save: "Save settings",
      reconnect: "Reconnect",
      close: "Close settings",
    },
  },
  zh: {
    region: "Turboism ACP 界面预览",
    transcriptLabel: "对话记录",
    rail: { label: "对话轮次", jump: "跳转到第 {turn} 轮对话" },
    controls: {
      reload: "重新载入会话",
      settings: "打开 Agent 设置",
      minimize: "最小化",
      maximize: "最大化",
      restore: "还原",
      close: "关闭",
    },
    reopen: "重新打开 ACP 窗口",
    sessions: {
      label: "会话",
      listLabel: "演示会话",
      create: "新会话",
      items: [
        {
          title: "检查头部九轴",
          date: "2026-12-23 10:19",
          meta: "Pi · 10:19",
          prompt: "检查当前模型的头部九轴，还缺哪些绑定？",
          blocks: [
            { kind: "text", text: "先只读检查参数和变形器，切换到「写」之前不会写入项目。" },
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.model_objects.read",
                  detail: "512 个参数 · 96 个变形器",
                  state: "done",
                },
                { name: "turboism.render.pose_grid", detail: "九宫格预览已生成", state: "done" },
              ],
            },
            { kind: "text", text: "X/Y/Z 与 XY/XZ/YZ 已绑定，眼睑跟随还差 3 处。" },
            { kind: "prompt", text: "把这三处眼睑绑定补上。" },
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.parameter_bindings.write",
                  detail: "3 处眼睑绑定待写入",
                  state: "wait",
                },
              ],
            },
            { kind: "text", text: "切到「写」后我会绑定它们，撤销栈会保持完整。" },
          ],
        },
        {
          title: "蒙版导入流程",
          date: "2026-12-22 22:58",
          meta: "Pi · 22:58",
          prompt: "帮我为所有网格导入 PSD 剪贴蒙版。",
          blocks: [
            { kind: "text", text: "发现 3 组重复蒙版。一次导入关系可以保留 Cubism 的撤销栈。" },
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.authoring.masks.read",
                  detail: "发现 3 组重复蒙版",
                  state: "done",
                },
                {
                  name: "turboism.authoring.masks.write",
                  detail: "12 组关系待写入",
                  state: "wait",
                },
              ],
            },
            { kind: "text", text: "运行第二步之前需要先切到「写」。" },
          ],
        },
        {
          title: "总结我的偏好",
          date: "2026-12-16 15:38",
          meta: "Pi · 15:40",
          prompt: "从这个模型总结我的绑定偏好。",
          blocks: [
            { kind: "text", text: "已保存为默认偏好：" },
            {
              kind: "list",
              items: ["头部九轴预留 15° 余量", "头发与胸部使用多级物理", "参数文件夹按部位分组"],
            },
          ],
        },
        {
          title: "检查当前模型",
          date: "2026-12-17 10:51",
          meta: "Pi · 10:51",
          prompt: "当前你能对 Cubism 模型做什么？",
          blocks: [
            { kind: "text", text: "读取参数、变形器、纹理集和物理；只有开启「写」时才会修改。" },
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.documents.read",
                  detail: "当前模型 · stdio 桥接",
                  state: "done",
                },
                {
                  name: "turboism.atlas.plan",
                  detail: "排布方案 · 覆盖率 94.2% · 0 重叠",
                  state: "done",
                },
              ],
            },
            { kind: "text", text: "可以让我生成一组姿势预览，再一起检查结果。" },
          ],
        },
        {
          title: "现在效果怎么样",
          date: "2026-12-13 13:19",
          meta: "Pi · 13:22",
          prompt: "这个模型目前的效果怎么样？",
          blocks: [{ kind: "text", text: "轮廓在 60° 仍站得住，只有头发物理看起来偏硬。" }],
        },
        {
          title: "批量参数传递",
          date: "2026-12-12 12:08",
          meta: "Pi · 12:09",
          prompt: "把眼睛的参数复制到另外三个表情。",
          blocks: [
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.parameter_bindings.write",
                  detail: "3 个目标 · 18 个参数",
                  state: "done",
                },
              ],
            },
            { kind: "text", text: "已保留关联复制，没有覆盖已有的键。" },
          ],
        },
        {
          title: "参数组渐变色",
          date: "2026-12-11 01:28",
          meta: "Pi · 01:30",
          prompt: "给每个参数组应用渐变色。",
          blocks: [{ kind: "text", text: "九组从 #6051CF 渐变到 #B3AAF6，越靠上越浅。" }],
        },
        {
          title: "会话 10",
          date: "2026-12-10 02:51",
          meta: "Pi · 02:52",
          prompt: "继续上一个会话。",
          blocks: [{ kind: "text", text: "已恢复上次的模型状态和待处理的 3 个绑定。" }],
        },
        {
          title: "重复蒙版检查",
          date: "2026-12-09 22:14",
          meta: "Pi · 22:15",
          prompt: "检查所有网格是否有重复蒙版。",
          blocks: [{ kind: "text", text: "发现 3 组重复，均未绑定到变形器。" }],
        },
        {
          title: "安全导出",
          date: "2026-12-08 09:03",
          meta: "Pi · 09:04",
          prompt: "这个模型可以安全导出吗？",
          blocks: [{ kind: "text", text: "存档干净，受保护导出会附带校验和。" }],
        },
      ],
    },
    modes: {
      read: "读",
      write: "写",
      readHint: "只读模式 — 阻止写入项目",
      writeHint: "写入模式 — 允许修改项目",
    },
    approval: { auto: "自动允许", ask: "询问权限", label: "Agent 权限" },
    quick: {
      label: "快捷指令",
      items: quickLabels.zh.map((label, index) => ({ label, body: quickBody.zh[index] })),
    },
    composer: {
      hint: "问问模型细节，或描述你想要的变形…",
      send: "发送",
      attach: "添加文件或图片",
      agent: "智能体",
      model: "模型",
      sdk: "目标 SDK",
      manageAgents: "管理智能体…",
      sdks: ["5.0", "5.3", "自动"],
      models: demoModels,
    },
    status: {
      connected: "已连接（界面示意）",
      connecting: "正在连接 Agent…",
      connectingShort: "连接中…",
      reconnect: "重新连接",
      guide: "新手教程",
    },
    tools: { running: "运行中", done: "完成", wait: "等待写入" },
    notice: "这是界面演示，不会发送消息。",
    settings: {
      title: "Agent 设置",
      agent: "智能体",
      detect: "检测",
      detected: "已检测到：C:\\Users\\<user>\\pi\\agent\\bin\\pi.cmd（版本 1.10.0）",
      custom: "自定义 Agent 命令（高级）",
      customHint: "绝对可执行路径，可附加可选参数。",
      install: "安装：https://pi.dev",
      proxy: "代理（可选）",
      proxyHint: "http://127.0.0.1:7897",
      signIn: "在终端中登录…",
      signOut: "退出登录",
      initial: "初始提示词",
      initialValue:
        "你是一个协助用户进行 Live2D 建模的 Agent，可以通过 MCP 操作 Live2D Cubism Editor。",
      preview: "仅界面预览 — 未连接任何 Agent。",
      save: "保存设置",
      reconnect: "重新连接",
      close: "关闭设置",
    },
  },
  ja: {
    region: "Turboism ACP インターフェースプレビュー",
    transcriptLabel: "会話ログ",
    rail: { label: "会話のターン", jump: "{turn} 番目のターンへ移動" },
    controls: {
      reload: "会話を再読み込み",
      settings: "エージェント設定を開く",
      minimize: "最小化",
      maximize: "最大化",
      restore: "元に戻す",
      close: "閉じる",
    },
    reopen: "ACP ウィンドウを開き直す",
    sessions: {
      label: "セッション",
      listLabel: "デモセッション",
      create: "新しいセッション",
      items: [
        {
          title: "頭部九軸の確認",
          date: "2026-12-23 10:19",
          meta: "Pi · 10:19",
          prompt: "頭部九軸の設定を確認して、足りないものを教えて。",
          blocks: [
            {
              kind: "text",
              text: "まずパラメーターとデフォーマーを読み取ります。書き込みに切り替えるまで変更しません。",
            },
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.model_objects.read",
                  detail: "512 パラメータ · 96 デフォーマー",
                  state: "done",
                },
                { name: "turboism.render.pose_grid", detail: "9分割プレビュー完成", state: "done" },
              ],
            },
            {
              kind: "text",
              text: "X/Y/Z と XY/XZ/YZ は接続済み。まぶたの追従が3か所残っています。",
            },
            { kind: "prompt", text: "まぶたの追従3か所を追加して。" },
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.parameter_bindings.write",
                  detail: "まぶたの追従3か所を書き込み待ち",
                  state: "wait",
                },
              ],
            },
            { kind: "text", text: "書き込みに切り替えれば接続します。Undo 履歴は保持されます。" },
          ],
        },
        {
          title: "マスクの取り込み",
          date: "2026-12-22 22:58",
          meta: "Pi · 22:58",
          prompt: "すべてのメッシュに PSD クリッピングマスクを読み込んで。",
          blocks: [
            {
              kind: "text",
              text: "重複マスクが3組あります。関係をまとめて読み込めば Undo 履歴を保てます。",
            },
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.authoring.masks.read",
                  detail: "重複マスク 3 組",
                  state: "done",
                },
                {
                  name: "turboism.authoring.masks.write",
                  detail: "12 組を書き込み待ち",
                  state: "wait",
                },
              ],
            },
            { kind: "text", text: "2つ目のステップの前に「書き込み」へ切り替えてください。" },
          ],
        },
        {
          title: "好みをまとめる",
          date: "2026-12-16 15:38",
          meta: "Pi · 15:40",
          prompt: "このモデルから自分のリギングの好みをまとめて。",
          blocks: [
            { kind: "text", text: "既定のプロファイルとして保存しました：" },
            {
              kind: "list",
              items: [
                "頭部九軸は 15° の余白を確保",
                "髪と胸は多段物理",
                "パラメーターフォルダーは部位ごとに分類",
              ],
            },
          ],
        },
        {
          title: "現在のモデルを確認",
          date: "2026-12-17 10:51",
          meta: "Pi · 10:51",
          prompt: "今の Cubism モデルに対して何ができる？",
          blocks: [
            {
              kind: "text",
              text: "パラメーター、デフォーマー、テクスチャ、物理を読み取り、「書き込み」中のみ編集します。",
            },
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.documents.read",
                  detail: "現在のモデル · stdio ブリッジ",
                  state: "done",
                },
                {
                  name: "turboism.atlas.plan",
                  detail: "配置案 · カバー率 94.2% · 重複なし",
                  state: "done",
                },
              ],
            },
            { kind: "text", text: "ポーズプレビューを頼んで、結果を一緒に確認できます。" },
          ],
        },
        {
          title: "仕上がりはどう？",
          date: "2026-12-13 13:19",
          meta: "Pi · 13:22",
          prompt: "今の仕上がりはどう見える？",
          blocks: [
            {
              kind: "text",
              text: "シルエットは60°でも保っています。硬く見えるのは髪の物理だけです。",
            },
          ],
        },
        {
          title: "パラメータ一括転送",
          date: "2026-12-12 12:08",
          meta: "Pi · 12:09",
          prompt: "目のパラメータを残り3つの表情にコピーして。",
          blocks: [
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.parameter_bindings.write",
                  detail: "3件 · 18パラメータ",
                  state: "done",
                },
              ],
            },
            { kind: "text", text: "リンクを保ったままコピーし、既存のキーは上書きしていません。" },
          ],
        },
        {
          title: "パラメータグループの色",
          date: "2026-12-11 01:28",
          meta: "Pi · 01:30",
          prompt: "各パラメータグループにグラデーションを適用して。",
          blocks: [{ kind: "text", text: "9グループを #6051CF から #B3AAF6 へ、上ほど淡く。" }],
        },
        {
          title: "セッション 10",
          date: "2026-12-10 02:51",
          meta: "Pi · 02:52",
          prompt: "前回のセッションを続けて。",
          blocks: [
            { kind: "text", text: "前回のモデル状態と保留中の3つのバインドを復元しました。" },
          ],
        },
        {
          title: "重複マスクの確認",
          date: "2026-12-09 22:14",
          meta: "Pi · 22:15",
          prompt: "すべてのメッシュで重複マスクを確認して。",
          blocks: [{ kind: "text", text: "重複が3組。デフォーマーには未接続です。" }],
        },
        {
          title: "安全な書き出し",
          date: "2026-12-08 09:03",
          meta: "Pi · 09:04",
          prompt: "このモデルは安全に書き出せる？",
          blocks: [
            {
              kind: "text",
              text: "保存状態は正常です。保護付き書き出しにはチェックサムが付きます。",
            },
          ],
        },
      ],
    },
    modes: {
      read: "読取",
      write: "書込",
      readHint: "読み取りモード — プロジェクトの編集をブロック",
      writeHint: "書き込みモード — プロジェクトの編集を許可",
    },
    approval: { auto: "自動許可", ask: "毎回確認", label: "エージェントの権限" },
    quick: {
      label: "クイック指令",
      items: quickLabels.ja.map((label, index) => ({ label, body: quickBody.ja[index] })),
    },
    composer: {
      hint: "モデルの質問や変形の希望を入力…",
      send: "送信",
      attach: "ファイルや画像を添付",
      agent: "エージェント",
      model: "モデル",
      sdk: "ターゲット SDK",
      manageAgents: "エージェントを管理…",
      sdks: ["5.0", "5.3", "自動"],
      models: demoModels,
    },
    status: {
      connected: "接続済み（プレビュー）",
      connecting: "エージェントに接続中…",
      connectingShort: "接続中…",
      reconnect: "再接続",
      guide: "ガイド",
    },
    tools: { running: "実行中", done: "完了", wait: "書込待ち" },
    notice: "デモ画面です。メッセージは送信されません。",
    settings: {
      title: "エージェント設定",
      agent: "エージェント",
      detect: "検出",
      detected: "検出済み: C:\\Users\\<user>\\pi\\agent\\bin\\pi.cmd（バージョン 1.10.0）",
      custom: "カスタムエージェントコマンド（上級者向け）",
      customHint: "絶対パスの実行ファイルと任意の引数。",
      install: "インストール: https://pi.dev",
      proxy: "プロキシ（任意）",
      proxyHint: "http://127.0.0.1:7897",
      signIn: "ターミナルでサインイン…",
      signOut: "サインアウト",
      initial: "初期プロンプト",
      initialValue:
        "あなたはユーザーの Live2D モデリングを支援するエージェントです。MCP を通じて Live2D Cubism Editor を操作できます。",
      preview: "プレビューのみ — エージェントには接続していません。",
      save: "設定を保存",
      reconnect: "再接続",
      close: "設定を閉じる",
    },
  },
  ko: {
    region: "Turboism ACP 인터페이스 미리보기",
    transcriptLabel: "대화 기록",
    rail: { label: "대화 턴", jump: "{turn}번째 턴으로 이동" },
    controls: {
      reload: "대화 새로고침",
      settings: "에이전트 설정 열기",
      minimize: "최소화",
      maximize: "최대화",
      restore: "복원",
      close: "닫기",
    },
    reopen: "ACP 창 다시 열기",
    sessions: {
      label: "세션",
      listLabel: "데모 세션",
      create: "새 세션",
      items: [
        {
          title: "머리 9축 확인",
          date: "2026-12-23 10:19",
          meta: "Pi · 10:19",
          prompt: "머리 9축 설정을 확인하고 빠진 부분을 알려 줘.",
          blocks: [
            {
              kind: "text",
              text: "먼저 파라미터와 디포머를 읽습니다. 쓰기로 전환하기 전에는 아무것도 변경하지 않습니다.",
            },
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.model_objects.read",
                  detail: "파라미터 512개 · 디포머 96개",
                  state: "done",
                },
                {
                  name: "turboism.render.pose_grid",
                  detail: "9분할 미리보기 생성됨",
                  state: "done",
                },
              ],
            },
            {
              kind: "text",
              text: "X/Y/Z와 XY/XZ/YZ는 연결되었습니다. 눈꺼풀 추종이 3곳 남았습니다.",
            },
            { kind: "prompt", text: "눈꺼풀 추종 3곳을 추가해 줘." },
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.parameter_bindings.write",
                  detail: "눈꺼풀 추종 3곳 기록 대기",
                  state: "wait",
                },
              ],
            },
            {
              kind: "text",
              text: "쓰기로 전환하면 연결하겠습니다. Cubism 실행 취소 기록은 유지됩니다.",
            },
          ],
        },
        {
          title: "마스크 가져오기",
          date: "2026-12-22 22:58",
          meta: "Pi · 22:58",
          prompt: "모든 메시에 PSD 클리핑 마스크를 가져와 줘.",
          blocks: [
            {
              kind: "text",
              text: "중복 마스크가 3쌍 있습니다. 관계를 한 번에 가져오면 Cubism 실행 취소 기록이 유지됩니다.",
            },
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.authoring.masks.read",
                  detail: "중복 마스크 3쌍 발견",
                  state: "done",
                },
                {
                  name: "turboism.authoring.masks.write",
                  detail: "12개 그룹 기록 대기",
                  state: "wait",
                },
              ],
            },
            { kind: "text", text: "두 번째 단계를 실행하려면 쓰기로 전환해야 합니다." },
          ],
        },
        {
          title: "내 취향 정리",
          date: "2026-12-16 15:38",
          meta: "Pi · 15:40",
          prompt: "이 모델에서 내 리깅 취향을 정리해 줘.",
          blocks: [
            { kind: "text", text: "기본 프로필로 저장했습니다:" },
            {
              kind: "list",
              items: [
                "머리 9축은 15° 여유 유지",
                "머리카락과 가슴은 다단계 물리",
                "파라미터 폴더는 부위별로 그룹화",
              ],
            },
          ],
        },
        {
          title: "현재 모델 확인",
          date: "2026-12-17 10:51",
          meta: "Pi · 10:51",
          prompt: "현재 Cubism 모델로 무엇을 할 수 있어?",
          blocks: [
            {
              kind: "text",
              text: "파라미터, 디포머, 텍스처, 물리를 읽고 쓰기가 켜져 있을 때만 수정합니다.",
            },
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.documents.read",
                  detail: "현재 모델 · stdio 브리지",
                  state: "done",
                },
                {
                  name: "turboism.atlas.plan",
                  detail: "배치 계획 · 커버리지 94.2% · 겹침 0",
                  state: "done",
                },
              ],
            },
            { kind: "text", text: "포즈 미리보기를 요청하고 결과를 함께 확인할 수 있습니다." },
          ],
        },
        {
          title: "결과가 어때?",
          date: "2026-12-13 13:19",
          meta: "Pi · 13:22",
          prompt: "지금 결과가 어떻게 보여?",
          blocks: [
            {
              kind: "text",
              text: "실루엣은 60°에서도 유지됩니다. 머리카락 물리만 뻣뻣해 보입니다.",
            },
          ],
        },
        {
          title: "파라미터 일괄 전달",
          date: "2026-12-12 12:08",
          meta: "Pi · 12:09",
          prompt: "눈 파라미터를 나머지 세 표정에 복사해 줘.",
          blocks: [
            {
              kind: "tools",
              items: [
                {
                  name: "turboism.parameter_bindings.write",
                  detail: "3개 대상 · 18개 파라미터",
                  state: "done",
                },
              ],
            },
            { kind: "text", text: "연결을 유지한 채 복사했고 기존 키는 덮어쓰지 않았습니다." },
          ],
        },
        {
          title: "파라미터 그룹 색상",
          date: "2026-12-11 01:28",
          meta: "Pi · 01:30",
          prompt: "각 파라미터 그룹에 그라데이션을 적용해 줘.",
          blocks: [
            { kind: "text", text: "9개 그룹을 #6051CF에서 #B3AAF6으로, 위쪽일수록 연하게." },
          ],
        },
        {
          title: "세션 10",
          date: "2026-12-10 02:51",
          meta: "Pi · 02:52",
          prompt: "이전 세션을 이어서 진행해 줘.",
          blocks: [
            { kind: "text", text: "이전 모델 상태와 대기 중이던 바인딩 3개를 복원했습니다." },
          ],
        },
        {
          title: "중복 마스크 검사",
          date: "2026-12-09 22:14",
          meta: "Pi · 22:15",
          prompt: "모든 메시의 중복 마스크를 확인해 줘.",
          blocks: [
            { kind: "text", text: "중복 3쌍을 찾았습니다. 모두 디포머에 연결되지 않았습니다." },
          ],
        },
        {
          title: "안전한 내보내기",
          date: "2026-12-08 09:03",
          meta: "Pi · 09:04",
          prompt: "이 모델을 안전하게 내보낼 수 있어?",
          blocks: [
            {
              kind: "text",
              text: "저장 상태는 정상입니다. 보호된 내보내기에는 체크섬이 포함됩니다.",
            },
          ],
        },
      ],
    },
    modes: {
      read: "읽기",
      write: "쓰기",
      readHint: "읽기 모드 — 프로젝트 편집 차단",
      writeHint: "쓰기 모드 — 프로젝트 편집 허용",
    },
    approval: { auto: "자동 허용", ask: "권한 확인", label: "에이전트 권한" },
    quick: {
      label: "빠른 명령",
      items: quickLabels.ko.map((label, index) => ({ label, body: quickBody.ko[index] })),
    },
    composer: {
      hint: "모델에 대해 질문하거나 원하는 변형을 설명하세요…",
      send: "보내기",
      attach: "파일이나 이미지 첨부",
      agent: "에이전트",
      model: "모델",
      sdk: "대상 SDK",
      manageAgents: "에이전트 관리…",
      sdks: ["5.0", "5.3", "자동"],
      models: demoModels,
    },
    status: {
      connected: "연결됨 (미리보기)",
      connecting: "에이전트에 연결 중…",
      connectingShort: "연결 중…",
      reconnect: "다시 연결",
      guide: "가이드",
    },
    tools: { running: "실행 중", done: "완료", wait: "쓰기 대기" },
    notice: "데모 화면입니다. 메시지는 전송되지 않습니다.",
    settings: {
      title: "에이전트 설정",
      agent: "에이전트",
      detect: "감지",
      detected: "감지됨: C:\\Users\\<user>\\pi\\agent\\bin\\pi.cmd (버전 1.10.0)",
      custom: "사용자 지정 에이전트 명령 (고급)",
      customHint: "절대 실행 경로와 선택적 인수.",
      install: "설치: https://pi.dev",
      proxy: "프록시 (선택 사항)",
      proxyHint: "http://127.0.0.1:7897",
      signIn: "터미널에서 로그인…",
      signOut: "로그아웃",
      initial: "초기 프롬프트",
      initialValue:
        "당신은 사용자의 Live2D 모델링을 돕는 에이전트입니다. MCP를 통해 Live2D Cubism Editor를 조작할 수 있습니다.",
      preview: "미리보기 전용 — 에이전트에 연결되지 않았습니다.",
      save: "설정 저장",
      reconnect: "다시 연결",
      close: "설정 닫기",
    },
  },
};
