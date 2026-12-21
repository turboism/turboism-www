'use client';

import Link from 'next/link';
import { useEffect, useSyncExternalStore } from 'react';
import { DEFAULT_LANGUAGE, persistLanguage, readStoredLanguage, type Language } from '@/lib/language';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';
import styles from './about-page.module.css';

type LegalKind = 'privacy' | 'terms';

function subscribe(callback: () => void) {
  window.addEventListener('turboism:language', callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener('turboism:language', callback);
    window.removeEventListener('storage', callback);
  };
}

const snapshot = () => readStoredLanguage() ?? DEFAULT_LANGUAGE;
const serverSnapshot = () => DEFAULT_LANGUAGE;

export function LegalPage({ kind }: { kind: LegalKind }) {
  const lang = useSyncExternalStore(subscribe, snapshot, serverSnapshot);

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  }, [lang]);

  function changeLanguage(next: Language) {
    persistLanguage(next);
    window.dispatchEvent(new Event('turboism:language'));
  }

  return (
    <div className={styles.site}>
      <SiteHeader lang={lang} setLang={changeLanguage} />
      <main className={styles.main} lang={lang === 'zh' ? 'zh-CN' : lang}>
        {kind === 'privacy' ? <PrivacyContent /> : <TermsContent />}
        <div className={styles.actions}>
          <Link href="/">← Home / 返回首页</Link>
          <a href="https://turboism.dev/plugins">Plugin Directory / 插件目录 →</a>
          <Link href={kind === 'privacy' ? '/terms' : '/privacy'}>
            {kind === 'privacy' ? 'Terms of Service / 服务条款' : 'Privacy Policy / 隐私权政策'}
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function PrivacyContent() {
  return (
    <>
      <section className={styles.hero} aria-labelledby="privacy-title">
        <p className={styles.eyebrow}>LEGAL · PRIVACY POLICY</p>
        <h1 id="privacy-title">
          Privacy Policy
          <br />
          <em>隐私权政策</em>
        </h1>
        <p className={styles.lead}>
          Turboism (turboism.dev) &amp; Turboism Plugin Directory (turboism.dev/plugins) · Last updated: December 21, 2026
        </p>
      </section>

      <section className={styles.section}>
        <h2>1. Information We Collect / 我们收集的信息</h2>
        <p>
          Browsing <strong>turboism.dev</strong> and viewing plugins on <strong>turboism.dev/plugins</strong> does not
          require an account or sign-in.
        </p>
        <p>
          When you sign in to submit or manage plugins on the Turboism Plugin Directory, we request only the minimum
          identity profile required to authenticate your account:
        </p>
        <ul className={styles.list}>
          <li>
            <strong>GitHub OAuth</strong>: public user ID, username, display name, and avatar URL (plus repository
            metadata when importing directly from a GitHub Release).
          </li>
          <li>
            <strong>Discord OAuth2</strong> (scope: <code>identify</code>): user ID, username, and avatar URL. We do
            not request your email address, servers, or messages.
          </li>
          <li>
            <strong>Google OAuth2</strong> (scopes: <code>openid profile</code>): unique account subject ID, display
            name, and profile picture URL. We do not request your email address, contacts, Drive files, or calendar.
          </li>
        </ul>
        <p>
          浏览主站与插件目录无需登录。仅当你登录插件目录以提交或管理插件时，我们才通过 OAuth 获取上述最小必要身份信息（不索取邮箱、通讯录、网盘或消息权限）。
        </p>
      </section>

      <section className={styles.section}>
        <h2>2. Cookies &amp; Session Storage / Cookie 与会话存储</h2>
        <p>
          We use an HTTP-only, signed session cookie (<code>turboism_plugin_session</code>) and a short-lived OAuth
          PKCE/state cookie strictly to keep you signed in and protect against CSRF attacks. We do not use third-party
          advertising cookies or cross-site tracking pixels.
        </p>
        <p>
          我们仅使用 HTTP-only 签名会话 Cookie（<code>turboism_plugin_session</code>）和临时 OAuth PKCE/state Cookie
          来维持登录态与防范 CSRF 攻击，不使用广告 Cookie 或跨站追踪器。
        </p>
      </section>

      <section className={styles.section}>
        <h2>3. Public Plugin Submissions / 公开插件提交</h2>
        <p>
          Uploaded plugin packages (<code>.jar</code> or <code>.zip</code>), descriptions, localization strings,
          categories, tags, author display names, and auto-assigned plugin slugs are published publicly in the{' '}
          <a href="https://github.com/turboism/turboism-plugin-directory" target="_blank" rel="noopener noreferrer">
            turboism/turboism-plugin-directory
          </a>{' '}
          repository and served through the public catalog API. Do not include secrets, passwords, or private personal
          data in uploaded plugin archives or metadata.
        </p>
        <p>
          你上传的插件包、简介、多语言文本、分类标签、作者展示名以及系统分配的短 Slug 会公开发布到 GitHub 插件目录仓库与公共 API 中。请勿在插件包或元数据中包含任何密钥、密码或隐私数据。
        </p>
      </section>

      <section className={styles.section}>
        <h2>4. Data Sharing &amp; Retention / 数据共享与保留</h2>
        <p>
          We do not sell or rent user data. Authentication data is held only in your signed session cookie and, when
          you submit a plugin, in the public plugin ownership record linking the plugin ID to a derived author
          identifier and display handle. You can sign out at any time to clear your session cookie.
        </p>
        <p>
          我们不会出售或出租用户数据。登录信息仅存于签名会话 Cookie 中；提交插件时，仅会在公开的所有权记录中关联插件 ID 与派生作者标识。你可以随时退出登录以清除会话 Cookie。
        </p>
      </section>

      <section className={styles.section}>
        <h2>5. Deletion &amp; Contact / 数据删除与联系方式</h2>
        <p>
          To request removal of a plugin listing or associated account metadata, email{' '}
          <a href="mailto:raintrap341@gmail.com">raintrap341@gmail.com</a> or open an issue on{' '}
          <a href="https://github.com/turboism/turboism-plugin-directory/issues" target="_blank" rel="noopener noreferrer">
            GitHub Issues
          </a>
          .
        </p>
        <p>
          如需申请移除已提交的插件记录或相关账户元数据，请发送邮件至{' '}
          <a href="mailto:raintrap341@gmail.com">raintrap341@gmail.com</a> 或在 GitHub Issues 提交请求。
        </p>
      </section>
    </>
  );
}

function TermsContent() {
  return (
    <>
      <section className={styles.hero} aria-labelledby="terms-title">
        <p className={styles.eyebrow}>LEGAL · TERMS OF SERVICE</p>
        <h1 id="terms-title">
          Terms of Service
          <br />
          <em>服务条款</em>
        </h1>
        <p className={styles.lead}>
          Turboism (turboism.dev) &amp; Turboism Plugin Directory (turboism.dev/plugins) · Last updated: December 21, 2026
        </p>
      </section>

      <section className={styles.section}>
        <h2>1. Scope of Service / 服务范围</h2>
        <p>
          These terms govern your use of the Turboism website (<strong>turboism.dev</strong>) and the Turboism Plugin
          Directory (<strong>turboism.dev/plugins</strong>), including plugin browsing, downloads, and submissions.
        </p>
        <p>
          本条款适用于你对 Turboism 主站（<strong>turboism.dev</strong>）及插件目录（<strong>turboism.dev/plugins</strong>）的访问、下载与提交行为。
        </p>
      </section>

      <section className={styles.section}>
        <h2>2. Third-Party Plugins &amp; Disclaimer / 第三方插件与免责声明</h2>
        <p>
          Third-party plugins listed in the directory are uploaded by community authors and checked automatically by
          our App Bot for basic package structure and manifest format only. Listing or automated merging does{' '}
          <strong>not</strong> constitute a security audit, endorsement, or guarantee of compatibility or safety. You
          download and run third-party plugins at your own risk.
        </p>
        <p>
          插件目录中的第三方插件由社区作者提交，App Bot 仅进行基础包结构与清单格式校验并自动合并。上架不代表官方安全审计、背书或兼容性保证，下载与使用风险由用户自行承担。
        </p>
      </section>

      <section className={styles.section}>
        <h2>3. Acceptable Use &amp; Submissions / 使用规范与提交承诺</h2>
        <p>When submitting a plugin to the directory, you confirm that:</p>
        <ul className={styles.list}>
          <li>You own or have the necessary license to distribute all code and assets in the package.</li>
          <li>The package does not contain malware, credential stealers, or deceptive behavior.</li>
          <li>Metadata accurately describes the plugin without impersonating Turboism or another author.</li>
        </ul>
        <p>
          提交插件时，你确认拥有分发代码与资源的合法权利，包内不含恶意软件或窃取凭据行为，且元数据真实准确、不冒充官方或其他作者。
        </p>
      </section>

      <section className={styles.section}>
        <h2>4. Moderation &amp; Removal / 审核与下架</h2>
        <p>
          Maintainers reserve the right to remove, delist, or restrict any submission or plugin listing that violates
          these terms, applicable laws, intellectual property rights, or poses a security risk.
        </p>
        <p>
          维护者保留在发现违反本条款、适用法律、知识产权或存在安全风险时，下架或限制相关插件记录的权利。
        </p>
      </section>

      <section className={styles.section}>
        <h2>5. No Warranty / 无担保声明</h2>
        <p>
          Turboism and its Plugin Directory are provided &ldquo;as is&rdquo; without warranties of any kind, whether
          express or implied. To the fullest extent permitted by law, maintainers are not liable for any damages
          arising from the use of this site or any listed plugin.
        </p>
        <p>
          Turboism 及其插件目录按“现状”提供，不附带任何明示或默示担保。在法律允许的最大范围内，维护者不对因使用本网站或任何插件导致的损失承担责任。
        </p>
      </section>

      <section className={styles.section}>
        <h2>6. Contact / 联系方式</h2>
        <p>
          Questions regarding these terms may be sent to{' '}
          <a href="mailto:raintrap341@gmail.com">raintrap341@gmail.com</a> or posted on{' '}
          <a href="https://github.com/turboism/turboism-plugin-directory/issues" target="_blank" rel="noopener noreferrer">
            GitHub Issues
          </a>
          .
        </p>
        <p>
          如对本条款有任何疑问，请联系{' '}
          <a href="mailto:raintrap341@gmail.com">raintrap341@gmail.com</a> 或在 GitHub Issues 留言。
        </p>
      </section>
    </>
  );
}
