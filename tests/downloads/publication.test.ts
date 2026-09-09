import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { fixture } from './fixtures';
import { publishMirror, type MirrorObject, type MirrorStore } from '../../scripts/releases/mirror';
const hash=(text:string)=>createHash('sha256').update(text).digest('hex');
function setup() {
 const f=fixture(), events:string[]=[];
 const manifest={key:`turboism/releases/${f.release.version}/release.json`,size:Buffer.byteLength(f.json),sha256:hash(f.json),mediaType:'application/json',file:'release.json'};
 const objects:MirrorObject[]=[...f.release.assets.map(a=>({...a,file:a.name})),manifest];
 const state=new Map<string,{size:number;sha256:string;etag:string;json?:unknown}>();
 const store:MirrorStore={async inspect(key){events.push('get:'+key);return state.get(key)??null;},async putImmutable(object){events.push('put:'+object.key);state.set(object.key,{...object,etag:'"obj"'});},async compareAndSwap(key,text,etag){events.push('pointer');const current=state.get(key);assert.equal(current?.etag??null,etag);state.set(key,{size:text.length,sha256:hash(text),etag:'"new"',json:JSON.parse(text)});}};
 return {f,events,objects,state,store,plan:{channel:'stable' as const,release:f.release,pointer:f.pointer,objects}};
}
test('all immutable objects and public verification precede a conditional channel promotion',async()=>{const s=setup();await publishMirror(s.plan,s.store,async()=>{s.events.push('public-check');});assert.equal(s.events.filter(e=>e.startsWith('put:')).length,9);assert.ok(s.events.indexOf('public-check')<s.events.indexOf('pointer'));});
test('failed public verification and conflicting immutable bytes never advance the pointer',async()=>{const s=setup();await assert.rejects(()=>publishMirror(s.plan,s.store,async()=>{throw new Error('403 challenge');}),/403/);assert.ok(!s.events.includes('pointer'));const q=setup();q.state.set(q.objects[0].key,{size:1,sha256:'bad',etag:'"x"'});await assert.rejects(()=>publishMirror(q.plan,q.store,async()=>{}),/Immutable conflict/);assert.ok(!q.events.includes('pointer'));});
test('same release resumes without replacing objects; a newer channel is not downgraded',async()=>{const s=setup();await publishMirror(s.plan,s.store,async()=>{});s.events.length=0;await publishMirror(s.plan,s.store,async()=>{});assert.ok(!s.events.some(e=>e.startsWith('put:')||e==='pointer'));const p=fixture('1.3.0').pointer;s.state.set('turboism/channels/stable/latest.json',{size:1,sha256:'a',etag:'"old"',json:p});await assert.rejects(()=>publishMirror(s.plan,s.store,async()=>{}),/downgrade/);});
test('concurrent channel promotion fails rather than overwriting another publisher',async()=>{const s=setup();await assert.rejects(()=>publishMirror(s.plan,s.store,async()=>{s.state.set('turboism/channels/stable/latest.json',{size:1,sha256:'a',etag:'"concurrent"'});}),/concurrent|null/);});
