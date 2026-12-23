"use client";
import Link from "next/link";
import { m } from "motion/react";
import { useLocale } from "@/components/locale-provider";
import { BorderBeam } from "@/components/motion/border-beam";
import { useMotionFeaturesReady } from "@/components/motion/features-ready";
import { Reveal } from "@/components/motion/reveal";
import { TextReveal } from "@/components/motion/text-reveal";
import { DURATION_BASE_SEC, REVEAL_OFFSET_PX, VIOLET_EASE } from "@/components/motion/tokens";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { toHtmlLang, type Language } from "@/lib/i18n";
import styles from "./about-page.module.css";

const ABOUT_TITLE_DELAY_SEC = 0.06;
const ABOUT_LEAD_DELAY_SEC = 0.18;
type Copy = {
  eyebrow: string;
  first: string;
  mark: string;
  end: string;
  lead: string;
  whatTitle: string;
  what: string;
  doTitle: string;
  doBody: string;
  parts: [string, string, string][];
  wantTitle: string;
  want: string;
  wantLinks: [string, string][];
  sponsorLabel: string;
  blogLabel: string;
  download: string;
  docs: string;
  faq: [string, string][];
};
const copy: Record<Language, Copy> = {
  en: {
    eyebrow: "ABOUT TURBOISM",
    first: "Less routine more",
    mark: "creation",
    end: "",
    lead: "Turboism is a Java Agent and plugin framework for Live2D Cubism Editor",
    whatTitle: "What is it?",
    what: "Live2D Cubism Editor is a tool for creating models and animations, but the process involves a lot of tedious, repetitive work. Turboism aims to provide a way and a platform for you to define Cubism Editor on your own terms, while also offering performance optimizations for the native editor. Under the hood, it attaches to the editor as a Java Agent and provides tools, a plugin system, and automation on top of it.",
    doTitle: "What does it do?",
    doBody:
      "Optimizes native editor performance, provides an SDK for custom workflows, and offers first-party plugins for editing helpers such as batch parameter transfer, mirror editing, a selection brush, texture atlas packing, and external PSD editing, plus a command palette, a history panel, WebDAV auto-backup, ACP agents, and MCP. These first-party plugins are optional, and you can disable or uninstall them at any time.",
    parts: [
      [
        "Docs",
        "/docs",
        "Product and developer documentation, including the SDK and how to develop plugins.",
      ],
      [
        "Plugins",
        "/plugins",
        "All plugins submitted to the plugin repository, including both first-party and third-party plugins.",
      ],
      ["Learn", "/learn", "Tutorials for Live2D Cubism and VTube Studio, currently a placeholder."],
      ["Thanks", "/thanks", "Thanks for all the fish."],
    ],
    wantTitle: "Want a feature that isn't there?",
    want: "If Turboism doesn't do something you need, you can write your own plugin or script with the plugin SDK and template. If you would rather have it built in, you can request a first-party plugin.",
    wantLinks: [
      ["Plugin development docs", "/docs"],
      [
        "Request a plugin",
        "https://github.com/turboism/turboism-plugin-directory/issues/new?template=plugin-request.md",
      ],
    ],
    sponsorLabel: "Sponsor",
    blogLabel: "Blog",
    download: "Get Turboism",
    docs: "Read the docs",
    faq: [
      [
        "Do I need to pay?",
        "No. It is free, open-source software currently maintained by me personally, and you do not need to pay to use it. I am sharing it with you: a bouquet from another person. But if you are able, please support me and let me know you are here.",
      ],
      [
        "Is my data safe?",
        "Turboism will not go beyond what you have permitted: it does not upload, back up, or delete your data without your consent. Both the framework and all first-party plugins are completely open source for you to inspect, and you can uninstall them at any time.",
      ],
    ],
  },
  zh: {
    eyebrow: "关于 TURBOISM",
    first: "减少重复",
    mark: "专注创作",
    end: "",
    lead: "Turboism 是面向 Live2D Cubism Editor 的 Java Agent 与插件框架",
    whatTitle: "这是什么？",
    what: "Live2D Cubism Editor 是制作模型的工具，人们用它来制作模型和动画，但这个过程中有很多无意义和繁琐的重复工作。Turboism的目的就是提供这样一个方式和平台，允许你以自己的想法定义Cubism Editor，同时提供了对原生编辑器的性能优化。原理上来讲，它以 Java Agent 的方式接入编辑器，在其上提供工具、插件系统与自动化。",
    doTitle: "它能做什么？",
    doBody:
      "优化了原生编辑器性能, 提供了SDK以允许自定义工作流, 同时提供了第一方插件实现参数批量转移、镜像编辑、选区笔刷、纹理集自动排版、外部 PSD 编辑等编辑辅助，以及命令面板、历史记录面板、WebDAV 自动备份、ACP 智能体和 MCP。这些第一方插件并不是必须的，你可以随时禁用卸载。",
    parts: [
      ["文档", "/docs", "产品与开发者文档，包含 SDK 和 如何开发插件。"],
      ["插件", "/plugins", "所有提交到插件仓库的插件, 包括第一方和第三方插件。"],
      ["教程", "/learn", "Live2D Cubism 与 VTube Studio 的教程资源，目前仅作为占位。"],
      ["致谢", "/thanks", "谢谢你们的鱼。"],
    ],
    wantTitle: "有想要的功能？",
    want: "如果 Turboism 还没有你需要的功能，你可以用插件 SDK 与模板自己编写插件或脚本；如果希望官方内置，也可以请求第一方插件。",
    wantLinks: [
      ["插件开发文档", "/docs"],
      [
        "请求插件",
        "https://github.com/turboism/turboism-plugin-directory/issues/new?template=plugin-request.md",
      ],
    ],
    sponsorLabel: "赞助",
    blogLabel: "博客",
    download: "下载 Turboism",
    docs: "阅读文档",
    faq: [
      [
        "我需要付费吗？",
        "不。这是一个目前由我个人维护的开源免费软件, 你不需要付费才能使用。我把它分享给你，这是一束来自另一个人的花。但是如果你有余力也请支持我, 告诉我你在这里。",
      ],
      [
        "数据安全吗？",
        "Turboism 不会越过你的许可进行操作，不会擅自上传、备份或删除你的数据。框架和第一方插件的代码全部开源以供检查，并且你可以随时卸载。",
      ],
    ],
  },
  ja: {
    eyebrow: "TURBOISM について",
    first: "繰り返しを減らし",
    mark: "創作に集中",
    end: "",
    lead: "Turboism は Live2D Cubism Editor 向けの Java Agent とプラグインフレームワークです",
    whatTitle: "これは何？",
    what: "Live2D Cubism Editor はモデルやアニメーションを制作するためのツールですが、その過程には無意味で煩雑な繰り返し作業が多くあります。Turboism の目的は、自分のアイデアで Cubism Editor を定義できる手段とプラットフォームを提供し、同時にネイティブエディタのパフォーマンス最適化も提供することです。仕組みとしては、Java Agent としてエディタに組み込まれ、その上にツール、プラグインシステム、自動化を提供します。",
    doTitle: "何ができる？",
    doBody:
      "ネイティブエディタのパフォーマンスを最適化し、カスタムワークフロー用の SDK を提供するとともに、パラメータ一括転送、ミラー編集、選択ブラシ、テクスチャアトラス自動配置、外部 PSD 編集などの編集支援や、コマンドパレット、履歴パネル、WebDAV 自動バックアップ、ACP エージェント、MCP を実現する公式プラグインを提供します。これらの公式プラグインは必須ではなく、いつでも無効化・アンインストールできます。",
    parts: [
      [
        "ドキュメント",
        "/docs",
        "製品・開発者向けドキュメント。SDK とプラグインの開発方法を含みます。",
      ],
      [
        "プラグイン",
        "/plugins",
        "公式およびサードパーティ製を含め、プラグインリポジトリに提出されたすべてのプラグイン。",
      ],
      [
        "学ぶ",
        "/learn",
        "Live2D Cubism と VTube Studio のチュートリアル。現在はプレースホルダーです。",
      ],
      ["謝辞", "/thanks", "たくさんの魚をありがとう。"],
    ],
    wantTitle: "欲しい機能がない？",
    want: "Turboism にほしい機能がない場合は、プラグイン SDK とテンプレートを使って、自分でプラグインやスクリプトを作れます。標準で入れてほしい場合は、公式プラグインをリクエストすることもできます。",
    wantLinks: [
      ["プラグイン開発ドキュメント", "/docs"],
      [
        "プラグインをリクエスト",
        "https://github.com/turboism/turboism-plugin-directory/issues/new?template=plugin-request.md",
      ],
    ],
    sponsorLabel: "支援",
    blogLabel: "ブログ",
    download: "Turboism を入手",
    docs: "ドキュメント",
    faq: [
      [
        "料金はかかりますか？",
        "いいえ。これは現在私個人でメンテナンスしているオープンソースの無料ソフトウェアで、利用するために料金を支払う必要はありません。あなたにこれを贈ります。これは、別の人からの花束です。ただ、もし余裕があれば応援して、あなたがここにいることを教えてください。",
      ],
      [
        "データは安全ですか？",
        "Turboism は、ユーザーの許可なく操作したり、データをアップロード・バックアップ・削除したりすることはありません。フレームワークおよび公式プラグインのコードはすべてオープンソースで確認でき、いつでもアンインストールできます。",
      ],
    ],
  },
  ko: {
    eyebrow: "TURBOISM 소개",
    first: "반복은 줄이고",
    mark: "창작에 집중",
    end: "",
    lead: "Turboism은 Live2D Cubism Editor를 위한 Java Agent 및 플러그인 프레임워크입니다",
    whatTitle: "이게 무엇인가요?",
    what: "Live2D Cubism Editor는 모델과 애니메이션을 제작하는 도구이지만, 그 과정에는 무의미하고 번거로운 반복 작업이 많습니다. Turboism의 목적은 자신의 아이디어대로 Cubism Editor를 정의할 수 있는 방식과 플랫폼을 제공하고, 동시에 네이티브 에디터의 성능 최적화도 함께 제공하는 것입니다. 원리상으로는 Java Agent 방식으로 에디터에 연결되어 그 위에 도구, 플러그인 시스템, 자동화를 제공합니다.",
    doTitle: "무엇을 할 수 있나요?",
    doBody:
      "네이티브 에디터의 성능을 최적화하고 커스텀 워크플로를 위한 SDK를 제공하며, 파라미터 일괄 전송, 미러 편집, 선택 브러시, 텍스처 아틀라스 자동 배치, 외부 PSD 편집 같은 편집 보조 기능과 명령 팔레트, 기록 패널, WebDAV 자동 백업, ACP 에이전트, MCP를 구현하는 퍼스트파티 플러그인을 제공합니다. 이러한 퍼스트파티 플러그인은 필수가 아니며 언제든지 비활성화하거나 제거할 수 있습니다.",
    parts: [
      ["문서", "/docs", "SDK 및 플러그인 개발 방법을 포함한 제품 및 개발자 문서."],
      [
        "플러그인",
        "/plugins",
        "퍼스트파티 및 서드파티를 포함해 플러그인 저장소에 제출된 모든 플러그인.",
      ],
      [
        "배우기",
        "/learn",
        "Live2D Cubism 및 VTube Studio 튜토리얼 리소스(현재는 자리 표시자입니다).",
      ],
      ["감사", "/thanks", "물고기를 주셔서 감사합니다."],
    ],
    wantTitle: "원하는 기능이 없나요?",
    want: "필요한 기능이 Turboism에 없다면 플러그인 SDK와 템플릿으로 직접 플러그인이나 스크립트를 만들 수 있습니다. 기본 기능으로 넣고 싶다면 퍼스트파티 플러그인을 요청할 수도 있습니다.",
    wantLinks: [
      ["플러그인 개발 문서", "/docs"],
      [
        "플러그인 요청",
        "https://github.com/turboism/turboism-plugin-directory/issues/new?template=plugin-request.md",
      ],
    ],
    sponsorLabel: "후원",
    blogLabel: "블로그",
    download: "Turboism 다운로드",
    docs: "문서 읽기",
    faq: [
      [
        "비용을 내야 하나요?",
        "아니요. 이것은 현재 저 개인이 유지·관리하고 있는 오픈소스 무료 소프트웨어이며, 사용하기 위해 비용을 낼 필요가 없습니다. 이것을 당신에게 나눕니다. 이것은 다른 사람이 건네는 꽃다발입니다. 다만 여력이 되신다면 저를 응원해 주시고, 당신이 여기 있다는 것을 알려 주세요.",
      ],
      [
        "데이터는 안전한가요?",
        "Turboism은 사용자의 허락을 넘어 동작하지 않으며, 허락 없이 데이터를 업로드, 백업 또는 삭제하지 않습니다. 프레임워크와 퍼스트파티 플러그인의 코드는 모두 오픈소스로 공개되어 직접 확인할 수 있으며, 언제든지 제거할 수 있습니다.",
      ],
    ],
  },
};
export function AboutPage() {
  const { lang, setLang } = useLocale();
  const text = copy[lang];
  const featuresReady = useMotionFeaturesReady();
  const markSegments = [<em key="mark">{text.mark}</em>, text.end].filter(
    (segment) => segment !== "",
  );

  return (
    <div className={styles.site}>
      <SiteHeader lang={lang} setLang={setLang} />
      <main className={styles.main} lang={toHtmlLang(lang)}>
        <section className={styles.hero} aria-labelledby="about-title">
          <m.p
            key={featuresReady ? "eyebrow" : "eyebrow-pending"}
            className={styles.eyebrow}
            initial={featuresReady ? { y: REVEAL_OFFSET_PX * 0.5 } : false}
            animate={{ y: 0 }}
            transition={{ duration: DURATION_BASE_SEC, ease: VIOLET_EASE }}
          >
            {text.eyebrow}
          </m.p>
          <h1 id="about-title">
            <TextReveal
              segments={[text.first]}
              baseDelaySec={ABOUT_TITLE_DELAY_SEC}
              className={styles.titleLine}
            />
            <TextReveal segments={markSegments} baseDelaySec={ABOUT_TITLE_DELAY_SEC + 0.07} />
          </h1>
          <m.p
            key={featuresReady ? "lead" : "lead-pending"}
            className={styles.lead}
            initial={featuresReady ? { y: REVEAL_OFFSET_PX * 0.6 } : false}
            animate={{ y: 0 }}
            transition={{
              duration: DURATION_BASE_SEC,
              delay: ABOUT_LEAD_DELAY_SEC,
              ease: VIOLET_EASE,
            }}
          >
            {text.lead}
          </m.p>
        </section>
        <Reveal index={0}>
          <section className={styles.section}>
            <h2>{text.whatTitle}</h2>
            <p>{text.what}</p>
          </section>
        </Reveal>
        <Reveal index={1}>
          <section className={styles.section}>
            <h2>{text.doTitle}</h2>
            <p>{text.doBody}</p>
            <ul className={styles.list}>
              {text.parts.map(([name, href, desc]) => (
                <li key={href}>
                  <a href={href.startsWith("http") ? href : `https://turboism.dev${href}`}>
                    {name}
                  </a>{" "}
                  — {desc}
                </li>
              ))}
            </ul>
          </section>
        </Reveal>
        <Reveal index={2}>
          <section className={styles.section}>
            <h2>{text.wantTitle}</h2>
            <p>{text.want}</p>
            <ul className={styles.list}>
              {text.wantLinks.map(([name, href]) => (
                <li key={href}>
                  <a href={href.startsWith("http") ? href : `https://turboism.dev${href}`}>
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </Reveal>
        {text.faq.map(([q, a], index) => (
          <Reveal key={q} index={index + 3}>
            <section className={styles.section}>
              <h2>{q}</h2>
              <p>{a}</p>
              {index === 0 ? (
                <ul className={styles.list}>
                  <li>
                    <Link href="/sponsor">{text.sponsorLabel}</Link>
                  </li>
                  <li>
                    <a
                      href="https://www.raintrap341.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {text.blogLabel}
                    </a>
                  </li>
                </ul>
              ) : null}
            </section>
          </Reveal>
        ))}
        <div className={styles.actions}>
          <Link className={styles.primary} href="/download">
            <BorderBeam variant="primary" />
            {text.download}
            <span aria-hidden="true">↓</span>
          </Link>
          <a href="https://turboism.dev/docs">
            {text.docs}
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
