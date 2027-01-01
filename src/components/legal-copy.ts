import type { Language } from "@/lib/i18n";

export type LegalSegment =
  | string
  | { type: "strong"; text: string }
  | { type: "code"; text: string }
  | { type: "link"; label: string; href: string; external?: boolean };

export type LegalBlock =
  { kind: "p"; segments: LegalSegment[] } | { kind: "ul"; items: LegalSegment[][] };

export type LegalSection = { heading: string; blocks: LegalBlock[] };

export type LegalDocument = {
  eyebrow: string;
  title: { primary: string; accent: string };
  lead: string;
  updated: string;
  sections: LegalSection[];
};

export type LegalText = {
  footer: { label: string; privacy: string; terms: string };
  actions: { home: string; plugins: string; privacy: string; terms: string };
  privacy: LegalDocument;
  terms: LegalDocument;
};

export const LEGAL_REPOSITORY_URL = "https://github.com/turboism/turboism-plugin-directory";
export const LEGAL_ISSUES_URL = `${LEGAL_REPOSITORY_URL}/issues`;
export const LEGAL_EMAIL = "raintrap341@gmail.com";

const repositoryLink = (label = "turboism/turboism-plugin-directory"): LegalSegment => ({
  type: "link",
  label,
  href: LEGAL_REPOSITORY_URL,
  external: true,
});
const issuesLink: LegalSegment = {
  type: "link",
  label: "GitHub Issues",
  href: LEGAL_ISSUES_URL,
  external: true,
};
const contactLink = (label = LEGAL_EMAIL): LegalSegment => ({
  type: "link",
  label,
  href: `mailto:${LEGAL_EMAIL}`,
});

export const legalCopy: Record<Language, LegalText> = {
  en: {
    footer: { label: "Legal", privacy: "Privacy", terms: "Terms" },
    actions: {
      home: "← Home",
      plugins: "Plugin Directory →",
      privacy: "Privacy Policy",
      terms: "Terms of Service",
    },
    privacy: {
      eyebrow: "LEGAL · PRIVACY POLICY",
      title: { primary: "Privacy", accent: "Policy" },
      lead: "Turboism (turboism.dev) & Turboism Plugin Directory (turboism.dev/plugins)",
      updated: "Last updated: December 31, 2026",
      sections: [
        {
          heading: "1. Information We Collect",
          blocks: [
            {
              kind: "p",
              segments: [
                "Browsing ",
                { type: "strong", text: "turboism.dev" },
                " and viewing plugins on ",
                { type: "strong", text: "turboism.dev/plugins" },
                " does not require an account or sign-in.",
              ],
            },
            {
              kind: "p",
              segments: [
                "When you sign in to submit or manage plugins on the Turboism Plugin Directory, we request only the minimum identity profile required to authenticate your account:",
              ],
            },
            {
              kind: "ul",
              items: [
                [
                  { type: "strong", text: "GitHub OAuth" },
                  ": public user ID, username, display name, and avatar URL (plus repository metadata when importing directly from a GitHub Release).",
                ],
                [
                  { type: "strong", text: "Discord OAuth2" },
                  " (scope: ",
                  { type: "code", text: "identify" },
                  "): user ID, username, and avatar URL. We do not request your email address, servers, or messages.",
                ],
                [
                  { type: "strong", text: "Google OAuth2" },
                  " (scopes: ",
                  { type: "code", text: "openid profile" },
                  "): unique account subject ID, display name, and profile picture URL. We do not request your email address, contacts, Drive files, or calendar.",
                ],
              ],
            },
          ],
        },
        {
          heading: "2. Cookies & Session Storage",
          blocks: [
            {
              kind: "p",
              segments: ["We use strictly functional first-party cookies and browser storage:"],
            },
            {
              kind: "ul",
              items: [
                [
                  { type: "code", text: "turboism_plugin_session" },
                  ": a 7-day, HTTP-only, signed session cookie used to keep you signed in across ",
                  { type: "strong", text: "turboism.dev" },
                  " and ",
                  { type: "strong", text: "turboism.dev/plugins" },
                  ".",
                ],
                [
                  { type: "code", text: "turboism_plugin_oauth_flow" },
                  ": a 10-minute OAuth PKCE/state cookie scoped to ",
                  { type: "code", text: "/plugins" },
                  " to protect sign-in flows against CSRF attacks.",
                ],
                [
                  { type: "code", text: "tb_visitor_id" },
                  ": a 1-year random UUID visitor cookie issued when a signed-out visitor likes a plugin and read by metrics and download endpoints to deduplicate likes and downloads.",
                ],
                [
                  { type: "code", text: "turboism-language" },
                  ": a 1-year language preference cookie and ",
                  { type: "code", text: "localStorage" },
                  " key used on ",
                  { type: "strong", text: "turboism.dev" },
                  " to remember your chosen interface language.",
                ],
              ],
            },
            {
              kind: "p",
              segments: [
                "We do not use third-party advertising cookies or cross-site tracking pixels.",
              ],
            },
          ],
        },
        {
          heading: "3. Public Plugin Submissions",
          blocks: [
            {
              kind: "p",
              segments: [
                "Uploaded plugin packages (",
                { type: "code", text: ".jar" },
                " or ",
                { type: "code", text: ".zip" },
                "), descriptions, localization strings, categories, tags, author display names, and auto-assigned plugin slugs are published publicly in the ",
                repositoryLink(),
                " repository and served through the public catalog API. Do not include secrets, passwords, or private personal data in uploaded plugin archives or metadata.",
              ],
            },
          ],
        },
        {
          heading: "4. Data Sharing & Retention",
          blocks: [
            {
              kind: "p",
              segments: [
                "We do not sell or rent user data. You can sign out at any time to clear your session cookie. In addition to public repository submissions, the Turboism Plugin Directory persists the following records in Neon Postgres without automatic TTL expiration:",
              ],
            },
            {
              kind: "ul",
              items: [
                [
                  { type: "strong", text: "Like deduplication" },
                  " (",
                  { type: "code", text: "plugin_like_actors" },
                  "): stores mappings between plugins and signed-in user identifiers or hashed client/visitor identifiers to deduplicate likes.",
                ],
                [
                  { type: "strong", text: "Download deduplication" },
                  " (",
                  { type: "code", text: "plugin_download_actors" },
                  "): deduplicates downloads per plugin version using a signed-in user identifier, hashed client/visitor identifier, or—when no session, client ID, or visitor cookie is present—a one-way truncated SHA-256 hash (",
                  { type: "code", text: "n:<sha256Short>" },
                  ") derived from the request IP address and ",
                  { type: "code", text: "user-agent" },
                  " header rather than storing raw IP addresses.",
                ],
                [
                  { type: "strong", text: "Community reviews & maintainer replies" },
                  " (",
                  { type: "code", text: "plugin_reviews" },
                  ", ",
                  { type: "code", text: "plugin_review_replies" },
                  "): stores ratings, review text, replies, and author profile metadata (account ID, provider, username, display name, and avatar URL), which are publicly returned via ",
                  { type: "code", text: "GET /api/v2/reviews" },
                  ".",
                ],
                [
                  { type: "strong", text: "Ownership, visibility & audit logs" },
                  " (",
                  { type: "code", text: "plugin_visibility" },
                  ", ",
                  { type: "code", text: "store_audit_log" },
                  "): stores plugin ownership claims, visibility state, and operational audit records linking actions to actor identifiers.",
                ],
              ],
            },
          ],
        },
        {
          heading: "5. Deletion & Contact",
          blocks: [
            {
              kind: "p",
              segments: [
                "To request removal of a plugin listing, community reviews or replies, like deduplication records, or associated account metadata, email ",
                contactLink(),
                " or open an issue on ",
                issuesLink,
                ".",
              ],
            },
          ],
        },
      ],
    },
    terms: {
      eyebrow: "LEGAL · TERMS OF SERVICE",
      title: { primary: "Terms", accent: "of Service" },
      lead: "Turboism (turboism.dev) & Turboism Plugin Directory (turboism.dev/plugins)",
      updated: "Last updated: December 31, 2026",
      sections: [
        {
          heading: "1. Scope of Service",
          blocks: [
            {
              kind: "p",
              segments: [
                "These terms govern your use of the Turboism website (",
                { type: "strong", text: "turboism.dev" },
                ") and the Turboism Plugin Directory (",
                { type: "strong", text: "turboism.dev/plugins" },
                "), including plugin browsing, downloads, submissions, community ratings and reviews, maintainer replies, and publisher profile pages.",
              ],
            },
          ],
        },
        {
          heading: "2. Third-Party Plugins & Disclaimer",
          blocks: [
            {
              kind: "p",
              segments: [
                "Third-party plugins listed in the directory are uploaded by community authors and checked automatically by our App Bot during submission preflight, including basic package structure and manifest format validation as well as static capability-extraction scans via JVM bytecode analysis and Python AST analysis. Automated checks, listing, or automated merging do ",
                { type: "strong", text: "not" },
                " constitute a full security audit, official endorsement, or guarantee of compatibility or safety. You download and run third-party plugins at your own risk.",
              ],
            },
          ],
        },
        {
          heading: "3. Acceptable Use & Submissions",
          blocks: [
            {
              kind: "p",
              segments: [
                "When submitting a plugin, community review, or maintainer reply to the directory, you confirm that:",
              ],
            },
            {
              kind: "ul",
              items: [
                [
                  "You own or have the necessary license to distribute all code and assets in the package.",
                ],
                [
                  "The package does not contain malware, credential stealers, or deceptive behavior.",
                ],
                [
                  "Metadata accurately describes the plugin without impersonating Turboism or another author.",
                ],
                [
                  "Community reviews and maintainer replies reflect genuine feedback, contain no spam, harassment, or abusive content, and do not impersonate others.",
                ],
              ],
            },
          ],
        },
        {
          heading: "4. Moderation & Removal",
          blocks: [
            {
              kind: "p",
              segments: [
                "Maintainers reserve the right to hide, remove, delist, or restrict any submission, plugin listing, community review, or maintainer reply that violates these terms, applicable laws, intellectual property rights, or poses a security or abuse risk.",
              ],
            },
          ],
        },
        {
          heading: "5. No Warranty",
          blocks: [
            {
              kind: "p",
              segments: [
                "Turboism and its Plugin Directory are provided “as is” without warranties of any kind, whether express or implied. To the fullest extent permitted by law, maintainers are not liable for any damages arising from the use of this site or any listed plugin.",
              ],
            },
          ],
        },
        {
          heading: "6. Contact",
          blocks: [
            {
              kind: "p",
              segments: [
                "Questions regarding these terms may be sent to ",
                contactLink(),
                " or posted on ",
                issuesLink,
                ".",
              ],
            },
          ],
        },
      ],
    },
  },
  zh: {
    footer: { label: "法律条款", privacy: "隐私权政策", terms: "服务条款" },
    actions: {
      home: "← 返回首页",
      plugins: "插件目录 →",
      privacy: "隐私权政策",
      terms: "服务条款",
    },
    privacy: {
      eyebrow: "法律 · 隐私权政策",
      title: { primary: "隐私权", accent: "政策" },
      lead: "Turboism（turboism.dev）与 Turboism 插件目录（turboism.dev/plugins）",
      updated: "最后更新：2026 年 12 月 31 日",
      sections: [
        {
          heading: "1. 我们收集的信息",
          blocks: [
            {
              kind: "p",
              segments: [
                "浏览 ",
                { type: "strong", text: "turboism.dev" },
                " 以及在 ",
                { type: "strong", text: "turboism.dev/plugins" },
                " 查看插件，无需账号或登录。",
              ],
            },
            {
              kind: "p",
              segments: [
                "当你登录 Turboism 插件目录以提交或管理插件时，我们仅请求用于验证账号所需的最小身份资料：",
              ],
            },
            {
              kind: "ul",
              items: [
                [
                  { type: "strong", text: "GitHub OAuth" },
                  "：公开用户 ID、用户名、显示名称与头像 URL（直接从 GitHub Release 导入时还包括仓库元数据）。",
                ],
                [
                  { type: "strong", text: "Discord OAuth2" },
                  "（范围：",
                  { type: "code", text: "identify" },
                  "）：用户 ID、用户名与头像 URL。我们不会请求你的邮箱、服务器或消息。",
                ],
                [
                  { type: "strong", text: "Google OAuth2" },
                  "（范围：",
                  { type: "code", text: "openid profile" },
                  "）：账号唯一的 subject ID、显示名称与头像 URL。我们不会请求你的邮箱、通讯录、Drive 文件或日历。",
                ],
              ],
            },
          ],
        },
        {
          heading: "2. Cookie 与会话存储",
          blocks: [
            {
              kind: "p",
              segments: ["我们仅使用实现基本功能所需的第一方 Cookie 与浏览器本地存储："],
            },
            {
              kind: "ul",
              items: [
                [
                  { type: "code", text: "turboism_plugin_session" },
                  "：7 天期 HTTP-only 签名会话 Cookie，用于在 ",
                  { type: "strong", text: "turboism.dev" },
                  " 与 ",
                  { type: "strong", text: "turboism.dev/plugins" },
                  " 间维持登录状态。",
                ],
                [
                  { type: "code", text: "turboism_plugin_oauth_flow" },
                  "：作用域为 ",
                  { type: "code", text: "/plugins" },
                  " 的 10 分钟期 OAuth PKCE/state Cookie，用于保护登录流程免受 CSRF 攻击。",
                ],
                [
                  { type: "code", text: "tb_visitor_id" },
                  "：未登录访客点赞插件时签发的 1 年期随机 UUID 访客 Cookie，并由指标与下载接口读取以对点赞与下载进行去重。",
                ],
                [
                  { type: "code", text: "turboism-language" },
                  "：1 年期语言偏好 Cookie 与 ",
                  { type: "code", text: "localStorage" },
                  " 存储键，用于在 ",
                  { type: "strong", text: "turboism.dev" },
                  " 记住你选择的界面语言。",
                ],
              ],
            },
            {
              kind: "p",
              segments: ["我们不使用第三方广告 Cookie 或跨站追踪像素。"],
            },
          ],
        },
        {
          heading: "3. 公开的插件提交",
          blocks: [
            {
              kind: "p",
              segments: [
                "上传的插件包（",
                { type: "code", text: ".jar" },
                " 或 ",
                { type: "code", text: ".zip" },
                "）、简介、多语言文本、分类、标签、作者显示名称以及自动分配的插件 Slug 会公开发布在 ",
                repositoryLink(),
                " 仓库中，并通过公共目录 API 提供。请勿在上传的插件包或元数据中包含密钥、密码或私密个人信息。",
              ],
            },
          ],
        },
        {
          heading: "4. 数据共享与保留",
          blocks: [
            {
              kind: "p",
              segments: [
                "我们不会出售或出租用户数据。你随时可以退出登录以清除会话 Cookie。除公开仓库中的插件提交外，Turboism 插件目录还会在 Neon Postgres 中持久保存以下记录（当前无自动 TTL 过期清理）：",
              ],
            },
            {
              kind: "ul",
              items: [
                [
                  { type: "strong", text: "点赞去重记录" },
                  "（",
                  { type: "code", text: "plugin_like_actors" },
                  "）：保存插件与已登录用户标识或哈希后的客户端/访客标识之间的映射，用于对点赞去重。",
                ],
                [
                  { type: "strong", text: "下载去重记录" },
                  "（",
                  { type: "code", text: "plugin_download_actors" },
                  "）：按插件版本对下载主体去重，记录已登录用户标识、哈希后的客户端/访客标识；在缺少会话、客户端 ID 与访客 Cookie 时，使用基于请求 IP 地址与 ",
                  { type: "code", text: "user-agent" },
                  " 标头计算的单向截断 SHA-256 哈希（",
                  { type: "code", text: "n:<sha256Short>" },
                  "），不保存原始 IP 地址。",
                ],
                [
                  { type: "strong", text: "社区评价与维护者回复" },
                  "（",
                  { type: "code", text: "plugin_reviews" },
                  "、",
                  { type: "code", text: "plugin_review_replies" },
                  "）：保存评分、评价正文、回复内容以及作者资料（账号 ID、登录提供商、用户名、显示名称与头像 URL），并通过 ",
                  { type: "code", text: "GET /api/v2/reviews" },
                  " 公开返回。",
                ],
                [
                  { type: "strong", text: "所有权、可见性与操作审计记录" },
                  "（",
                  { type: "code", text: "plugin_visibility" },
                  "、",
                  { type: "code", text: "store_audit_log" },
                  "）：保存插件所有权归属、可见性状态以及关联操作主体标识的审计日志。",
                ],
              ],
            },
          ],
        },
        {
          heading: "5. 数据删除与联系方式",
          blocks: [
            {
              kind: "p",
              segments: [
                "如需移除插件记录、社区评价与回复、点赞去重记录或相关账号元数据，请发送邮件至 ",
                contactLink(),
                "，或在 ",
                issuesLink,
                " 提交请求。",
              ],
            },
          ],
        },
      ],
    },
    terms: {
      eyebrow: "法律 · 服务条款",
      title: { primary: "服务", accent: "条款" },
      lead: "Turboism（turboism.dev）与 Turboism 插件目录（turboism.dev/plugins）",
      updated: "最后更新：2026 年 12 月 31 日",
      sections: [
        {
          heading: "1. 服务范围",
          blocks: [
            {
              kind: "p",
              segments: [
                "本条款适用于你对 Turboism 主站（",
                { type: "strong", text: "turboism.dev" },
                "）及插件目录（",
                { type: "strong", text: "turboism.dev/plugins" },
                "）的使用，涵盖插件浏览、下载、提交、社区评分与评价、维护者回复以及发布者主页。",
              ],
            },
          ],
        },
        {
          heading: "2. 第三方插件与免责声明",
          blocks: [
            {
              kind: "p",
              segments: [
                "插件目录中的第三方插件由社区作者提交，App Bot 在提交预检阶段除了执行基础包结构与清单格式校验外，还会通过 JVM 字节码扫描与 Python AST 静态分析提取能力信息。自动化检查、上架或自动合并并",
                { type: "strong", text: "不" },
                "构成完整安全审计、官方背书或兼容性与安全性保证，下载与使用风险由用户自行承担。",
              ],
            },
          ],
        },
        {
          heading: "3. 使用规范与提交承诺",
          blocks: [
            {
              kind: "p",
              segments: ["向插件目录提交插件、社区评价或维护者回复时，你确认："],
            },
            {
              kind: "ul",
              items: [
                ["你拥有分发包内全部代码与资源的权利或必要许可。"],
                ["包内不含恶意软件、凭据窃取程序或任何欺骗行为。"],
                ["元数据真实描述插件，不冒充 Turboism 或其他作者。"],
                ["提交的评价与回复基于真实使用体验，不含垃圾信息、骚扰或辱骂内容，且不冒充他人。"],
              ],
            },
          ],
        },
        {
          heading: "4. 审核与下架",
          blocks: [
            {
              kind: "p",
              segments: [
                "维护者保留在发现违反本条款、适用法律、知识产权或存在安全与滥用风险时，隐藏、删除、下架或限制相关插件提交、插件记录、社区评价与维护者回复的权利。",
              ],
            },
          ],
        },
        {
          heading: "5. 无担保声明",
          blocks: [
            {
              kind: "p",
              segments: [
                "Turboism 及其插件目录按“现状”提供，不附带任何明示或默示担保。在法律允许的最大范围内，维护者不对因使用本网站或任何插件导致的损失承担责任。",
              ],
            },
          ],
        },
        {
          heading: "6. 联系方式",
          blocks: [
            {
              kind: "p",
              segments: [
                "如对本条款有任何疑问，请联系 ",
                contactLink(),
                " 或在 ",
                issuesLink,
                " 留言。",
              ],
            },
          ],
        },
      ],
    },
  },
  ja: {
    footer: { label: "法的情報", privacy: "プライバシーポリシー", terms: "利用規約" },
    actions: {
      home: "← ホーム",
      plugins: "プラグインディレクトリ →",
      privacy: "プライバシーポリシー",
      terms: "利用規約",
    },
    privacy: {
      eyebrow: "LEGAL · プライバシーポリシー",
      title: { primary: "プライバシー", accent: "ポリシー" },
      lead: "Turboism（turboism.dev）および Turboism プラグインディレクトリ（turboism.dev/plugins）",
      updated: "最終更新：2026 年 12 月 31 日",
      sections: [
        {
          heading: "1. 収集する情報",
          blocks: [
            {
              kind: "p",
              segments: [
                { type: "strong", text: "turboism.dev" },
                " の閲覧や ",
                { type: "strong", text: "turboism.dev/plugins" },
                " でのプラグイン閲覧に、アカウントやサインインは不要です。",
              ],
            },
            {
              kind: "p",
              segments: [
                "Turboism プラグインディレクトリでプラグインを投稿・管理するためにサインインする際は、アカウントの認証に必要な最小限のプロフィール情報のみを要求します。",
              ],
            },
            {
              kind: "ul",
              items: [
                [
                  { type: "strong", text: "GitHub OAuth" },
                  "：公開ユーザー ID、ユーザー名、表示名、アバター URL（GitHub Release から直接インポートする場合はリポジトリのメタデータも含みます）。",
                ],
                [
                  { type: "strong", text: "Discord OAuth2" },
                  "（スコープ：",
                  { type: "code", text: "identify" },
                  "）：ユーザー ID、ユーザー名、アバター URL。メールアドレス、サーバー、メッセージは要求しません。",
                ],
                [
                  { type: "strong", text: "Google OAuth2" },
                  "（スコープ：",
                  { type: "code", text: "openid profile" },
                  "）：アカウント固有の subject ID、表示名、プロフィール画像の URL。メールアドレス、連絡先、Drive のファイル、カレンダーは要求しません。",
                ],
              ],
            },
          ],
        },
        {
          heading: "2. Cookie とセッションストレージ",
          blocks: [
            {
              kind: "p",
              segments: [
                "当サービスでは、基本機能の提供に必要なファーストパーティ Cookie とブラウザストレージのみを使用します。",
              ],
            },
            {
              kind: "ul",
              items: [
                [
                  { type: "code", text: "turboism_plugin_session" },
                  "：",
                  { type: "strong", text: "turboism.dev" },
                  " と ",
                  { type: "strong", text: "turboism.dev/plugins" },
                  " でログイン状態を維持するための、有効期間 7 日間の HTTP-only 署名付きセッション Cookie。",
                ],
                [
                  { type: "code", text: "turboism_plugin_oauth_flow" },
                  "：サインインフローを CSRF 攻撃から保護するための、",
                  { type: "code", text: "/plugins" },
                  " スコープ・有効期間 10 分間の OAuth PKCE/state Cookie。",
                ],
                [
                  { type: "code", text: "tb_visitor_id" },
                  "：未ログインの訪問者がプラグインに「いいね」をした際に発行され、メトリクスおよびダウンロード API がいいね・ダウンロードの重複排除のために参照する、有効期間 1 年間のランダム UUID 訪問者 Cookie。",
                ],
                [
                  { type: "code", text: "turboism-language" },
                  "：",
                  { type: "strong", text: "turboism.dev" },
                  " で選択した表示言語を記憶するための、有効期間 1 年間の言語設定 Cookie および ",
                  { type: "code", text: "localStorage" },
                  " キー。",
                ],
              ],
            },
            {
              kind: "p",
              segments: [
                "第三者配信の広告 Cookie やクロスサイトトラッキングピクセルは使用しません。",
              ],
            },
          ],
        },
        {
          heading: "3. 公開されるプラグイン投稿",
          blocks: [
            {
              kind: "p",
              segments: [
                "アップロードされたプラグインパッケージ（",
                { type: "code", text: ".jar" },
                " または ",
                { type: "code", text: ".zip" },
                "）、説明、ローカライズ文字列、カテゴリ、タグ、作者の表示名、自動割り当てのプラグイン slug は、",
                repositoryLink(),
                " リポジトリで公開され、公開カタログ API から配信されます。アップロードするプラグインのアーカイブやメタデータに、秘密情報、パスワード、個人の機微な情報を含めないでください。",
              ],
            },
          ],
        },
        {
          heading: "4. データの共有と保持",
          blocks: [
            {
              kind: "p",
              segments: [
                "ユーザーデータの販売や貸与は行いません。サインアウトすると、いつでもセッション Cookie を削除できます。公開リポジトリへのプラグイン投稿に加え、Turboism プラグインディレクトリは自動 TTL 期限切れなしで以下のレコードを Neon Postgres に永続保存します。",
              ],
            },
            {
              kind: "ul",
              items: [
                [
                  { type: "strong", text: "いいね重複排除レコード" },
                  "（",
                  { type: "code", text: "plugin_like_actors" },
                  "）：いいねの重複を防ぐため、プラグインとサインイン済みユーザー識別子またはハッシュ化されたクライアント／訪問者識別子の対応を保存します。",
                ],
                [
                  { type: "strong", text: "ダウンロード重複排除レコード" },
                  "（",
                  { type: "code", text: "plugin_download_actors" },
                  "）：プラグインバージョンごとにダウンロードを重複排除するため、サインイン済みユーザー識別子またはハッシュ化されたクライアント／訪問者識別子を保存します。セッション、クライアント ID、訪問者 Cookie のいずれもない場合は、生の IP アドレスを保存せず、リクエストの IP アドレスと ",
                  { type: "code", text: "user-agent" },
                  " ヘッダーから算出した一方向の短縮 SHA-256 ハッシュ（",
                  { type: "code", text: "n:<sha256Short>" },
                  "）を保存します。",
                ],
                [
                  { type: "strong", text: "コミュニティレビューとメンテナー返信" },
                  "（",
                  { type: "code", text: "plugin_reviews" },
                  "、",
                  { type: "code", text: "plugin_review_replies" },
                  "）：評価、レビュー本文、返信内容、および投稿者プロフィール情報（アカウント ID、プロバイダー、ユーザー名、表示名、アバター URL）を保存し、",
                  { type: "code", text: "GET /api/v2/reviews" },
                  " を通じて公開返却します。",
                ],
                [
                  { type: "strong", text: "所有権・公開状態・監査ログ" },
                  "（",
                  { type: "code", text: "plugin_visibility" },
                  "、",
                  { type: "code", text: "store_audit_log" },
                  "）：プラグインの所有権情報、表示／非表示状態、および操作主体識別子に紐づく運用監査ログを保存します。",
                ],
              ],
            },
          ],
        },
        {
          heading: "5. 削除とお問い合わせ",
          blocks: [
            {
              kind: "p",
              segments: [
                "プラグインの掲載、コミュニティレビューや返信、いいね重複排除レコード、または関連するアカウントメタデータの削除を希望する場合は、",
                contactLink(),
                " までメールを送るか、",
                issuesLink,
                " で issue を作成してください。",
              ],
            },
          ],
        },
      ],
    },
    terms: {
      eyebrow: "LEGAL · 利用規約",
      title: { primary: "利用", accent: "規約" },
      lead: "Turboism（turboism.dev）および Turboism プラグインディレクトリ（turboism.dev/plugins）",
      updated: "最終更新：2026 年 12 月 31 日",
      sections: [
        {
          heading: "1. サービスの範囲",
          blocks: [
            {
              kind: "p",
              segments: [
                "本規約は、Turboism のウェブサイト（",
                { type: "strong", text: "turboism.dev" },
                "）および Turboism プラグインディレクトリ（",
                { type: "strong", text: "turboism.dev/plugins" },
                "）の利用に適用されます。プラグインの閲覧、ダウンロード、投稿、コミュニティの評価・レビュー、メンテナーの返信、およびパブリッシャーページを含みます。",
              ],
            },
          ],
        },
        {
          heading: "2. サードパーティ製プラグインと免責",
          blocks: [
            {
              kind: "p",
              segments: [
                "ディレクトリに掲載されるサードパーティ製プラグインはコミュニティの作者がアップロードしたもので、App Bot は投稿プリフライトにおいて、基本的なパッケージ構造とマニフェスト形式の検証に加え、JVM バイトコード解析および Python AST 静的解析によるケイパビリティ抽出スキャンを自動実行します。自動チェック、掲載、または自動マージは、完全なセキュリティ監査、公式の推奨、互換性や安全性の保証を",
                { type: "strong", text: "意味しません" },
                "。サードパーティ製プラグインのダウンロードと実行は自己責任で行ってください。",
              ],
            },
          ],
        },
        {
          heading: "3. 利用規範と投稿の表明",
          blocks: [
            {
              kind: "p",
              segments: [
                "プラグイン、コミュニティレビュー、またはメンテナー返信をディレクトリに投稿する際、あなたは次のことを表明するものとします。",
              ],
            },
            {
              kind: "ul",
              items: [
                [
                  "パッケージ内のすべてのコードとアセットについて、配布する権利または必要なライセンスを有していること。",
                ],
                ["パッケージにマルウェア、認証情報の窃取、欺瞞的な挙動が含まれていないこと。"],
                [
                  "メタデータがプラグインを正確に説明しており、Turboism や他の作者を装っていないこと。",
                ],
                [
                  "コミュニティレビューおよびメンテナー返信が実際の利用に基づく誠実な内容であり、スパム、ハラスメント、攻撃的な表現、なりすましを含まないこと。",
                ],
              ],
            },
          ],
        },
        {
          heading: "4. モデレーションと削除",
          blocks: [
            {
              kind: "p",
              segments: [
                "メンテナーは、本規約、適用法、知的財産権に違反する、またはセキュリティ上もしくは悪用のリスクがある投稿、プラグインの掲載、コミュニティレビュー、およびメンテナー返信を、非表示・削除・非公開・制限する権利を留保します。",
              ],
            },
          ],
        },
        {
          heading: "5. 無保証",
          blocks: [
            {
              kind: "p",
              segments: [
                "Turboism とそのプラグインディレクトリは「現状のまま」提供され、明示・黙示を問わずいかなる保証も伴いません。法律で認められる最大限の範囲で、メンテナーは本サイトや掲載プラグインの利用に起因する損害について責任を負いません。",
              ],
            },
          ],
        },
        {
          heading: "6. お問い合わせ",
          blocks: [
            {
              kind: "p",
              segments: [
                "本規約に関するご質問は ",
                contactLink(),
                " までメールを送るか、",
                issuesLink,
                " に投稿してください。",
              ],
            },
          ],
        },
      ],
    },
  },
  ko: {
    footer: { label: "법적 고지", privacy: "개인정보 처리방침", terms: "이용약관" },
    actions: {
      home: "← 홈",
      plugins: "플러그인 디렉터리 →",
      privacy: "개인정보 처리방침",
      terms: "이용약관",
    },
    privacy: {
      eyebrow: "LEGAL · 개인정보 처리방침",
      title: { primary: "개인정보", accent: "처리방침" },
      lead: "Turboism(turboism.dev) 및 Turboism 플러그인 디렉터리(turboism.dev/plugins)",
      updated: "최종 업데이트: 2026년 12월 31일",
      sections: [
        {
          heading: "1. 수집하는 정보",
          blocks: [
            {
              kind: "p",
              segments: [
                { type: "strong", text: "turboism.dev" },
                "를 둘러보고 ",
                { type: "strong", text: "turboism.dev/plugins" },
                "에서 플러그인을 열람하는 데는 계정이나 로그인이 필요하지 않습니다.",
              ],
            },
            {
              kind: "p",
              segments: [
                "Turboism 플러그인 디렉터리에서 플러그인을 제출하거나 관리하기 위해 로그인할 때, 계정 인증에 필요한 최소한의 프로필 정보만 요청합니다.",
              ],
            },
            {
              kind: "ul",
              items: [
                [
                  { type: "strong", text: "GitHub OAuth" },
                  ": 공개 사용자 ID, 사용자 이름, 표시 이름, 아바타 URL(GitHub Release에서 직접 가져오는 경우 저장소 메타데이터 포함).",
                ],
                [
                  { type: "strong", text: "Discord OAuth2" },
                  "(범위: ",
                  { type: "code", text: "identify" },
                  "): 사용자 ID, 사용자 이름, 아바타 URL. 이메일 주소, 서버, 메시지는 요청하지 않습니다.",
                ],
                [
                  { type: "strong", text: "Google OAuth2" },
                  "(범위: ",
                  { type: "code", text: "openid profile" },
                  "): 계정 고유 subject ID, 표시 이름, 프로필 사진 URL. 이메일 주소, 연락처, Drive 파일, 캘린더는 요청하지 않습니다.",
                ],
              ],
            },
          ],
        },
        {
          heading: "2. 쿠키 및 세션 저장소",
          blocks: [
            {
              kind: "p",
              segments: ["기본 기능 제공에 꼭 필요한 자사 쿠키와 브라우저 저장소만 사용합니다."],
            },
            {
              kind: "ul",
              items: [
                [
                  { type: "code", text: "turboism_plugin_session" },
                  ": ",
                  { type: "strong", text: "turboism.dev" },
                  " 및 ",
                  { type: "strong", text: "turboism.dev/plugins" },
                  "에서 로그인 상태를 유지하기 위한 7일 만료 HTTP-only 서명 세션 쿠키.",
                ],
                [
                  { type: "code", text: "turboism_plugin_oauth_flow" },
                  ": 로그인 흐름을 CSRF 공격으로부터 보호하기 위한 ",
                  { type: "code", text: "/plugins" },
                  " 범위의 10분 만료 OAuth PKCE/state 쿠키.",
                ],
                [
                  { type: "code", text: "tb_visitor_id" },
                  ": 비로그인 방문자가 플러그인에 좋아요를 누를 때 발급되며, 메트릭 및 다운로드 API가 좋아요와 다운로드 중복을 제거하기 위해 읽는 1년 만료 무작위 UUID 방문자 쿠키.",
                ],
                [
                  { type: "code", text: "turboism-language" },
                  ": ",
                  { type: "strong", text: "turboism.dev" },
                  "에서 선택한 인터페이스 언어를 기억하기 위한 1년 만료 언어 설정 쿠키 및 ",
                  { type: "code", text: "localStorage" },
                  " 키.",
                ],
              ],
            },
            {
              kind: "p",
              segments: ["제3자 광고 쿠키나 교차 사이트 추적 픽셀은 사용하지 않습니다."],
            },
          ],
        },
        {
          heading: "3. 공개되는 플러그인 제출물",
          blocks: [
            {
              kind: "p",
              segments: [
                "업로드한 플러그인 패키지(",
                { type: "code", text: ".jar" },
                " 또는 ",
                { type: "code", text: ".zip" },
                "), 설명, 다국어 문자열, 카테고리, 태그, 작성자 표시 이름, 자동 할당된 플러그인 slug는 ",
                repositoryLink(),
                " 저장소에 공개되며 공개 카탈로그 API로 제공됩니다. 업로드하는 플러그인 아카이브나 메타데이터에 비밀, 비밀번호, 민감한 개인정보를 포함하지 마세요.",
              ],
            },
          ],
        },
        {
          heading: "4. 데이터 공유 및 보관",
          blocks: [
            {
              kind: "p",
              segments: [
                "사용자 데이터를 판매하거나 대여하지 않습니다. 언제든지 로그아웃하여 세션 쿠키를 지울 수 있습니다. 공개 저장소에 게시되는 플러그인 제출물 외에도, Turboism 플러그인 디렉터리는 자동 TTL 만료 없이 다음 기록을 Neon Postgres에 영구 보관합니다.",
              ],
            },
            {
              kind: "ul",
              items: [
                [
                  { type: "strong", text: "좋아요 중복 제거 기록" },
                  "(",
                  { type: "code", text: "plugin_like_actors" },
                  "): 좋아요 중복을 방지하기 위해 플러그인과 로그인 사용자 식별자 또는 해시된 클라이언트/방문자 식별자 매핑을 보관합니다.",
                ],
                [
                  { type: "strong", text: "다운로드 중복 제거 기록" },
                  "(",
                  { type: "code", text: "plugin_download_actors" },
                  "): 플러그인 버전별로 다운로드를 중복 제거하기 위해 로그인 사용자 식별자 또는 해시된 클라이언트/방문자 식별자를 보관합니다. 세션, 클라이언트 ID, 방문자 쿠키가 모두 없는 경우 원본 IP 주소를 저장하지 않고 요청 IP 주소와 ",
                  { type: "code", text: "user-agent" },
                  " 헤더에서 파생한 단방향 절단 SHA-256 해시(",
                  { type: "code", text: "n:<sha256Short>" },
                  ")만 보관합니다.",
                ],
                [
                  { type: "strong", text: "커뮤니티 리뷰 및 유지관리자 답글" },
                  "(",
                  { type: "code", text: "plugin_reviews" },
                  ", ",
                  { type: "code", text: "plugin_review_replies" },
                  "): 평점, 리뷰 본문, 답글 및 작성자 프로필 메타데이터(계정 ID, 로그인 제공자, 사용자 이름, 표시 이름, 아바타 URL)를 보관하며 ",
                  { type: "code", text: "GET /api/v2/reviews" },
                  "를 통해 공개 반환합니다.",
                ],
                [
                  { type: "strong", text: "소유권, 공개 상태 및 감사 로그" },
                  "(",
                  { type: "code", text: "plugin_visibility" },
                  ", ",
                  { type: "code", text: "store_audit_log" },
                  "): 플러그인 소유권 정보, 숨김/공개 상태 및 작업 주체 식별자와 연결된 운영 감사 기록을 보관합니다.",
                ],
              ],
            },
          ],
        },
        {
          heading: "5. 삭제 및 문의",
          blocks: [
            {
              kind: "p",
              segments: [
                "플러그인 등록, 커뮤니티 리뷰 및 답글, 좋아요 중복 제거 기록 또는 관련 계정 메타데이터의 삭제를 요청하려면 ",
                contactLink(),
                "으로 이메일을 보내거나 ",
                issuesLink,
                "에 이슈를 남겨 주세요.",
              ],
            },
          ],
        },
      ],
    },
    terms: {
      eyebrow: "LEGAL · 이용약관",
      title: { primary: "서비스", accent: "이용약관" },
      lead: "Turboism(turboism.dev) 및 Turboism 플러그인 디렉터리(turboism.dev/plugins)",
      updated: "최종 업데이트: 2026년 12월 31일",
      sections: [
        {
          heading: "1. 서비스 범위",
          blocks: [
            {
              kind: "p",
              segments: [
                "본 약관은 Turboism 웹사이트(",
                { type: "strong", text: "turboism.dev" },
                ")와 Turboism 플러그인 디렉터리(",
                { type: "strong", text: "turboism.dev/plugins" },
                ")의 이용에 적용되며, 플러그인 열람, 다운로드, 제출, 커뮤니티 평점 및 리뷰, 유지관리자 답글, 게시자 프로필 페이지를 포함합니다.",
              ],
            },
          ],
        },
        {
          heading: "2. 서드파티 플러그인 및 면책",
          blocks: [
            {
              kind: "p",
              segments: [
                "디렉터리에 등록된 서드파티 플러그인은 커뮤니티 작성자가 업로드한 것이며, App Bot은 제출 사전 검사(preflight) 단계에서 기본 패키지 구조 및 매니페스트 형식 검증과 함께 JVM 바이트코드 분석 및 Python AST 정적 분석을 통한 기능(capability) 추출 스캔을 자동 수행합니다. 자동 검사, 등록 또는 자동 병합은 완전한 보안 감사, 공식 보증, 호환성 또는 안전성 보장을 ",
                { type: "strong", text: "의미하지 않습니다" },
                ". 서드파티 플러그인의 다운로드와 실행은 사용자 본인의 책임입니다.",
              ],
            },
          ],
        },
        {
          heading: "3. 이용 규칙 및 제출 약속",
          blocks: [
            {
              kind: "p",
              segments: [
                "플러그인, 커뮤니티 리뷰 또는 유지관리자 답글을 디렉터리에 제출할 때 다음 사항을 확인하게 됩니다.",
              ],
            },
            {
              kind: "ul",
              items: [
                [
                  "패키지의 모든 코드와 애셋을 배포할 권리 또는 필요한 라이선스를 보유하고 있습니다.",
                ],
                ["패키지에 멀웨어, 자격 증명 탈취, 기만적인 동작이 포함되어 있지 않습니다."],
                [
                  "메타데이터가 Turboism이나 다른 작성자를 사칭하지 않고 플러그인을 정확히 설명합니다.",
                ],
                [
                  "커뮤니티 리뷰와 유지관리자 답글은 실제 경험에 기반하며 스팸, 괴롭힘, 욕설 또는 타인 사칭을 포함하지 않습니다.",
                ],
              ],
            },
          ],
        },
        {
          heading: "4. 검토 및 삭제",
          blocks: [
            {
              kind: "p",
              segments: [
                "유지관리자는 본 약관, 관련 법률, 지식재산권을 위반하거나 보안 또는 악용 위험이 있는 제출물, 플러그인 등록, 커뮤니티 리뷰 및 유지관리자 답글을 숨김, 삭제, 비공개 또는 제한할 권리를 보유합니다.",
              ],
            },
          ],
        },
        {
          heading: "5. 보증 없음",
          blocks: [
            {
              kind: "p",
              segments: [
                "Turboism과 플러그인 디렉터리는 명시적이든 묵시적이든 어떠한 보증도 없이 “있는 그대로” 제공됩니다. 법이 허용하는 최대 범위에서 유지관리자는 본 사이트나 등록된 플러그인의 사용으로 발생하는 손해에 대해 책임지지 않습니다.",
              ],
            },
          ],
        },
        {
          heading: "6. 문의",
          blocks: [
            {
              kind: "p",
              segments: [
                "본 약관에 대한 질문은 ",
                contactLink(),
                "으로 보내거나 ",
                issuesLink,
                "에 남겨 주세요.",
              ],
            },
          ],
        },
      ],
    },
  },
};
