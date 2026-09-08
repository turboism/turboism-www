"use client";
import { useSyncExternalStore } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { DEFAULT_LANGUAGE, type Language, persistLanguage, readStoredLanguage } from '@/lib/i18n';
import styles from './sponsor-page.module.css';
const copy = {
  zh: {eyebrow:'MADE POSSIBLE BY YOU',first:'让创作',mark:'继续',end:'',lead:'喜欢 Turboism，也可以支持它继续生长',body:'每一份支持，都让这个项目多一点继续打磨的空间',button:'通过爱发电支持',note:'自愿支持，金额由你决定',thanks:'看看一起走来的人',other:'不止一种支持方式',contribute:'报告问题、分享想法，或贡献代码，同样珍贵',github:'前往 GitHub',footer:'感谢你，让更多可能慢慢发生'},
  en: {eyebrow:'MADE POSSIBLE BY YOU',first:'Keep ',mark:'creating',end:'.',lead:'Enjoy Turboism? Help it keep growing',body:'Every contribution gives this project a little more room to improve',button:'Support on Afdian',note:'Voluntary support, at an amount you choose',thanks:'Meet the people behind it',other:'More than one way to help',contribute:'Report a bug, share an idea, or contribute code. It all matters',github:'Visit GitHub',footer:'Thank you for making more possibilities possible'},
  ja: {eyebrow:'MADE POSSIBLE BY YOU',first:'創作を',mark:'これからも',end:'',lead:'Turboism の成長を、一緒に支えませんか',body:'一つひとつの応援が、プロジェクトを磨く時間につながります',button:'愛発電で支援する',note:'支援は任意です。金額はご自身で選べます',thanks:'支えてくださる皆さんへ',other:'支援のかたちは、ひとつではありません',contribute:'不具合の報告、アイデアの共有、コードの貢献も大切な支援です',github:'GitHub へ',footer:'新しい可能性を支えてくれて、ありがとうございます'}
};
function subscribe(callback:()=>void){window.addEventListener('turboism:language',callback);window.addEventListener('storage',callback);return()=>{window.removeEventListener('turboism:language',callback);window.removeEventListener('storage',callback);};}
const snapshot=()=>readStoredLanguage()??DEFAULT_LANGUAGE;
const serverSnapshot=()=>DEFAULT_LANGUAGE;
export function SponsorPage(){
  const lang=useSyncExternalStore(subscribe,snapshot,serverSnapshot),text=copy[lang];
  function changeLanguage(next:Language){persistLanguage(next);window.dispatchEvent(new Event('turboism:language'));}
  return <div className={styles.site}><SiteHeader lang={lang} setLang={changeLanguage}/><main className={styles.main}>
    <section className={styles.hero} aria-labelledby="sponsor-title"><p className={styles.eyebrow}>{text.eyebrow}</p><h1 id="sponsor-title">{text.first}<em>{text.mark}</em>{text.end}</h1>
      <p className={styles.lead}>{text.lead}</p><p className={styles.body}>{text.body}</p>
      <a className={styles.primary} href="https://ifdian.net/a/raintrap341" target="_blank" rel="noopener noreferrer">{text.button}<span aria-hidden="true">↗</span></a>
      <p className={styles.note}>{text.note}</p><a className={styles.link} href="/thanks">{text.thanks} <span aria-hidden="true">→</span></a>
    </section><section className={styles.more} aria-labelledby="other-support"><h2 id="other-support">{text.other}</h2><p>{text.contribute}</p><a className={styles.link} href="https://github.com/turboism/Turboism" target="_blank" rel="noopener noreferrer">{text.github} ↗</a></section><p className={styles.closing}>{text.footer}</p>
  </main><SiteFooter/></div>;
}
