import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const source = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/brand");
const args = process.argv.slice(2);
const check = args.includes("--check");
const roots = args.filter((x) => x !== "--check");
if (!roots.length)
  throw new Error(
    "Pass explicit sibling checkout directories; use --check for a read-only comparison.",
  );
let failures = 0;
for (const root of roots) {
  const target = path.resolve(root);
  await access(path.join(target, "package.json"));
  const directory = path.join(target, "brand");
  if (!check) await mkdir(directory, { recursive: true });
  for (const file of [
    "brand.css",
    "typography.css",
    "fonts.ts",
    "navigation.json",
    "navigation.mjs",
    "navigation.d.mts",
    "announcement-banner.tsx",
    "shell.tsx",
    "menu.mjs",
    "menu.d.mts",
    "github-stars.mjs",
    "github-stars.d.mts",
    "language-preference.mjs",
    "language-preference.d.mts",
    "qq.mjs",
    "qq.d.mts",
    "static-header.mjs",
    "verify-browser.mjs",
    "brand.test.mjs",
    "qq-explicit.test.mjs",
    "retirement.test.mjs",
    "README.md",
  ]) {
    const content = await readFile(path.join(source, file), "utf8");
    if (check) {
      const existing = await readFile(path.join(directory, file), "utf8").catch(() => null);
      if (existing !== content) {
        failures++;
        console.error(`Brand drift: ${path.join(directory, file)}`);
      }
    } else await writeFile(path.join(directory, file), content);
  }
}
process.exitCode = failures ? 1 : 0;
