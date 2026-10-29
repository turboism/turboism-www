/**
 * Browser-only, conservative mirror chooser.
 * No HEAD/GET touching the counted /v1/downloads/start route during probes.
 * A nonzero Range request is explicitly ineligible for release-API counting.
 * A fresh page starts with the original official URL: probes never delay a click.
 */
export const PROBE_OFFSET = 1;
export const PROBE_BYTES = 262144; // 256 KiB per path, ~512 KiB total
export const PROBE_TIMEOUT_MS = 4500;
export const EDGE_ORIGIN = 'https://dl.turboism.dev';
const CHANNELS = new Set(['stable', 'beta', 'nightly']);

export function mirrorCandidates(asset, channel) {
  if (!CHANNELS.has(channel) || !asset ||
      !/^[a-f0-9]{64}$/.test(asset.sha256) ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(asset.name) ||
      asset.key !== `files/${asset.sha256}/${asset.name}` ||
      !Number.isSafeInteger(asset.size) || asset.size <= PROBE_BYTES + PROBE_OFFSET) return null;
  const official = `https://api.turboism.dev/${asset.key}`;
  if (!asset.sources?.some(s => s.id === 'official' && s.url === official)) return null;
  return { official, edge: `${EDGE_ORIGIN}/${channel}/${asset.key}` };
}

export function selectMeasuredRoute(official, edge) {
  // Probe failures, unknown timing, near ties or excessive CDN handshake:
  // keep the working legacy route rather than forcing Cloudflare on bad ISPs.
  if (!edge?.ok) return 'official';
  if (!official?.ok) return 'edge';
  if (!Number.isFinite(edge.ms) || !Number.isFinite(official.ms)) return 'official';
  // Reserve ~400 ms for the noncacheable API start + 302 in the real download.
  // Require both a useful absolute and relative gain before changing defaults.
  return (edge.ms + 400 < official.ms * 0.85 && official.ms - edge.ms > 500)
    ? 'edge' : 'official';
}

/**
 * GET only 256 KiB at offset 1; a bytes=0- request would be treated as a
 * download start by the Durable Object. Consume EVERY byte to avoid using a
 * header-only timing as a throughput measurement. No opaque/no-cors fallback.
 */
export async function probeMirror(url, size, fetcher = fetch, externalSignal) {
  const last = Math.min(PROBE_OFFSET + PROBE_BYTES - 1, size - 1);
  const expected = last - PROBE_OFFSET + 1;
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (externalSignal?.aborted) return {ok:false,reason:'aborted'};
  externalSignal?.addEventListener('abort', abort, {once:true});
  const timeout = setTimeout(abort, PROBE_TIMEOUT_MS);
  const start = performance.now();
  try {
    const response = await fetcher(url, {
      method:'GET', headers:{Range:`bytes=${PROBE_OFFSET}-${last}`},
      credentials:'omit', redirect:'error', signal:controller.signal,
    });
    if (response.status !== 206 ||
        response.headers.get('content-range') !== `bytes ${PROBE_OFFSET}-${last}/${size}` ||
        !response.body) {
      await response.body?.cancel();
      return {ok:false,reason:'invalid-range'};
    }
    let received = 0;
    const reader = response.body.getReader();
    try {
      while (true) {
        const {done,value} = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (received > expected) {await reader.cancel();return {ok:false,reason:'oversized'};}
      }
    } finally {reader.releaseLock();}
    if (received !== expected) return {ok:false,reason:'truncated'};
    return {ok:true,ms:performance.now()-start,bytes:received};
  } catch {
    return {ok:false,reason:controller.signal.aborted?'timeout-or-abort':'network'};
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener('abort', abort);
  }
}

export async function chooseDownloadRoute(asset, channel, fetcher = fetch, signal) {
  const urls = mirrorCandidates(asset, channel);
  if (!urls || signal?.aborted) return 'official';
  const [official, edge] = await Promise.all([
    probeMirror(urls.official, asset.size, fetcher, signal),
    probeMirror(urls.edge, asset.size, fetcher, signal),
  ]);
  return signal?.aborted ? 'official' : selectMeasuredRoute(official,edge);
}
