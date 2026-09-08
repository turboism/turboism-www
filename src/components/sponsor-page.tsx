"use client";
import { useSyncExternalStore } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { DEFAULT_LANGUAGE, persistLanguage, readStoredLanguage, type Language } from '@/lib/i18n';
const languageEvent = 'turboism:language';
function subscribe(notify: () => void) { window.addEventListener('storage', notify); window.addEventListener(languageEvent, notify); return () => { window.removeEventListener('storage', notify); window.removeEventListener(languageEvent, notify); }; }
const snapshot = () => readStoredLanguage() ?? DEFAULT_LANGUAGE;
const serverSnapshot = () => DEFAULT_LANGUAGE;
const copy = {
 zh: { first: '支持', title: 'Turboism', lead: '每一份支持，都让开发走得更远', description: '谢谢你愿意支持 Turboism 的持续开发', action: '通过爱发电支持', thanks: '查看致谢', note: '赞助将在爱发电完成，本页不收集支付信息', more: '分享项目、提出建议、参与贡献，同样是一份支持' },
 en: { first: 'Support ', title: 'Turboism', lead: 'A little support makes room for more', description: 'Thank you for supporting the ongoing development of Turboism', action: 'Support on Afdian', thanks: 'View acknowledgements', note: 'Payments are handled by Afdian, not on this website', more: 'Sharing the project, offering feedback, and contributing all help too' },
 ja: { first: '', title: 'Turboism を支援', lead: '一つひとつの支援が、開発を前へ', description: 'Turboism の継続的な開発を支えてくださり、ありがとうございます', action: '愛発電で支援', thanks: '謝辞を見る', note: '支払いは愛発電で行われ、このページでは決済情報を収集しません', more: 'プロジェクトの共有、フィードバック、開発への参加も大切な支援です' },
};
export function SponsorPage() {
 const lang = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
 const text = copy[lang];
 function changeLanguage(next: Language) { persistLanguage(next); window.dispatchEvent(new Event(languageEvent)); }
 return <div className="sponsor-site"><SiteHeader lang={lang} setLang={changeLanguage}/><main className="sponsor-main" lang={lang==='zh'?'zh-CN':lang}>
  <section className="sponsor-copy" aria-labelledby="sponsor-title"><p className="sponsor-eyebrow">MADE POSSIBLE BY YOU</p>
   <h1 id="sponsor-title">{text.first}<span>{text.title}</span></h1><p className="sponsor-lead">{text.lead}</p><p className="sponsor-description">{text.description}</p>
   <div className="sponsor-actions"><a className="sponsor-primary" href="https://ifdian.net/a/raintrap341" target="_blank" rel="noopener noreferrer">{text.action}<span aria-hidden="true">↗</span></a><a href="/thanks">{text.thanks}<span aria-hidden="true">→</span></a></div>
   <p className="sponsor-note">{text.note}</p><p className="sponsor-more">{text.more}</p>
  </section></main><SiteFooter/></div>;
}
