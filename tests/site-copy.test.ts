import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const hero = readFileSync("src/components/violet-hero.tsx", "utf8");
const heroActions = readFileSync("src/components/violet-hero-actions.tsx", "utf8");
const sponsor = readFileSync("src/components/sponsor-page.tsx", "utf8");
const about = readFileSync("src/components/about-page.tsx", "utf8");
test("homepage removes the requested supporting lines rather than leaving empty layout elements", () => {
  assert.doesNotMatch(hero, /为 Live2D Cubism，多添一点可能|少一点重复，把时间留给真正喜欢的事/);
  assert.doesNotMatch(hero, /className="vh-lead"|text\.description\[1\]/);
  assert.match(hero, /工具、插件与自动化/);
  assert.match(heroActions, /className="vh-primary"/);
  assert.match(heroActions, /className="vh-secondary"/);
});
test("sponsor copy explains personal maintenance and removes the optional note and acknowledgements CTA", () => {
  assert.match(sponsor, /And I do appreciate you being round\./);
  assert.doesNotMatch(sponsor, /MADE POSSIBLE BY YOU|여러분 덕분에 가능합니다|eyebrow/);
  assert.doesNotMatch(sponsor, /让创作|Keep .*creating|創作を|창작을/);
  assert.doesNotMatch(
    sponsor,
    /每一份支持，都让这个项目多一点继续打磨的空间|自愿支持，金额由你决定|看看一起走来的人/,
  );
  assert.doesNotMatch(
    sponsor,
    /text\.note|text\.thanks|href="\/thanks"|同样珍贵|前往 GitHub|感谢你，让更多可能慢慢发生/,
  );
  assert.match(sponsor, /https:\/\/ifdian\.net\/a\/raintrap341/);
  assert.match(sponsor, /https:\/\/ko-fi\.com\/raintrap341/);
  assert.match(sponsor, /https:\/\/app\.unifans\.io\/c\/raintrap341/);
  assert.match(sponsor, /https:\/\/github\.com\/turboism\/Turboism/);
  assert.match(sponsor, /通过 GitHub Star 支持/);
  assert.match(sponsor, /通过 Ko-fi 支持/);
});
test("sponsor page uses the shared fluid marketing viewport shell without locking scroll", () => {
  const css = readFileSync("src/components/sponsor-page.module.css", "utf8");
  const shellCss = readFileSync("src/components/marketing-viewport-shell.module.css", "utf8");
  assert.doesNotMatch(css, /html:has\(\.tb-sponsor-page\)/);
  assert.doesNotMatch(css, /max-height:\s*calc\(100dvh/);
  assert.match(shellCss, /min-height:\s*calc\(100dvh - var\(--tb-announcement-height, 0px\)\)/);
  assert.match(shellCss, /overflow-x:\s*clip/);
  assert.match(sponsor, /MarketingViewportShell/);
  assert.match(sponsor, /tb-sponsor-page/);
});
test("about page merges the maintainer section into one pricing question and keeps support links", () => {
  assert.doesNotMatch(about, /openTitle|Who makes it\?|谁在维护|誰が作っている|누가 만드나요/);
  assert.doesNotMatch(about, /Is it paid\?|这是收费的吗|有料ですか|유료인가요/);
  assert.doesNotMatch(about, /本可以私下收费分发它|心血を注いできたのだから|많은 정성을 쏟았기에/);
  assert.doesNotMatch(
    about,
    /为什么？|Why\?|なぜ？|왜요\?|爱, 花朵, 猫咪, 石头, 巧克力|Love, flowers, cats, stones, chocolate/,
  );
  assert.match(about, /我需要付费吗？/);
  assert.match(
    about,
    /这是一个目前由我个人维护的开源免费软件, 你不需要付费才能使用。我把它分享给你，这是一束来自另一个人的花。/,
  );
  assert.match(
    about,
    /currently maintained by me personally, and you do not need to pay to use it\. I am sharing it with you: a bouquet from another person\./,
  );
  assert.match(about, /現在私個人でメンテナンスしているオープンソースの無料ソフトウェアで/);
  assert.match(about, /현재 저 개인이 유지·관리하고 있는 오픈소스 무료 소프트웨어이며/);
  assert.match(about, /href="\/sponsor"/);
  assert.match(about, /https:\/\/www\.raintrap341\.com\//);
});

test("SEO metadata, update API docs, download/about links, and roadmap stay aligned with shipped releases", () => {
  const seo = readFileSync("src/lib/seo.ts", "utf8");
  const updateApi = readFileSync("public/download/update-api.md", "utf8");
  const downloadPage = readFileSync("src/components/download-page.tsx", "utf8");
  const roadmapSource = readFileSync("src/data/roadmap.ts", "utf8");

  assert.match(seo, /operatingSystem:\s*"Windows"/);
  assert.doesNotMatch(seo, /operatingSystem:\s*"Windows,\s*macOS"/);

  assert.match(updateApi, /0\.70\.16.*Stable.*offline GraalJS/);
  assert.match(updateApi, /0\.70\.17\+.*Beta and nightly.*out-of-process Python SDK runtime/);

  assert.match(
    downloadPage,
    /channel === 'beta' \? `\/docs\/\$\{lang\}\/beta\/use\/overview` : `\/docs\/\$\{lang\}\/use\/overview`/,
  );
  assert.match(downloadPage, /defaultCompatibilityUrl\(lang\)/);
  assert.doesNotMatch(downloadPage, /DEFAULT_COMPATIBILITY_URL/);

  assert.match(about, /docsPath\(lang\)/);
  assert.match(about, /docsPath\(lang,\s*href\)/);
  assert.match(about, /"build-a-plugin\/overview"/);
  assert.doesNotMatch(about, /https:\/\/turboism\.dev\/docs/);
  assert.doesNotMatch(about, /currently a placeholder|目前仅作为占位|プレースホルダー|자리 표시자/);

  for (const shipped of [
    "Plugin SDK",
    "Plugin Directory",
    "MCP integration",
    "AI-assisted Cubism operation",
  ]) {
    assert.doesNotMatch(
      roadmapSource,
      new RegExp(`"${shipped}"`),
      `roadmap.ts must not list shipped "${shipped}" as future work`,
    );
  }
});
