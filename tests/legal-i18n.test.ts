import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  LEGAL_EMAIL,
  LEGAL_ISSUES_URL,
  LEGAL_REPOSITORY_URL,
  legalCopy,
  type LegalBlock,
  type LegalDocument,
} from "../src/components/legal-copy";

const languages = ["en", "zh", "ja", "ko"] as const;

function blockShape(block: LegalBlock) {
  return block.kind === "p" ? "p" : `ul:${block.items.length}`;
}

function documentShape(doc: LegalDocument) {
  return doc.sections.map((section) => section.blocks.map(blockShape));
}

function links(doc: LegalDocument) {
  return doc.sections
    .flatMap((section) => section.blocks)
    .flatMap((block) => (block.kind === "p" ? block.segments : block.items.flat()))
    .flatMap((segment) =>
      typeof segment === "string" || segment.type !== "link" ? [] : [segment],
    );
}

test("legal documents keep one shared structure across every locale", () => {
  for (const kind of ["privacy", "terms"] as const) {
    const reference = documentShape(legalCopy.en[kind]);
    assert.equal(legalCopy.en[kind].sections.length, kind === "privacy" ? 5 : 6);
    for (const language of languages) {
      const doc = legalCopy[language][kind];
      assert.deepEqual(
        documentShape(doc),
        reference,
        `${language} ${kind} blocks must match English`,
      );
      assert.ok(doc.eyebrow.trim(), `${language} ${kind} eyebrow`);
      assert.ok(doc.title.primary.trim() && doc.title.accent.trim(), `${language} ${kind} title`);
      assert.ok(doc.lead.trim(), `${language} ${kind} lead states the scope`);
      assert.match(doc.updated, /2026/, `${language} ${kind} lead keeps the last-updated date`);
      for (const section of doc.sections) {
        assert.ok(section.heading.trim(), `${language} ${kind} section heading`);
        assert.ok(
          section.blocks.length > 0,
          `${language} ${kind} ${section.heading} must have content`,
        );
      }
    }
  }
});

test("Chinese, Japanese and Korean legal copy is actually translated", () => {
  const serialize = (language: (typeof languages)[number], kind: "privacy" | "terms") =>
    JSON.stringify({
      ...legalCopy[language][kind],
      footer: legalCopy[language].footer,
      actions: legalCopy[language].actions,
    });
  const han = /[\u4e00-\u9fff]/;
  const kana = /[\u3040-\u30ff]/;
  const hangul = /[\uac00-\ud7af]/;

  for (const kind of ["privacy", "terms"] as const) {
    assert.match(serialize("zh", kind), han);
    assert.doesNotMatch(serialize("zh", kind), kana);
    assert.match(serialize("ja", kind), kana);
    assert.match(serialize("ja", kind), han);
    assert.match(serialize("ko", kind), hangul);
    assert.doesNotMatch(serialize("ko", kind), kana);
    for (const language of ["zh", "ja", "ko"] as const) {
      assert.notEqual(legalCopy[language][kind].title.primary, legalCopy.en[kind].title.primary);
      assert.notEqual(
        legalCopy[language][kind].sections[0].heading,
        legalCopy.en[kind].sections[0].heading,
      );
      assert.notEqual(legalCopy[language].footer.label, legalCopy.en.footer.label);
    }
  }
});

test("legal pages keep their contact and repository destinations in every locale", () => {
  for (const language of languages) {
    for (const kind of ["privacy", "terms"] as const) {
      const hrefs = links(legalCopy[language][kind]).map((segment) => segment.href);
      assert.ok(hrefs.includes(LEGAL_ISSUES_URL), `${language} ${kind} links GitHub Issues`);
      assert.ok(
        hrefs.includes(`mailto:${LEGAL_EMAIL}`),
        `${language} ${kind} links the contact email`,
      );
      if (kind === "privacy")
        assert.ok(
          hrefs.includes(LEGAL_REPOSITORY_URL),
          `${language} privacy links the plugin repository`,
        );
    }
  }
});

test("the shared footer exposes localized privacy and terms entries", () => {
  const footer = readFileSync(
    new URL("../src/components/site-footer.tsx", import.meta.url),
    "utf8",
  );
  const shell = readFileSync(new URL("../src/brand/shell.tsx", import.meta.url), "utf8");
  const nav = JSON.parse(
    readFileSync(new URL("../src/brand/navigation.json", import.meta.url), "utf8"),
  ) as {
    labels: Record<(typeof languages)[number], { legal: string; privacy: string; terms: string }>;
  };

  assert.match(footer, /<BrandFooter\s+locale=\{lang\}\s*\/>/);
  assert.match(shell, /https:\/\/turboism\.dev\/privacy/);
  assert.match(shell, /https:\/\/turboism\.dev\/terms/);
  assert.match(shell, /className="tb-footer-legal"/);
  for (const language of languages) {
    const labels = legalCopy[language].footer;
    assert.equal(nav.labels[language].legal, labels.label, `${language} brand footer legal label`);
    assert.equal(
      nav.labels[language].privacy,
      labels.privacy,
      `${language} brand footer privacy label`,
    );
    assert.equal(nav.labels[language].terms, labels.terms, `${language} brand footer terms label`);
  }
});

test("legal disclosures stay aligned with plugin directory cookies, storage, and preflight scans", () => {
  const flattenDocument = (doc: LegalDocument) =>
    doc.sections
      .flatMap((section) => [
        section.heading,
        ...section.blocks.flatMap((block) =>
          (block.kind === "p" ? block.segments : block.items.flat()).map((segment) =>
            typeof segment === "string"
              ? segment
              : segment.type === "link"
                ? segment.label
                : segment.text,
          ),
        ),
      ])
      .join(" ");

  const requiredCookies = [
    "turboism_plugin_session",
    "turboism_plugin_oauth_flow",
    "tb_visitor_id",
    "turboism-language",
  ];
  const requiredTables = [
    "plugin_like_actors",
    "plugin_download_actors",
    "plugin_reviews",
    "plugin_review_replies",
    "plugin_visibility",
    "store_audit_log",
  ];
  const forbiddenPrivacyPhrases = [
    "held only in your signed session cookie",
    "仅保存在你的签名会话 Cookie 中",
    "署名付きセッション Cookie にのみ保持",
    "서명된 세션 쿠키에만 보관",
  ];
  const forbiddenTermsPhrases = [
    "for basic package structure and manifest format only",
    "仅进行基础包结构与清单格式校验",
    "パッケージ構造とマニフェスト形式の基本的な確認のみ",
    "패키지 구조와 매니페스트 형식만 기본적으로",
  ];

  for (const language of languages) {
    const privacyText = flattenDocument(legalCopy[language].privacy);
    const termsText = flattenDocument(legalCopy[language].terms);

    for (const cookie of requiredCookies) {
      assert.ok(
        privacyText.includes(cookie),
        `${language} privacy policy must disclose cookie ${cookie}`,
      );
    }
    for (const table of requiredTables) {
      assert.ok(
        privacyText.includes(table),
        `${language} privacy policy must disclose persisted table ${table}`,
      );
    }
    for (const phrase of forbiddenPrivacyPhrases) {
      assert.ok(
        !privacyText.includes(phrase),
        `${language} privacy policy must not contain outdated claim: ${phrase}`,
      );
    }

    assert.ok(termsText.includes("JVM"), `${language} terms must mention JVM bytecode scanning`);
    assert.ok(
      termsText.includes("Python AST"),
      `${language} terms must mention Python AST scanning`,
    );
    for (const phrase of forbiddenTermsPhrases) {
      assert.ok(
        !termsText.includes(phrase),
        `${language} terms must not contain outdated claim: ${phrase}`,
      );
    }
  }
});
