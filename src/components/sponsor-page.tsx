"use client";
import { useSyncExternalStore } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { DEFAULT_LANGUAGE, type Language, persistLanguage, readStoredLanguage } from '@/lib/i18n';
import styles from './sponsor-page.module.css';
const copy = {
  ko: {first:'',mark:'Help!',end:'',body:'And I do appreciate you being round.',button:'Afdian에서 후원하기',unifans:'Unifans에서 후원하기',githubStar:'GitHub Star로 지원하기',other:'다양한 방법으로 함께할 수 있어요',contribute:'문제를 알려 주거나 아이디어를 나누고 코드를 기여하는 것도 소중한 도움입니다',github:'GitHub 방문',footer:'더 많은 가능성을 만들어 주셔서 감사합니다'},
  zh: {first:'',mark:'Help!',end:'',body:'And I do appreciate you being round.',button:'通过爱发电支持',unifans:'通过引力圈支持',githubStar:'通过 GitHub Star 支持',other:'不止一种支持方式',contribute:'报告问题、分享想法，或贡献代码，同样珍贵',github:'前往 GitHub',footer:'感谢你，让更多可能慢慢发生'},
  en: {first:'',mark:'Help!',end:'',body:'And I do appreciate you being round.',button:'Support on Afdian',unifans:'Support on Unifans',githubStar:'Support via GitHub Star',other:'More than one way to help',contribute:'Report a bug, share an idea, or contribute code. It all matters',github:'Visit GitHub',footer:'Thank you for making more possibilities possible'},
  ja: {first:'',mark:'Help!',end:'',body:'And I do appreciate you being round.',button:'愛発電で支援する',unifans:'Unifans で支援する',githubStar:'GitHub Star で支援する',other:'支援のかたちは、ひとつではありません',contribute:'不具合の報告、アイデアの共有、コードの貢献も大切な支援です',github:'GitHub へ',footer:'新しい可能性を支えてくれて、ありがとうございます'}
};
function subscribe(callback:()=>void){window.addEventListener('turboism:language',callback);window.addEventListener('storage',callback);return()=>{window.removeEventListener('turboism:language',callback);window.removeEventListener('storage',callback);};}
const snapshot=()=>readStoredLanguage()??DEFAULT_LANGUAGE;
const serverSnapshot=()=>DEFAULT_LANGUAGE;
export function SponsorPage(){
  const lang=useSyncExternalStore(subscribe,snapshot,serverSnapshot),text=copy[lang];
  function changeLanguage(next:Language){persistLanguage(next);window.dispatchEvent(new Event('turboism:language'));}
  return <div className={`${styles.site} tb-sponsor-page`}><SiteHeader lang={lang} setLang={changeLanguage}/><main className={styles.main}>
    <section className={styles.hero} aria-labelledby="sponsor-title"><h1 id="sponsor-title">{text.first}<em>{text.mark}</em>{text.end}</h1>
      <p className={styles.body}>{text.body}</p>
      <div className={styles.actions}>
        <a className={styles.primary} href="https://ifdian.net/a/raintrap341" target="_blank" rel="noopener noreferrer">{text.button}<span aria-hidden="true">↗</span></a>
        <a className={styles.primary} href="https://app.unifans.io/c/raintrap341" target="_blank" rel="noopener noreferrer">{text.unifans}<span aria-hidden="true">↗</span></a>
        <a className={styles.primary} href="https://github.com/turboism/Turboism" target="_blank" rel="noopener noreferrer">{text.githubStar}<span aria-hidden="true">↗</span></a>
      </div>
    </section><section className={styles.more} aria-labelledby="other-support"><h2 id="other-support">{text.other}</h2><p>{text.contribute}</p><a className={styles.link} href="https://github.com/turboism/Turboism" target="_blank" rel="noopener noreferrer">{text.github} ↗</a></section><p className={styles.closing}>{text.footer}</p>
  </main><SiteFooter/></div>;
}
