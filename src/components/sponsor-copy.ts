import type { Language } from "@/lib/i18n";

export type SponsorPlatformId = "afdian" | "kofi" | "unifans";

export type SponsorFundingItem = {
  readonly index: string;
  readonly title: string;
  readonly description: string;
};

export type SponsorTierActionKind = "platforms" | "contact";

export type SponsorTier = {
  readonly id: "individual-once" | "individual-monthly" | "studio-enterprise";
  readonly badge: string;
  readonly name: string;
  readonly audience: string;
  readonly channelLabel: string;
  readonly channelValue: string;
  readonly description: string;
  readonly benefits: readonly string[];
  readonly ctaLabel: string;
  readonly actionKind: SponsorTierActionKind;
};

export type SponsorFaqItem = {
  readonly question: string;
  readonly answer: string;
};

export type SponsorCopy = {
  first: string;
  mark: string;
  end: string;
  body: string;
  button: string;
  kofi: string;
  unifans: string;
  githubStar: string;
  platforms: Record<SponsorPlatformId, { name: string; hint: string }>;
  other: string;
  contribute: string;
  supportersTitle: string;
  viewAllSupporters: string;
  funding: {
    title: string;
    summary: string;
    items: readonly SponsorFundingItem[];
  };
  tiers: {
    title: string;
    summary: string;
    noPaywall: string;
    items: readonly SponsorTier[];
  };
  faq: {
    title: string;
    items: readonly SponsorFaqItem[];
  };
};

export const sponsorCopy: Record<Language, SponsorCopy> = {
  ko: {
    first: "Turboism을",
    mark: "후원하기",
    end: "",
    body: "Turboism은 핵심 기능을 영구적으로 무료·오픈소스로 유지하는 독립 프로젝트입니다. 여러분의 후원은 Cubism 다중 버전 호환성 검증, 배포 인프라 유지, 지속적인 기능 개발에 직접 사용됩니다.",
    button: "Afdian에서 후원하기",
    kofi: "Ko-fi에서 후원하기",
    unifans: "Unifans에서 후원하기",
    githubStar: "GitHub Star로 지원하기",
    platforms: {
      afdian: { name: "Afdian", hint: "WeChat Pay · Alipay" },
      kofi: { name: "Ko-fi", hint: "PayPal · 카드 간편 후원" },
      unifans: { name: "Unifans", hint: "멤버십 · 일회성 후원" },
    },
    other: "금전 외의 방법으로도 함께할 수 있어요",
    contribute:
      "핵심 기능은 언제나 무료 오픈소스로 공개됩니다. GitHub Star, 버그 제보, 아이디어 공유와 코드 기여도 큰 힘이 됩니다.",
    supportersTitle: "Turboism을 후원해 주신 분들:",
    viewAllSupporters: "모두 보기",
    funding: {
      title: "후원금은 이렇게 사용됩니다",
      summary:
        "외부 투자나 기능 유료화 없이 프로젝트를 오래 유지하기 위해, 후원금은 개발과 운영에 꼭 필요한 세 영역에 집중 배분됩니다.",
      items: [
        {
          index: "01",
          title: "Cubism 다중 버전 호환성 테스트",
          description:
            "Live2D Cubism Editor의 주요 버전별 업데이트 대응, 회귀 검증 환경 유지 및 패치 안정성 테스트에 사용됩니다.",
        },
        {
          index: "02",
          title: "웹사이트 · 플러그인 · 업데이트 인프라",
          description:
            "공식 사이트, 플러그인 디렉터리, 문서 및 릴리스 배포 서버와 도메인 유지 비용을 충당합니다.",
        },
        {
          index: "03",
          title: "핵심 기능 및 문서 지속 개발",
          description:
            "네이티브 에디터 성능 최적화, 퍼스트파티 플러그인 확장, SDK 개선과 다국어 문서 정비에 투입됩니다.",
        },
      ],
    },
    tiers: {
      title: "후원 방식 및 커뮤니티 감사 안내",
      summary:
        "개인 창작자의 가벼운 응원부터 프로덕션 파이프라인에서 Turboism을 활용하는 스튜디오·기업의 지속 후원까지 상황에 맞게 선택할 수 있습니다.",
      noPaywall:
        "기능 페이월 없음: Turboism 프레임워크와 공식 플러그인의 모든 핵심 기능은 후원 여부와 관계없이 영구적으로 무료 오픈소스입니다.",
      items: [
        {
          id: "individual-once",
          badge: "개인 · 일회성",
          name: "일회성 응원",
          audience: "부담 없이 감사의 마음을 전하고 싶은 개인 창작자",
          channelLabel: "추천 플랫폼",
          channelValue: "Ko-fi · Afdian · Unifans",
          description: "정기 결제 없이 원하는 시점에 한 번 후원하여 개발을 응원할 수 있습니다.",
          benefits: [
            "/thanks 공개 후원자 명단 등재(선택 사항)",
            "별도 구독 관리 없이 간편하게 참여",
            "오픈소스 유지·보수 지속에 직접 기여",
          ],
          ctaLabel: "플랫폼 선택하기",
          actionKind: "platforms",
        },
        {
          id: "individual-monthly",
          badge: "개인 · 정기",
          name: "월간 정기 후원",
          audience: "꾸준한 업데이트와 안정적인 호환성을 응원하는 정기 사용자",
          channelLabel: "추천 플랫폼",
          channelValue: "Afdian · Unifans · Ko-fi",
          description:
            "매달 안정적인 개발 리소스를 확보해 Cubism 신규 버전 대응과 기능 개선 속도를 높이는 데 도움을 줍니다.",
          benefits: [
            "/thanks 공개 후원자 명단 지속 표기",
            "커뮤니티 피드백 및 로드맵 논의 우선 확인(비독점)",
            "언제든지 각 후원 플랫폼에서 자유롭게 변경·해지 가능",
          ],
          ctaLabel: "플랫폼 선택하기",
          actionKind: "platforms",
        },
        {
          id: "studio-enterprise",
          badge: "스튜디오 · 기업",
          name: "스튜디오 및 기업 후원",
          audience: "Live2D 스튜디오, VTuber 에이전시 및 제작 팀",
          channelLabel: "문의 채널",
          channelValue: "contact@turboism.dev",
          description:
            "제작 현장에서 Turboism에 의존하는 팀을 위한 상업적 후원 경로입니다. 브랜드 표기와 정산 절차를 함께 협의할 수 있습니다.",
          benefits: [
            "/thanks 페이지 및 공식 소개 영역에 스튜디오·기업 로고 및 링크 표기",
            "비독점 커뮤니티 우선 이슈 트리아지 및 도입 문의 안내",
            "이메일을 통한 팀 후원 협의 및 영수증·정산 안내",
          ],
          ctaLabel: "팀 후원 문의하기",
          actionKind: "contact",
        },
      ],
    },
    faq: {
      title: "자주 묻는 질문",
      items: [
        {
          question: "일회성 후원과 월간 정기 후원은 어떻게 다른가요?",
          answer:
            "일회성 후원은 한 번만 결제되어 별도 해지가 필요 없고, 월간 후원은 매월 정기적으로 프로젝트 운영을 뒷받침합니다. 두 방식 모두 기능 제한은 없으며, 정기 후원은 언제든 플랫폼에서 해지할 수 있습니다.",
        },
        {
          question: "/thanks 후원자 명단은 어떻게 업데이트되나요?",
          answer:
            "후원 플랫폼에 등록된 닉네임과 공개 프로필 링크를 기준으로 주기적으로 반영됩니다. 익명을 원하시거나 표기 수정을 원하시면 contact@turboism.dev로 알려 주세요.",
        },
        {
          question: "지역별로 어떤 결제 플랫폼을 선택하는 것이 좋나요?",
          answer:
            "WeChat Pay와 Alipay는 Afdian, PayPal과 해외 카드는 Ko-fi, 멤버십과 단발 후원을 함께 이용하려면 Unifans를 추천합니다.",
        },
        {
          question: "스튜디오나 기업 명의로 후원하려면 어떻게 연락하나요?",
          answer:
            "contact@turboism.dev로 팀 소개와 희망 후원 형태, 로고 표기 여부를 보내 주시면 확인 후 안내해 드립니다.",
        },
      ],
    },
  },
  zh: {
    first: "支持开源",
    mark: "持续进化",
    end: "",
    body: "Turboism 是独立维护的免费开源项目，致力于让 Live2D Cubism Editor 更高效、更自由。你的每一份赞助都将直接用于多版本兼容验证、基础设施运维与核心功能研发。",
    button: "通过爱发电支持",
    kofi: "通过 Ko-fi 支持",
    unifans: "通过引力圈支持",
    githubStar: "通过 GitHub Star 支持",
    platforms: {
      afdian: { name: "爱发电", hint: "微信 · 支付宝" },
      kofi: { name: "Ko-fi", hint: "PayPal" },
      unifans: { name: "引力圈", hint: "订阅 · 单次赞助" },
    },
    other: "不止一种支持方式",
    contribute:
      "Turboism 核心功能永久免费开源。即使暂时不方便赞助，点亮 GitHub Star、报告问题、分享想法或贡献代码同样珍贵。",
    supportersTitle: "这些人都支持过 Turboism:",
    viewAllSupporters: "查看所有",
    funding: {
      title: "资金用途拆解",
      summary:
        "项目保持独立运作、不设功能付费墙。所有赞助收入优先覆盖开发与分发的刚性成本，确保项目长期稳定迭代。",
      items: [
        {
          index: "01",
          title: "Cubism 多版本兼容测试与验证",
          description:
            "维护 Live2D Cubism Editor 各主流版本的兼容性测试与回归验证环境，保障新版本发布后及时适配与稳定运行。",
        },
        {
          index: "02",
          title: "官网、插件与更新基础设施维护",
          description:
            "承担官方网站、插件目录、文档站点、发布分发与自动更新服务所需的服务器、带宽及域名开销。",
        },
        {
          index: "03",
          title: "核心功能与文档持续研发",
          description:
            "支持原生编辑器性能优化、第一方实用插件迭代、插件 SDK 完善以及多语言开发文档的持续维护。",
        },
      ],
    },
    tiers: {
      title: "赞助档位与社区致谢",
      summary:
        "无论是一杯咖啡的单次鼓励，还是来自个人创作者与 Live2D 工作室的持续支持，都能帮助 Turboism 走得更远。",
      noPaywall:
        "无功能付费墙承诺：Turboism 框架及全部官方第一方插件的核心功能永久免费开源，赞助仅用于支持研发与社区致谢。",
      items: [
        {
          id: "individual-once",
          badge: "个人 · 单次",
          name: "个人单次支持",
          audience: "希望按自己节奏一次性表达感谢的个人创作者",
          channelLabel: "建议平台",
          channelValue: "爱发电 · Ko-fi · 引力圈",
          description: "无需订阅，随时以任意金额单次赞助，轻松支持项目日常维护。",
          benefits: [
            "列入 /thanks 公开支持者致谢名单（可自愿选择匿名）",
            "无持续扣费压力，随心支持",
            "直接助力开源工具长期免费维护",
          ],
          ctaLabel: "选择赞助平台",
          actionKind: "platforms",
        },
        {
          id: "individual-monthly",
          badge: "个人 · 月度",
          name: "个人月度支持",
          audience: "日常高频使用、希望项目持续稳定更新的创作者",
          channelLabel: "建议平台",
          channelValue: "爱发电 · 引力圈 · Ko-fi",
          description: "稳定的月度支持让开发者可以更从容地规划长期功能路线与 Cubism 版本适配。",
          benefits: [
            "持续展示于 /thanks 支持者致谢名单",
            "社区需求反馈与更新动态优先关注（非排他性权益）",
            "随时可在对应平台自由调整或取消订阅",
          ],
          ctaLabel: "选择赞助平台",
          actionKind: "platforms",
        },
        {
          id: "studio-enterprise",
          badge: "工作室 · 企业",
          name: "工作室与企业支持",
          audience: "在生产管线中使用 Turboism 的 Live2D 工作室、社团与企业团队",
          channelLabel: "对公联系",
          channelValue: "contact@turboism.dev",
          description:
            "面向希望以团队或商业主体名义支持开源生态的合作伙伴，提供合规的社区致谢展示与对接方式。",
          benefits: [
            "在 /thanks 致谢页提供工作室或企业标识与官网链接展示",
            "非排他性社区问题优先排查指引与使用对接",
            "支持通过邮件沟通赞助周期、合规凭证与团队展示信息",
          ],
          ctaLabel: "联系商业赞助",
          actionKind: "contact",
        },
      ],
    },
    faq: {
      title: "常见问答",
      items: [
        {
          question: "单次赞助和月度订阅有什么区别？",
          answer:
            "单次赞助只需支付一次、不会自动续费；月度订阅则按月持续支持项目，便于覆盖长期服务器与开发投入。两者都不影响软件功能权限，月度订阅可随时在原平台取消。",
        },
        {
          question: "/thanks 致谢名单如何更新？",
          answer:
            "我们会根据各平台赞助记录定期同步更新支持者昵称与公开主页链接。如希望保持匿名、更改展示名称或补充链接，可发送邮件至 contact@turboism.dev。",
        },
        {
          question: "不同地区应该如何选择支付方式？",
          answer:
            "中国大陆用户推荐使用爱发电（支持微信与支付宝）；海外用户可使用 Ko-fi（支持 PayPal）；如需灵活切换订阅与单次赞助，也可选择引力圈。",
        },
        {
          question: "工作室或企业如何联系发起赞助？",
          answer:
            "请直接发送邮件至 contact@turboism.dev，说明团队名称、期望赞助方式以及需要展示的标识与链接，我们会尽快回复对接细节。",
        },
      ],
    },
  },
  en: {
    first: "Support",
    mark: "Turboism",
    end: "",
    body: "Turboism is an independent, open-source project kept free at its core. Your sponsorship directly funds multi-version Cubism compatibility testing, update infrastructure, and ongoing engineering.",
    button: "Support on Afdian",
    kofi: "Support on Ko-fi",
    unifans: "Support on Unifans",
    githubStar: "Support via GitHub Star",
    platforms: {
      afdian: { name: "Afdian", hint: "WeChat Pay · Alipay" },
      kofi: { name: "Ko-fi", hint: "PayPal · Card · Tips" },
      unifans: { name: "Unifans", hint: "Memberships · Tips" },
    },
    other: "More than one way to help",
    contribute:
      "Core features stay free and open source forever. Starring on GitHub, reporting bugs, sharing ideas, or contributing code helps just as much.",
    supportersTitle: "People who have supported Turboism:",
    viewAllSupporters: "View all",
    funding: {
      title: "Where your support goes",
      summary:
        "Turboism operates independently with no feature paywalls. Sponsorship goes directly toward the recurring engineering and infrastructure costs that keep the project reliable.",
      items: [
        {
          index: "01",
          title: "Cubism Multi-Version Testing",
          description:
            "Maintaining verification environments across Live2D Cubism Editor releases so updates stay compatible and regressions are caught early.",
        },
        {
          index: "02",
          title: "Site, Plugins & Update Infrastructure",
          description:
            "Covering hosting, bandwidth, and domain costs for the website, plugin directory, documentation, and release update delivery.",
        },
        {
          index: "03",
          title: "Core Features & Documentation R&D",
          description:
            "Funding ongoing work on native editor performance, first-party plugins, the plugin SDK, and multilingual documentation.",
        },
      ],
    },
    tiers: {
      title: "Support tiers & recognition",
      summary:
        "Choose a one-time tip, a monthly contribution, or studio sponsorship—every tier sustains open-source development without gating software features.",
      noPaywall:
        "No feature paywalls: the Turboism framework and all official first-party plugins remain permanently free and open source for everyone.",
      items: [
        {
          id: "individual-once",
          badge: "Individual · One-time",
          name: "One-Time Tip",
          audience: "Creators who want to say thanks without a recurring plan",
          channelLabel: "Recommended platforms",
          channelValue: "Ko-fi · Afdian · Unifans",
          description:
            "Make a single contribution of any amount whenever Turboism saves you time in your rigging workflow.",
          benefits: [
            "Optional recognition on the public /thanks supporter roster",
            "No recurring billing or subscription management",
            "Directly supports independent open-source maintenance",
          ],
          ctaLabel: "Choose a platform",
          actionKind: "platforms",
        },
        {
          id: "individual-monthly",
          badge: "Individual · Monthly",
          name: "Monthly Supporter",
          audience: "Regular users backing predictable updates and long-term maintenance",
          channelLabel: "Recommended platforms",
          channelValue: "Afdian · Unifans · Ko-fi",
          description:
            "Recurring monthly backing makes it sustainable to test new Cubism releases and ship steady improvements.",
          benefits: [
            "Ongoing listing on the public /thanks supporter roster",
            "Non-exclusive community feedback visibility on upcoming priorities",
            "Adjust or cancel anytime directly on your chosen platform",
          ],
          ctaLabel: "Choose a platform",
          actionKind: "platforms",
        },
        {
          id: "studio-enterprise",
          badge: "Studio · Enterprise",
          name: "Studio & Enterprise",
          audience: "Live2D studios, VTuber agencies, and production teams",
          channelLabel: "Direct contact",
          channelValue: "contact@turboism.dev",
          description:
            "For studios relying on Turboism in production pipelines that want transparent organizational recognition and direct coordination.",
          benefits: [
            "Studio or company name, logo, and link recognition on /thanks",
            "Non-exclusive community triage guidance for team workflows",
            "Direct email coordination for invoicing details and brand listing",
          ],
          ctaLabel: "Contact for studio sponsorship",
          actionKind: "contact",
        },
      ],
    },
    faq: {
      title: "Frequently asked questions",
      items: [
        {
          question: "What is the difference between a one-time tip and a monthly membership?",
          answer:
            "A one-time tip is a single payment with no renewal, while a monthly membership provides predictable funding for hosting and ongoing updates. Neither unlocks paywalled features, and memberships can be canceled anytime on the platform.",
        },
        {
          question: "How is the /thanks supporter roster updated?",
          answer:
            "Supporter names and optional profile links are periodically synced from sponsorship platforms. If you prefer to stay anonymous or want to update your listing, email contact@turboism.dev.",
        },
        {
          question: "Which platform should I pick for my payment method?",
          answer:
            "Use Afdian for WeChat Pay and Alipay, Ko-fi for PayPal and international cards, or Unifans if you prefer flexible memberships and one-time tips.",
        },
        {
          question: "How can a studio or company sponsor Turboism?",
          answer:
            "Email contact@turboism.dev with your studio name, preferred sponsorship cadence, and any logo or link details you would like listed on /thanks.",
        },
      ],
    },
  },
  ja: {
    first: "Turboism を",
    mark: "支える",
    end: "",
    body: "Turboism はコア機能を永続的に無料・オープンソースで提供する独立プロジェクトです。いただいた支援は、Cubism 各バージョンの互換検証、配信インフラ維持、継続的な機能開発に直接充てられます。",
    button: "愛発電で支援する",
    kofi: "Ko-fi で支援する",
    unifans: "Unifans で支援する",
    githubStar: "GitHub Star で支援する",
    platforms: {
      afdian: { name: "愛発電", hint: "WeChat Pay · Alipay" },
      kofi: { name: "Ko-fi", hint: "PayPal · クレジットカード" },
      unifans: { name: "Unifans", hint: "メンバーシップ · 単発支援" },
    },
    other: "支援のかたちは、ひとつではありません",
    contribute:
      "コア機能は今後もずっと無料・オープンソースです。GitHub Star、不具合の報告、アイデアの共有やコードの貢献も大きな支えになります。",
    supportersTitle: "Turboism を支援してくださった方々:",
    viewAllSupporters: "すべて見る",
    funding: {
      title: "支援金の使い道",
      summary:
        "機能の有料制限を設けず独立して開発を続けるため、支援金はプロジェクトの信頼性を支える 3 つの領域に優先して充当されます。",
      items: [
        {
          index: "01",
          title: "Cubism 複数バージョンの互換検証",
          description:
            "Live2D Cubism Editor の各バージョンに対応した検証環境を維持し、アップデート時の互換性確認と回帰テストに活用します。",
        },
        {
          index: "02",
          title: "公式サイト・プラグイン・更新インフラ",
          description:
            "公式サイト、プラグインディレクトリ、ドキュメント、リリース配布と自動更新を支えるサーバー・帯域・ドメイン費用に充てます。",
        },
        {
          index: "03",
          title: "コア機能とドキュメントの継続開発",
          description:
            "ネイティブエディタの最適化、公式プラグインの拡充、プラグイン SDK の整備、多言語ドキュメントの更新を支えます。",
        },
      ],
    },
    tiers: {
      title: "支援スタイルとコミュニティ謝辞",
      summary:
        "個人クリエイターの単発・月額支援から、制作現場で Turboism を活用するスタジオ・企業まで、目的に合わせて支援できます。",
      noPaywall:
        "機能ペイウォールなし：Turboism 本体および公式プラグインのコア機能は、支援の有無にかかわらず永続的に無料・オープンソースです。",
      items: [
        {
          id: "individual-once",
          badge: "個人 · 単発",
          name: "単発サポート",
          audience: "定期課金なしで感謝の気持ちを伝えたい個人クリエイター",
          channelLabel: "おすすめプラットフォーム",
          channelValue: "Ko-fi · 愛発電 · Unifans",
          description: "サブスクリプション不要で、任意のタイミング・金額から気軽に支援できます。",
          benefits: [
            "公開サポーター一覧 /thanks への掲載（匿名希望も可）",
            "継続課金の管理不要で一度きりの支援が可能",
            "オープンソース開発の継続を直接サポート",
          ],
          ctaLabel: "プラットフォームを選ぶ",
          actionKind: "platforms",
        },
        {
          id: "individual-monthly",
          badge: "個人 · 月額",
          name: "月額サポーター",
          audience: "継続的なアップデートと安定した互換性維持を応援するユーザー",
          channelLabel: "おすすめプラットフォーム",
          channelValue: "愛発電 · Unifans · Ko-fi",
          description:
            "安定した月額支援により、新しい Cubism バージョンへの追従や長期的な機能改善を計画的に進められます。",
          benefits: [
            "公開サポーター一覧 /thanks への継続掲載",
            "コミュニティからの要望・ロードマップ議論の優先確認（非排他的）",
            "各プラットフォームからいつでも変更・解約可能",
          ],
          ctaLabel: "プラットフォームを選ぶ",
          actionKind: "platforms",
        },
        {
          id: "studio-enterprise",
          badge: "スタジオ · 企業",
          name: "スタジオ・企業スポンサー",
          audience: "Live2D スタジオ、VTuber 事務所、制作チーム",
          channelLabel: "お問い合わせ窓口",
          channelValue: "contact@turboism.dev",
          description:
            "制作パイプラインで Turboism を利用するチーム向けのスポンサー枠です。ロゴ掲載や手続きについて直接ご相談いただけます。",
          benefits: [
            "/thanks ページでのスタジオ・企業ロゴおよびリンク掲載",
            "非排他的なコミュニティ窓口での導入相談・優先トリアージ案内",
            "メールでの支援形態・領収や掲載情報の個別調整",
          ],
          ctaLabel: "法人・スタジオ支援を相談する",
          actionKind: "contact",
        },
      ],
    },
    faq: {
      title: "よくある質問",
      items: [
        {
          question: "単発支援と月額メンバーシップの違いは何ですか？",
          answer:
            "単発支援は一度きりの決済で自動更新されません。月額メンバーシップは毎月の継続支援としてサーバー維持や開発を支えます。いずれも機能制限はなく、月額支援はいつでも解約できます。",
        },
        {
          question: "/thanks の支援者一覧はどのように更新されますか？",
          answer:
            "各支援プラットフォームの記録をもとに定期的に更新しています。匿名希望や表示名・リンクの変更がある場合は contact@turboism.dev までご連絡ください。",
        },
        {
          question: "利用したい決済方法に応じてどのプラットフォームを選べばよいですか？",
          answer:
            "PayPal やクレジットカードは Ko-fi、WeChat Pay・Alipay は愛発電、メンバーシップと単発支援を使い分けたい場合は Unifans をご利用いただけます。",
        },
        {
          question: "スタジオや企業として支援したい場合はどう連絡すればよいですか？",
          answer:
            "contact@turboism.dev 宛にチーム名、ご希望の支援方法、ロゴ・リンク掲載のご希望をお送りください。折り返し詳細をご案内します。",
        },
      ],
    },
  },
};
