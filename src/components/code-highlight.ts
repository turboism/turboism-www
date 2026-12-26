export type CodeLanguage = "java" | "python";

export type CodeTokenKind =
  | "plain"
  | "keyword"
  | "type"
  | "annotation"
  | "string"
  | "number"
  | "method"
  | "builtin"
  | "comment";

export type CodeToken = { text: string; kind: CodeTokenKind };

const JAVA_KEYWORDS = new Set([
  "abstract",
  "assert",
  "boolean",
  "break",
  "byte",
  "case",
  "catch",
  "char",
  "class",
  "const",
  "continue",
  "default",
  "do",
  "double",
  "else",
  "enum",
  "extends",
  "final",
  "finally",
  "float",
  "for",
  "goto",
  "if",
  "implements",
  "import",
  "instanceof",
  "int",
  "interface",
  "long",
  "native",
  "new",
  "package",
  "private",
  "protected",
  "public",
  "record",
  "return",
  "sealed",
  "short",
  "static",
  "strictfp",
  "super",
  "switch",
  "synchronized",
  "this",
  "throw",
  "throws",
  "transient",
  "try",
  "var",
  "void",
  "volatile",
  "while",
]);

const PYTHON_KEYWORDS = new Set([
  "False",
  "None",
  "True",
  "and",
  "as",
  "assert",
  "async",
  "await",
  "break",
  "class",
  "continue",
  "def",
  "del",
  "elif",
  "else",
  "except",
  "finally",
  "for",
  "from",
  "global",
  "if",
  "import",
  "in",
  "is",
  "lambda",
  "nonlocal",
  "not",
  "or",
  "pass",
  "raise",
  "return",
  "try",
  "while",
  "with",
  "yield",
]);

const PYTHON_BUILTINS = new Set([
  "self",
  "cls",
  "print",
  "len",
  "range",
  "super",
  "str",
  "int",
  "float",
  "list",
  "dict",
  "set",
  "tuple",
]);

function classify(word: string, rest: string, language: CodeLanguage): CodeTokenKind {
  if ((language === "java" ? JAVA_KEYWORDS : PYTHON_KEYWORDS).has(word)) return "keyword";
  if (language === "python" && PYTHON_BUILTINS.has(word)) return "builtin";
  if (/^[A-Z]/.test(word)) return "type";
  if (/^[ \t]*\(/.test(rest)) return "method";
  return "plain";
}

function createTokenPattern(comment: string): RegExp {
  return new RegExp(
    `${comment}|"(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|@[A-Za-z_][\\w.]*|\\d[\\w.]*|[A-Za-z_$][\\w$]*|\\s+|.`,
    "g",
  );
}

const TOKEN_PATTERNS: Record<CodeLanguage, RegExp> = {
  java: createTokenPattern("\\/\\/[^\\n]*"),
  python: createTokenPattern("#[^\\n]*"),
};

export function highlightCode(line: string, language: CodeLanguage): CodeToken[] {
  if (!line) return [];
  const pattern = TOKEN_PATTERNS[language];
  const tokens: CodeToken[] = [];
  let cursor = 0;
  for (const match of line.matchAll(pattern)) {
    const text = match[0];
    const index = match.index ?? cursor;
    if (index > cursor) tokens.push({ text: line.slice(cursor, index), kind: "plain" });
    let kind: CodeTokenKind = "plain";
    if (text.startsWith("//") || text.startsWith("#")) kind = "comment";
    else if (text.startsWith('"') || text.startsWith("'")) kind = "string";
    else if (text.startsWith("@")) kind = "annotation";
    else if (/^\d/.test(text)) kind = "number";
    else if (/^[A-Za-z_$]/.test(text))
      kind = classify(text, line.slice(index + text.length), language);
    tokens.push({ text, kind });
    cursor = index + text.length;
  }
  if (cursor < line.length) tokens.push({ text: line.slice(cursor), kind: "plain" });
  return tokens;
}
