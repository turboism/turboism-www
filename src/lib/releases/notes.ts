import type { ReleaseManifest } from '../../data/releases';
export function extractVersionNotes(markdown:string, version:string):string|null {
  const lines=markdown.split(/\r?\n/);
  const heading = `## [${version}]`;
  const start=lines.findIndex(line=>line.startsWith(heading) && (line.length===heading.length || /\s/.test(line[heading.length]??'')));
  if(start<0)return null;
  let end=start+1;while(end<lines.length && !/^##\s/.test(lines[end]))end++;
  const section=lines.slice(start+1,end).join('\n').trim();
  return section && section.length<=24000 ? section : null;
}
/** Fixed repository + already validated immutable source SHA: never fetch an arbitrary manifest URL. */
export async function loadReleaseNotes(release:ReleaseManifest):Promise<string|null> {
  if(!/^[a-f0-9]{40}$/.test(release.sourceRevision))return null;
  try {
    const response=await fetch(`https://raw.githubusercontent.com/turboism/Turboism/${release.sourceRevision}/CHANGELOG.md`,{redirect:'error',signal:AbortSignal.timeout(5000),next:{revalidate:3600}});
    if(!response.ok || !response.body)return null;
    const reader=response.body.getReader();const chunks:Uint8Array[]=[];let size=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>512*1024){await reader.cancel();return null;}chunks.push(value);}}finally{reader.releaseLock();}
    const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
    return extractVersionNotes(new TextDecoder('utf-8',{fatal:true}).decode(bytes),release.version);
  } catch { return null; }
}
