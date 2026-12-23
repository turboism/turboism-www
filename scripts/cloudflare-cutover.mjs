import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";

const API_ORIGIN = "https://api.cloudflare.com/client/v4";
const WORKER_NAME = "turboism-www";
const HOSTNAME = "turboism.dev";

if (import.meta.url === new URL(process.argv[1], "file:").href) {
  const command = process.argv[2];
  const operation =
    command === "deploy"
      ? deploy()
      : command === "rollback"
        ? rollback()
        : Promise.reject(new Error("Usage: node scripts/cloudflare-cutover.mjs deploy|rollback"));
  operation.catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

async function deploy() {
  const alias = previewAlias();
  const versions = JSON.parse(runOutput(["versions", "list", "--name", WORKER_NAME, "--json"]));
  const staged = versions.find((version) => version.annotations?.["workers/tag"] === alias);
  if (staged === undefined || typeof staged.id !== "string") {
    throw new Error(`Unable to resolve staged Worker version ${alias}.`);
  }

  const status = JSON.parse(runOutput(["deployments", "status", "--name", WORKER_NAME, "--json"]));
  const previousVersion = activeVersion(status);
  if (previousVersion !== null) appendOutput("previous_version", previousVersion);

  runWrangler([
    "versions",
    "deploy",
    "--version-id",
    staged.id,
    "--percentage",
    "100",
    "--message",
    `Promote ${requireValue("GITHUB_SHA")}`,
    "--yes",
  ]);
  runNode("scripts/verify-production.mjs", [], {
    SITE_ORIGIN: `https://${HOSTNAME}`,
    UPDATES_ORIGIN: "https://updates.turboism.dev",
  });
  const manifestUrl = stableManifestUrl();
  if (manifestUrl !== null) runNode("scripts/verify-release-assets.mjs", [manifestUrl]);
}

async function rollback() {
  const previousVersion = process.env.PREVIOUS_VERSION ?? "";
  if (previousVersion !== "") {
    runWrangler([
      "rollback",
      previousVersion,
      "--message",
      `Rollback ${process.env.GITHUB_SHA ?? "failed deployment"}`,
      "--yes",
    ]);
    return;
  }
  const accountId = requireValue("CLOUDFLARE_ACCOUNT_ID");
  const domain = await workerDomain(accountId);
  if (domain !== null) {
    await cloudflareApi(`/accounts/${accountId}/workers/domains/${domain.id}`, {
      method: "DELETE",
    });
  }
  console.error(
    "Initial cutover was detached. Restore the reviewed Vercel CNAME immediately using the production runbook.",
  );
}

function stableManifestUrl() {
  const output = execFileSync("node", ["scripts/extract-release-manifest.mjs"], {
    cwd: process.cwd(),
    env: process.env,
    encoding: "utf8",
  }).trim();
  const lastLine = output.split("\n").at(-1) ?? "";
  return lastLine.startsWith("https://") ? lastLine : null;
}

function activeVersion(status) {
  if (!Array.isArray(status.versions)) return null;
  const active =
    status.versions.find((version) => version.percentage === 100) ?? status.versions[0];
  return typeof active?.version_id === "string" ? active.version_id : null;
}

async function workerDomain(accountId) {
  const domains = await cloudflareApi(`/accounts/${accountId}/workers/domains`);
  return domains.find((domain) => domain.hostname === HOSTNAME) ?? null;
}

async function cloudflareApi(path, init = {}) {
  const response = await fetch(`${API_ORIGIN}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${requireValue("CLOUDFLARE_API_TOKEN")}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  const body = await response.json();
  if (!response.ok || body.success !== true) {
    throw new Error(`Cloudflare API request failed: ${JSON.stringify(body.errors ?? body)}`);
  }
  return body.result;
}

function previewAlias() {
  return `release-${requireValue("GITHUB_SHA")}`.slice(0, 20);
}

function runWrangler(args) {
  execFileSync("npx", ["wrangler", ...args], {
    cwd: process.cwd(),
    env: process.env,
    stdio: "inherit",
  });
}

function runOutput(args) {
  return execFileSync("npx", ["wrangler", ...args], {
    cwd: process.cwd(),
    env: process.env,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
}

function runNode(script, args, extraEnv = {}) {
  execFileSync("node", [script, ...args], {
    cwd: process.cwd(),
    env: { ...process.env, ...extraEnv },
    stdio: "inherit",
  });
}

function appendOutput(name, value) {
  appendFileSync(requireValue("GITHUB_OUTPUT"), `${name}=${value}\n`, "utf8");
}

function requireValue(name) {
  const value = process.env[name];
  if (value === undefined || value === "") throw new Error(`${name} is required.`);
  return value;
}
