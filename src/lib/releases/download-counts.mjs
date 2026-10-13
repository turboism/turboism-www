import { API_ORIGIN } from './client.mjs';

const validVersion = version => typeof version === 'string' && version.length <= 96 &&
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/.test(version);
const count = value => value === null || (Number.isSafeInteger(value) && value >= 0);
const date = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
function require(ok) { if (!ok) throw new Error('Invalid download statistics'); }

/** Statistics are optional: never feed a failure back into release validation. */
export function validateDownloadCounts(value, version) {
  require(validVersion(version));
  const d = value;
  require(d && d.schemaVersion === 1 && d.version === version && d.tag === 'v' + version && d.unit === 'download_requests');
  require(['ready', 'partial'].includes(d.status));
  require(d.official && d.github && count(d.official.count) && count(d.github.count));
  require(d.official.since === null || date(d.official.since));
  require(d.github.asOf === null || date(d.github.asOf));
  require(d.official.count === null || date(d.official.since));
  require(d.github.count === null || date(d.github.asOf));
  require(d.official.dedupWindowSeconds === 1800 && date(d.asOf));
  const complete = d.official.count !== null && d.github.count !== null;
  const total = complete ? d.official.count + d.github.count : null;
  require(count(total) && d.total === total && (d.status === 'ready') === complete);
  let assets;
  if (d.assets !== undefined) {
    require(Array.isArray(d.assets) && d.assets.length === 4);
    const isNew = d.assets.some(a => a?.name === `TurboismInstaller-${version}-full.exe` || a?.name === `turboism-${version}-thin.zip`);
    const names = isNew
      ? [`TurboismInstaller-${version}-full.exe`,`TurboismInstaller-${version}-thin.exe`,`turboism-${version}-full.zip`,`turboism-${version}-thin.zip`]
      : [`TurboismInstaller-${version}.exe`,`TurboismInstaller-${version}.jar`,`turboism-${version}-full.zip`,`turboism-${version}-lite.zip`];
    const seen = new Set();
    assets = d.assets.map(a => {
      require(a && names.includes(a.name) && !seen.has(a.name)); seen.add(a.name);
      require(typeof a.sha256 === 'string' && /^[a-f0-9]{64}$/.test(a.sha256) && a.key === `files/${a.sha256}/${a.name}`);
      require(count(a.official) && count(a.github) && count(a.total));
      const expected = a.official === null || a.github === null ? null : a.official + a.github;
      require(count(expected) && a.total === expected);
      return {key:a.key,name:a.name,sha256:a.sha256,official:a.official,github:a.github,total:a.total};
    });
    for (const source of ['official','github']) {
      const values = assets.map(a=>a[source]);
      const sum = values.some(n=>n===null)?null:values.reduce((a,b)=>a+b,0);
      require(count(sum) && sum === d[source].count);
    }
  }
  return { schemaVersion: 1, status: d.status, version, tag: d.tag, unit: d.unit, total, ...(assets ? {assets} : {}),
    official: { count: d.official.count, since: d.official.since, dedupWindowSeconds: 1800 },
    github: { count: d.github.count, asOf: d.github.asOf }, asOf: d.asOf };
}

export async function loadDownloadCounts(version, fetcher = fetch, signal) {
  if (!validVersion(version) || signal?.aborted) return null;
  try {
    const timeout = AbortSignal.timeout(10000);
    const response = await fetcher(`${API_ORIGIN}/v1/downloads/${version}.json`, {
      headers: { Accept: 'application/json' }, redirect: 'error', cache: 'no-store',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json') || !response.body) return null;
    const reader = response.body.getReader(); let size = 0; const chunks = [];
    try {
      while (true) {
        const { done, value } = await reader.read(); if (done) break;
        size += value.length;
        if (size > 16384) { await reader.cancel(); return null; }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    if (signal?.aborted) return null;
    const bytes = new Uint8Array(size); let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    return validateDownloadCounts(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)), version);
  } catch { return null; }
}
