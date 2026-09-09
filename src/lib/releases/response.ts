import { type ChannelDataResult, type ReleaseArtifact } from '../../data/releases';
export type DownloadKind = 'windows-installer' | 'java-installer' | 'full' | 'lite';
export interface DownloadAsset extends ReleaseArtifact {
  kind: DownloadKind;
  platform: 'windows' | null;
  architecture: null;
  sources: Array<{ id: 'updates' | 'github'; url: string }>;
  checksum: ReleaseArtifact;
}
function kindOf(name: string): DownloadKind {
  if (name.endsWith('.exe')) return 'windows-installer';
  if (name.endsWith('.jar')) return 'java-installer';
  return name.endsWith('-full.zip') ? 'full' : 'lite';
}
export function createUpdateDocument(result: ChannelDataResult) {
  const common = { schemaVersion: 1 as const, channel: result.channel, metadataUrl: `https://updates.turboism.dev/turboism/channels/${result.channel}/latest.json` };
  if (result.status === 'unavailable') return { ...common, status: 'unavailable' as const, release: null, error: { code: result.code, retryAfterSeconds: 60 } };
  if (result.status === 'not_published') return { ...common, status: 'not_published' as const, updatedAt: result.updatedAt, release: null };
  const release = result.data.release;
  const assets: DownloadAsset[] = release.assets.filter(a => !a.name.endsWith('.sha256')).map(asset => {
    const checksum = release.assets.find(a => a.name === `${asset.name}.sha256`);
    if (!checksum) throw new Error('Required checksum sidecar missing');
    return { ...asset, kind: kindOf(asset.name), platform: asset.name.endsWith('.exe') ? 'windows' : null, architecture: null,
      sources: [ { id: 'updates', url: asset.url }, { id: 'github', url: `https://github.com/turboism/Turboism/releases/download/${release.tag}/${encodeURIComponent(asset.name)}` } ], checksum };
  });
  return { ...common, status: 'ready' as const, updatedAt: result.pointer.updatedAt,
    release: { version: release.version, tag: release.tag, publishedAt: release.publishedAt, sourceRevision: release.sourceRevision,
      manifest: { url: result.pointer.releaseManifest, sha256: result.pointer.releaseManifestSha256 }, provenance: release.provenance,
      githubReleaseUrl: release.githubReleaseUrl, changelogUrl: release.changelogUrl, compatibility: null, notes: result.data.notes ?? null, assets } };
}
export type UpdateDocument = ReturnType<typeof createUpdateDocument>;
export const updateHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'If-None-Match',
  'Access-Control-Expose-Headers': 'ETag, Retry-After',
  'X-Content-Type-Options': 'nosniff',
  'Content-Type': 'application/json; charset=utf-8',
};
export async function respondToUpdate(request: Request, result: ChannelDataResult) {
  const text = JSON.stringify(createUpdateDocument(result));
  const headers = new Headers(updateHeaders);
  if (result.status === 'unavailable') {
    headers.set('Cache-Control', 'no-store'); headers.set('Retry-After', '60');
    return new Response(request.method === 'HEAD' ? null : text, { status: 503, headers });
  }
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  const etag = '"' + Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('') + '"';
  headers.set('ETag', etag);
  headers.set('Cache-Control', 'public, max-age=0, s-maxage=60, must-revalidate');
  const matches = (request.headers.get('If-None-Match') ?? '').split(',').some(value => value.trim() === '*' || value.trim().replace(/^W\//, '') === etag);
  return new Response(matches || request.method === 'HEAD' ? null : text, { status: matches ? 304 : 200, headers });
}
