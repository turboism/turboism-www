import { createHash } from 'node:crypto';
import type { ReleaseChannel } from '../../src/lib/releases/version';
const origin='https://updates.turboism.dev';
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
export function fixture(version='1.2.3', channel:ReleaseChannel='stable') {
 const names=[`TurboismInstaller-${version}.exe`,`TurboismInstaller-${version}.jar`,`turboism-${version}-full.zip`,`turboism-${version}-lite.zip`].flatMap(n=>[n,n+'.sha256']);
 const release={schemaVersion:2 as const,product:'turboism' as const,version,tag:`v${version}`,sourceRevision:'a'.repeat(40),publishedAt:'2026-09-01T00:00:00.000Z',githubReleaseUrl:`https://github.com/turboism/Turboism/releases/tag/v${version}`,changelogUrl:`https://github.com/turboism/Turboism/blob/v${version}/CHANGELOG.md`,provenance:{repository:'turboism/Turboism',workflow:'.github/workflows/release.yml',runId:'123',runAttempt:1},assets:names.map((name,i)=>({name,key:`turboism/releases/${version}/${name}`,url:`${origin}/turboism/releases/${version}/${name}`,mediaType:'application/octet-stream',size:100+i,sha256:'b'.repeat(64)}))};
 const json=JSON.stringify(release);
 const pointer={schemaVersion:2 as const,channel,version,releaseManifest:`${origin}/turboism/releases/${version}/release.json`,releaseManifestSha256:hash(json),updatedAt:'2026-09-01T00:01:00.000Z'};
 return {release,json,pointer};
}
