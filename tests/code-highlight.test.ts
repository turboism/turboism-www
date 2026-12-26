import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { highlightCode, type CodeToken } from "../src/components/code-highlight";
import { panelsCopy } from "../src/components/home-panels-copy";

const highlightSource = readFileSync(
  new URL("../src/components/code-highlight.ts", import.meta.url),
  "utf8",
);
const acpDemoSource = readFileSync(
  new URL("../src/components/acp-demo.tsx", import.meta.url),
  "utf8",
);
const panelsSource = readFileSync(
  new URL("../src/components/home-panels.tsx", import.meta.url),
  "utf8",
);
const homeCss = readFileSync(new URL("../src/app/violet-home.css", import.meta.url), "utf8");

function kinds(line: string, language: "java" | "python", word: string) {
  return highlightCode(line, language)
    .filter((token) => token.text === word)
    .map((token) => token.kind);
}

function textOf(tokens: CodeToken[]) {
  return tokens.map((token) => token.text).join("");
}

test("highlighting keeps every character of the line", () => {
  for (const locale of ["en", "zh", "ja", "ko"] as const) {
    for (const sample of panelsCopy[locale].sdk.code.langs) {
      for (const line of sample.lines) {
        assert.equal(
          textOf(highlightCode(line, sample.key)),
          line,
          `${locale} ${sample.key}: ${line}`,
        );
      }
    }
  }
});

test("Java sample highlights annotations, keywords, types and strings", () => {
  const annotation = '@TurboismPlugin(id = "hello", name = "Hello")';
  assert.deepEqual(kinds(annotation, "java", "@TurboismPlugin"), ["annotation"]);
  assert.deepEqual(kinds(annotation, "java", '"hello"'), ["string"]);
  assert.deepEqual(kinds(annotation, "java", "id"), ["plain"]);

  const declaration = "public final class HelloPlugin implements Plugin {";
  assert.deepEqual(kinds(declaration, "java", "public"), ["keyword"]);
  assert.deepEqual(kinds(declaration, "java", "final"), ["keyword"]);
  assert.deepEqual(kinds(declaration, "java", "class"), ["keyword"]);
  assert.deepEqual(kinds(declaration, "java", "implements"), ["keyword"]);
  assert.deepEqual(kinds(declaration, "java", "HelloPlugin"), ["type"]);
  assert.deepEqual(kinds(declaration, "java", "Plugin"), ["type"]);

  const call = '    ctx.ui().addPanel("Hello", new HelloPanel());';
  assert.deepEqual(kinds(call, "java", "ui"), ["method"]);
  assert.deepEqual(kinds(call, "java", "addPanel"), ["method"]);
  assert.deepEqual(kinds(call, "java", "new"), ["keyword"]);
  assert.deepEqual(kinds(call, "java", "HelloPanel"), ["type"]);
  assert.deepEqual(kinds(call, "java", '"Hello"'), ["string"]);
});

test("Python sample highlights keywords, types, built-ins and calls", () => {
  const importLine = "from turboism import TurboismPlugin";
  assert.deepEqual(kinds(importLine, "python", "from"), ["keyword"]);
  assert.deepEqual(kinds(importLine, "python", "import"), ["keyword"]);
  assert.deepEqual(kinds(importLine, "python", "turboism"), ["plain"]);
  assert.deepEqual(kinds(importLine, "python", "TurboismPlugin"), ["type"]);

  const signature = "    def on_enable(self, ctx):";
  assert.deepEqual(kinds(signature, "python", "def"), ["keyword"]);
  assert.deepEqual(kinds(signature, "python", "on_enable"), ["method"]);
  assert.deepEqual(kinds(signature, "python", "self"), ["builtin"]);
  assert.deepEqual(kinds(signature, "python", "ctx"), ["plain"]);

  const body = '        ctx.ui.add_panel("Hello", HelloPanel())';
  assert.deepEqual(kinds(body, "python", "add_panel"), ["method"]);
  assert.deepEqual(kinds(body, "python", "HelloPanel"), ["type"]);
  assert.deepEqual(kinds(body, "python", '"Hello"'), ["string"]);
});

test("comments and numbers are classified per language", () => {
  assert.deepEqual(kinds("// hello", "java", "// hello"), ["comment"]);
  assert.deepEqual(kinds("# hello", "python", "# hello"), ["comment"]);
  assert.deepEqual(kinds("  return 42;", "java", "42"), ["number"]);
  assert.deepEqual(kinds("    x = 3.5", "python", "3.5"), ["number"]);
  assert.deepEqual(kinds("", "java", ""), []);
});

test("the code card renders highlight tokens for both languages", () => {
  assert.match(panelsSource, /highlightCode\(line, active\.key\)/);
  assert.match(panelsSource, /vh-code-\$\{token\.kind\}/);
  for (const kind of [
    "keyword",
    "type",
    "annotation",
    "string",
    "number",
    "method",
    "builtin",
    "comment",
  ]) {
    assert.match(homeCss, new RegExp(`\.vh-code-${kind} \{ color:`), `${kind} token color`);
  }
});

test("highlightCode reuses precompiled per-language regexes with deterministic output", () => {
  assert.match(highlightSource, /const TOKEN_PATTERNS: Record<CodeLanguage, RegExp> = \{/);
  const highlightBody = highlightSource.slice(
    highlightSource.indexOf("export function highlightCode"),
  );
  assert.doesNotMatch(highlightBody, /new RegExp\(/);

  const javaLine = '@TurboismPlugin(id = "hello") // comment';
  const pythonLine = "def on_enable(self, ctx): # comment";
  const firstJava = highlightCode(javaLine, "java");
  const firstPython = highlightCode(pythonLine, "python");

  for (let i = 0; i < 5; i += 1) {
    assert.deepEqual(highlightCode(javaLine, "java"), firstJava);
    assert.deepEqual(highlightCode(pythonLine, "python"), firstPython);
  }
});

test("homepage showcase panels are memoized and DocPanel caches highlighted lines", () => {
  assert.match(acpDemoSource, /export const AcpDemo = memo\(/);
  assert.match(panelsSource, /const PerfPanel = memo\(/);
  assert.match(panelsSource, /const FeaturesPanel = memo\(/);
  assert.match(panelsSource, /const DocPanel = memo\(/);
  assert.match(
    panelsSource,
    /const highlightedLines = useMemo\(\s*\(\) => active\.lines\.map\(\(line\) => highlightCode\(line, active\.key\)\),\s*\[active\],\s*\);/,
  );
});
