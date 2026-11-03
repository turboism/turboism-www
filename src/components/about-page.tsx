"use client";
import Link from 'next/link';
import { useEffect, useSyncExternalStore } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { DEFAULT_LANGUAGE, type Language, persistLanguage, readStoredLanguage } from '@/lib/i18n';
import styles from './about-page.module.css';
type Copy = {eyebrow:string;first:string;mark:string;end:string;lead:string;whatTitle:string;what:string;doTitle:string;doBody:string;parts:[string,string,string][];wantTitle:string;want:string;wantLinks:[string,string][];sponsorLabel:string;blogLabel:string;openTitle:string;open:string;download:string;docs:string;faq:[string,string][]};
const copy: Record<Language, Copy> = {
  en: {eyebrow:'ABOUT TURBOISM',first:'Less routine more',mark:'creation',end:'',lead:'Turboism is a Java Agent and plugin framework for Live2D Cubism Editor',
    whatTitle:'What is it?',what:'Live2D Cubism Editor is where models are made, and much of that work is repetitive. Turboism attaches to the editor as a Java Agent and adds tools, a plugin system and automation on top of it, so the routine parts take less time.',
    doTitle:'What does it do?',doBody:'It adds editing helpers such as batch parameter transfer, mirror editing, a selection brush, texture atlas packing and external PSD editing, plus a command palette, a history panel, WebDAV auto-backup, ACP agents and MCP. A plugin SDK and template let others extend it further.',
    parts:[['Docs','/docs','Product and developer documentation, with the SDK reference.'],['Plugins','/plugins','A curated directory of Turboism plugins.'],['Learn','/learn','Tutorials for Live2D Cubism and VTube Studio.'],['Thanks','/thanks','A public thank-you to the people who shaped the project.']],
    wantTitle:"Want a feature that isn't there?",want:"If Turboism doesn't do something you need, you can write your own plugin or script with the plugin SDK and template. If you would rather have it built in, you can request a first-party plugin.",wantLinks:[["Plugin development docs", "/docs"], ["Request a plugin", "https://github.com/turboism/turboism-plugin-directory/issues/new?template=plugin-request.md"]],sponsorLabel:"Sponsor",blogLabel:"Blog",
    openTitle:'Who makes it?',open:'Turboism is free and personally maintained. It is not a commercial product, and nothing is locked behind payment. If you would like to support it, there is an optional sponsorship page.',download:'Get Turboism',docs:'Read the docs',faq:[['Is it paid?','No. Turboism is free, open-source software. You can use it legally as long as you comply with its license and respect the rights of all other rights holders.'],['Is my data safe?','Turboism will not go beyond what you have permitted: it does not upload, back up or delete your data without your consent. All of the code is open source, so if you are unsure, you can inspect it yourself.'],['Why?','Love, flowers, cats, stones, chocolate']]},
  zh: {eyebrow:'关于 TURBOISM',first:'减少重复',mark:'专注创作',end:'',lead:'Turboism 是面向 Live2D Cubism Editor 的 Java Agent 与插件框架',
    whatTitle:'这是什么？',what:'Live2D Cubism Editor 是制作模型的工具，而其中有大量重复劳动。Turboism 以 Java Agent 的方式接入编辑器，在其上提供工具、插件系统与自动化，让这些例行工作更省时间。',
    doTitle:'它能做什么？',doBody:'提供参数批量转移、镜像编辑、选区笔刷、纹理集自动排版、外部 PSD 编辑等编辑辅助，以及命令面板、历史记录面板、WebDAV 自动备份、ACP 智能体和 MCP。插件 SDK 与模板让更多人可以继续扩展它。',
    parts:[['文档','/docs','产品与开发者文档，包含 SDK 参考。'],['插件','/plugins','精选的 Turboism 插件目录。'],['教程','/learn','Live2D Cubism 与 VTube Studio 的教程资源。'],['致谢','/thanks','公开感谢所有塑造了这个项目的人。']],
    wantTitle:"有想要的功能？",want:"如果 Turboism 还没有你需要的功能，你可以用插件 SDK 与模板自己编写插件或脚本；如果希望官方内置，也可以请求第一方插件。",wantLinks:[["插件开发文档", "/docs"], ["请求插件", "https://github.com/turboism/turboism-plugin-directory/issues/new?template=plugin-request.md"]],sponsorLabel:"赞助",blogLabel:"博客",
    openTitle:'谁在维护？',open:'Turboism 免费，由个人维护，不是商业产品，也没有任何功能需要付费解锁。如果你愿意支持它，可以通过赞助页自愿赞助。',download:'下载 Turboism',docs:'阅读文档',faq:[['这是收费的吗？','不收费。Turboism 是开源免费软件，在遵守许可证以及各方权利人权利的前提下，你可以合法使用它。'],['数据安全吗？','Turboism 不会越过你的许可进行操作，不会擅自上传、备份或删除你的数据。代码全部开源，如果不放心，可以自己检查。'],['为什么？','爱, 花朵, 猫咪, 石头, 巧克力']]},
  ja: {eyebrow:'TURBOISM について',first:'繰り返しを減らし',mark:'創作に集中',end:'',lead:'Turboism は Live2D Cubism Editor 向けの Java Agent とプラグインフレームワークです',
    whatTitle:'これは何？',what:'Live2D Cubism Editor はモデルを作るためのツールですが、その作業には繰り返しが多く含まれます。Turboism は Java Agent としてエディタに組み込まれ、ツール、プラグインシステム、自動化を加えることで、日常的な作業の時間を減らします。',
    doTitle:'何ができる？',doBody:'パラメータ一括転送、ミラー編集、選択ブラシ、テクスチャアトラス自動配置、外部 PSD 編集などの編集支援に加え、コマンドパレット、履歴パネル、WebDAV 自動バックアップ、ACP エージェント、MCP を備えています。プラグイン SDK とテンプレートで、さらに拡張できます。',
    parts:[['ドキュメント','/docs','製品・開発者向けドキュメントと SDK リファレンス。'],['プラグイン','/plugins','厳選された Turboism プラグインのディレクトリ。'],['学ぶ','/learn','Live2D Cubism と VTube Studio のチュートリアル。'],['謝辞','/thanks','このプロジェクトを支えてくれた人々への感謝。']],
    wantTitle:"欲しい機能がない？",want:"Turboism にほしい機能がない場合は、プラグイン SDK とテンプレートを使って、自分でプラグインやスクリプトを作れます。標準で入れてほしい場合は、公式プラグインをリクエストすることもできます。",wantLinks:[["プラグイン開発ドキュメント", "/docs"], ["プラグインをリクエスト", "https://github.com/turboism/turboism-plugin-directory/issues/new?template=plugin-request.md"]],sponsorLabel:"支援",blogLabel:"ブログ",
    openTitle:'誰が作っている？',open:'Turboism は無料で、個人がメンテナンスしています。商用製品ではなく、有料で解放される機能もありません。支援していただける場合は、任意の支援ページがあります。',download:'Turboism を入手',docs:'ドキュメント',faq:[['有料ですか？','いいえ。Turboism はオープンソースの無料ソフトウェアです。ライセンスおよび各権利者の権利を守る限り、合法的にご利用いただけます。'],['データは安全ですか？','Turboism は、ユーザーの許可なくデータをアップロード、バックアップ、削除することはありません。コードはすべてオープンソースなので、不安な場合はご自身で確認できます。'],['なぜ？','愛、花、猫、石、チョコレート']]},
  ko: {eyebrow:'TURBOISM 소개',first:'반복은 줄이고',mark:'창작에 집중',end:'',lead:'Turboism은 Live2D Cubism Editor를 위한 Java Agent 및 플러그인 프레임워크입니다',
    whatTitle:'이게 무엇인가요?',what:'Live2D Cubism Editor는 모델을 만드는 도구이지만 작업 중에는 반복되는 일이 많습니다. Turboism은 Java Agent로 에디터에 연결되어 도구, 플러그인 시스템, 자동화를 더해 이런 반복 작업의 시간을 줄여 줍니다.',
    doTitle:'무엇을 할 수 있나요?',doBody:'파라미터 일괄 전송, 미러 편집, 선택 브러시, 텍스처 아틀라스 자동 배치, 외부 PSD 편집 같은 편집 보조 기능과 함께 명령 팔레트, 기록 패널, WebDAV 자동 백업, ACP 에이전트, MCP를 제공합니다. 플러그인 SDK와 템플릿으로 더 확장할 수 있습니다.',
    parts:[['문서','/docs','제품 및 개발자 문서와 SDK 레퍼런스.'],['플러그인','/plugins','엄선된 Turboism 플러그인 디렉터리.'],['배우기','/learn','Live2D Cubism 및 VTube Studio 튜토리얼.'],['감사','/thanks','이 프로젝트를 만들어 준 분들께 드리는 감사.']],
    wantTitle:"원하는 기능이 없나요?",want:"필요한 기능이 Turboism에 없다면 플러그인 SDK와 템플릿으로 직접 플러그인이나 스크립트를 만들 수 있습니다. 기본 기능으로 넣고 싶다면 퍼스트파티 플러그인을 요청할 수도 있습니다.",wantLinks:[["플러그인 개발 문서", "/docs"], ["플러그인 요청", "https://github.com/turboism/turboism-plugin-directory/issues/new?template=plugin-request.md"]],sponsorLabel:"후원",blogLabel:"블로그",
    openTitle:'누가 만드나요?',open:'Turboism은 무료이며 개인이 유지·관리합니다. 상업 제품이 아니며 결제해야 열리는 기능도 없습니다. 지원하고 싶다면 자율적으로 후원할 수 있는 페이지가 있습니다.',download:'Turboism 다운로드',docs:'문서 읽기',faq:[['유료인가요?','아니요. Turboism은 오픈소스 무료 소프트웨어입니다. 라이선스와 각 권리자의 권리를 준수하는 한 합법적으로 사용할 수 있습니다.'],['데이터는 안전한가요?','Turboism은 사용자의 허락 없이 데이터를 업로드, 백업, 삭제하지 않습니다. 코드가 모두 오픈소스이므로 불안하다면 직접 확인할 수 있습니다.'],['왜요?','사랑, 꽃, 고양이, 돌, 초콜릿']]},
};
function subscribe(callback:()=>void){window.addEventListener('turboism:language',callback);window.addEventListener('storage',callback);return()=>{window.removeEventListener('turboism:language',callback);window.removeEventListener('storage',callback);};}
const snapshot=()=>readStoredLanguage()??DEFAULT_LANGUAGE;
const serverSnapshot=()=>DEFAULT_LANGUAGE;
export function AboutPage(){
  const lang=useSyncExternalStore(subscribe,snapshot,serverSnapshot),text=copy[lang];
  useEffect(() => { document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang; }, [lang]);
  function changeLanguage(next:Language){persistLanguage(next);window.dispatchEvent(new Event('turboism:language'));}
  return <div className={styles.site}><SiteHeader lang={lang} setLang={changeLanguage}/><main className={styles.main} lang={lang==='zh'?'zh-CN':lang}>
    <section className={styles.hero} aria-labelledby="about-title"><p className={styles.eyebrow}>{text.eyebrow}</p><h1 id="about-title">{text.first}<br/><em>{text.mark}</em>{text.end}</h1><p className={styles.lead}>{text.lead}</p></section>
    <section className={styles.section}><h2>{text.whatTitle}</h2><p>{text.what}</p></section>
    <section className={styles.section}><h2>{text.doTitle}</h2><p>{text.doBody}</p><ul className={styles.list}>{text.parts.map(([name,href,desc])=><li key={href}><a href={href.startsWith('http')?href:`https://turboism.dev${href}`}>{name}</a> — {desc}</li>)}</ul></section>
    <section className={styles.section}><h2>{text.wantTitle}</h2><p>{text.want}</p><ul className={styles.list}>{text.wantLinks.map(([name,href])=><li key={href}><a href={href.startsWith('http')?href:`https://turboism.dev${href}`}>{name}</a></li>)}</ul></section>
    <section className={styles.section}><h2>{text.openTitle}</h2><p>{text.open}</p><ul className={styles.list}><li><Link href="/sponsor">{text.sponsorLabel}</Link></li><li><a href="https://www.raintrap341.com/" target="_blank" rel="noopener noreferrer">{text.blogLabel}</a></li></ul></section>
    {text.faq.map(([q,a])=><section key={q} className={styles.section}><h2>{q}</h2><p>{a}</p></section>)}
    <div className={styles.actions}><Link className={styles.primary} href="/download">{text.download}<span aria-hidden="true">↓</span></Link><a href="https://turboism.dev/docs">{text.docs}<span aria-hidden="true">→</span></a></div>
  </main><SiteFooter/></div>;
}
