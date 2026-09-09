import assert from 'node:assert/strict';
import test from 'node:test';
import { extractVersionNotes } from '../../src/lib/releases/notes';
import { validateUpdateDocument } from '../../src/lib/releases/validate-response';
import { createUpdateDocument } from '../../src/lib/releases/response';
import { parseChannelManifest, parseReleaseManifest } from '../../src/data/releases';
import { fixture } from './fixtures';
test('notes select the exact version section, never a newer release',()=>{
 const doc='# Changelog\n## [1.3.0] - 2026-09-09\nNewer\n## [1.2.3] - 2026-09-01\n\n### Fixed\n- Correct section\n## [1.2.2] - 2026-08-01\nOlder';
 assert.equal(extractVersionNotes(doc,'1.2.3'),'### Fixed\n- Correct section');assert.equal(extractVersionNotes(doc,'1.0.0'),null);
});
test('client rejects cross-channel payloads and discards arbitrary supplied download sources',()=>{
 const f=fixture();const pointer=parseChannelManifest(f.pointer,'stable');if('status' in pointer)throw new Error();
 const value=createUpdateDocument({status:'ready',channel:'stable',pointer,data:{release:parseReleaseManifest(f.release,pointer.releaseManifest),counts:{},countsAsOf:null}});
 assert.throws(()=>validateUpdateDocument(value,'beta'));
 if(value.status==='ready'){value.release.assets[0].sources=[{id:'updates',url:'https://example.invalid/malware'}];const safe=validateUpdateDocument(value,'stable');assert.equal(safe.status,'ready');if(safe.status==='ready')assert.match(safe.release.assets[0].sources[0].url,/^https:\/\/updates\.turboism\.dev\//);}
});
