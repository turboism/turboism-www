import type { MirrorPlan } from './mirror';
/** The operator must use already published, unchanged GitHub assets, not a new local build. */
export async function verifyGithubEvidence(plan:MirrorPlan) {
  const prefix='https://api.github.com/repos/turboism/Turboism';
  async function get(path:string):Promise<Record<string,unknown>> {
    const response=await fetch(prefix+path,{redirect:'error',signal:AbortSignal.timeout(30000),headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(process.env.GITHUB_TOKEN?{Authorization:`Bearer ${process.env.GITHUB_TOKEN}`}:{})}});
    if(!response.ok)throw new Error(`GitHub evidence lookup failed: HTTP ${response.status}`);
    const text=await response.text();if(text.length>1024*1024)throw new Error('GitHub evidence response too large');
    return JSON.parse(text);
  }
  const {release}=plan;
  const published=await get(`/releases/tags/${release.tag}`);
  if(published.draft!==false || published.prerelease!==(plan.channel==='beta') || published.tag_name!==release.tag || !published.published_at)throw new Error('GitHub release has not been published to the requested channel');
  if(!Array.isArray(published.assets) || published.assets.length!==8)throw new Error('GitHub must contain the eight reviewed assets');
  for(const asset of release.assets) {
    const found=published.assets.find((a:Record<string,unknown>)=>a.name===asset.name);
    if(!found || found.state!=='uploaded' || found.size!==asset.size || found.digest!==`sha256:${asset.sha256}`)throw new Error(`GitHub asset identity mismatch: ${asset.name}`);
  }
  const run=await get(`/actions/runs/${release.provenance.runId}/attempts/${release.provenance.runAttempt}`);
  if(run.status!=='completed' || run.conclusion!=='success' || run.head_sha!==release.sourceRevision || run.run_attempt!==release.provenance.runAttempt || run.path!=='.github/workflows/release.yml')throw new Error('The exact successful candidate run/attempt/source was not verified');
  const ref=await get(`/git/ref/tags/${release.tag}`);let object=ref.object as {sha?:string;type?:string};
  for(let i=0;object?.type==='tag'&&i<4;i++){if(!/^[a-f0-9]{40}$/.test(object.sha??''))throw new Error('Invalid tag identity');object=(await get('/git/tags/'+object.sha)).object as typeof object;}
  if(object?.type!=='commit' || object.sha!==release.sourceRevision)throw new Error('Release tag is not bound to the reviewed source commit');
}
