import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const script = fileURLToPath(new URL('../scripts/verify-vercel-stage.mjs', import.meta.url));
const origin = 'https://stage-fixture.vercel.app';
// This is a test sentinel, not an access token. No network is used by these tests.
const credential = 'test-only-vercel-credential';
const shim = `
const fs = require('node:fs');
const args = process.argv.slice(2);
fs.appendFileSync(process.env.STAGE_ARGS_LOG, JSON.stringify({ args, authenticated: Boolean(process.env.VERCEL_TOKEN) }) + '\\n');
if (process.env.STAGE_FAIL === '1') { console.error('simulated transport failure'); process.exit(22); }
if (args[0] !== 'curl') process.exit(2);
switch (args[1]) {
  case '/': process.stdout.write('<h1 id="violet-heading">Just create.</h1><a class="vh-primary" href="/download">Download</a><link rel="stylesheet" href="/_next/static/test.css">'); break;
  case '/_next/static/test.css': process.stdout.write('--font-violet-latin;--font-violet-zh;--font-violet-ja;text-underline-offset'); break;
  case '/download': process.stdout.write('Turboism'); break;
  default: process.exit(22);
}
`;

function run(options: { token?: string; fail?: boolean; url?: string } = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'turboism-stage-test-'));
  const log = join(directory, 'args.jsonl');
  try {
    writeFileSync(join(directory, 'vercel'), `#!${process.execPath}\n${shim}`, { mode: 0o700 });
    const result = spawnSync(process.execPath, [script, options.url ?? origin], {
      encoding: 'utf8', timeout: 20000,
      env: { ...process.env, PATH: `${directory}${delimiter}${process.env.PATH ?? ''}`,
        VERCEL_TOKEN: options.token ?? credential, STAGE_ARGS_LOG: log, STAGE_FAIL: options.fail ? '1' : '0' },
    });
    const calls: { args: string[]; authenticated: boolean }[] = existsSync(log)
      ? readFileSync(log, 'utf8').trim().split('\n').map(line => JSON.parse(line)) : [];
    return { ...result, calls };
  } finally { rmSync(directory, { recursive: true, force: true }); }
}

test('staged requests inherit authentication without forwarding the token to curl', () => {
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.calls.map(call => call.args[1]), ['/', '/_next/static/test.css', '/download']);
  for (const call of result.calls) {
    assert.equal(call.authenticated, true);
    assert.deepEqual(call.args, ['curl', call.args[1], '--deployment', origin,
      '--', '--fail', '--silent', '--show-error', '--max-time', '45']);
  }
});

test('missing authentication fails before running the CLI', () => {
  const result = run({ token: '' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /VERCEL_TOKEN is required/);
  assert.equal(result.calls.length, 0);
});

test('a transport failure blocks promotion without exposing the credential in errors', () => {
  const result = run({ fail: true });
  assert.notEqual(result.status, 0);
  assert.equal(result.calls.length, 1);
  assert.match(result.stderr, /simulated transport failure/);
  assert.equal(result.stderr.includes(credential), false);
});

test('unapproved deployment origins fail before executing a request', () => {
  for (const url of ['http://stage-fixture.vercel.app', 'https://example.invalid']) {
    const result = run({ url });
    assert.notEqual(result.status, 0);
    assert.equal(result.calls.length, 0);
  }
});
