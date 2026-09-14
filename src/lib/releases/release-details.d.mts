import type {Release, Artifact} from './client.mjs';
import type {DownloadCounts, FileDownloadCount} from './download-counts.mjs';
export function optionalReleaseNotes(release: Record<string,unknown>): Pick<Release,'notesByLanguage'|'notesCompareUrl'>;
export function selectReleaseNotes(release: Pick<Release,'notes'|'notesByLanguage'>, language: 'en'|'zh'|'ja'|'ko'): {text:string; language:string; fallback:boolean};
export function countForAsset(counts: DownloadCounts|null, asset: Pick<Artifact,'key'|'name'|'sha256'>): FileDownloadCount|null;
