/** Optional presentation metadata must never make verified downloads unavailable. */
export function optionalReleaseNotes(release) {
  const result = {};
  const locales = release.notesByLanguage;
  if (locales && typeof locales === 'object' && !Array.isArray(locales)) {
    // New API locales must not invalidate translations this website understands.
    const supported = Object.entries(locales).filter(([key]) => ['en', 'zh', 'ja', 'ko'].includes(key));
    if (typeof locales.en === 'string' && supported.every(([, value]) =>
      typeof value === 'string' && value.trim().length > 0 && value.length <= 20000)) {
      result.notesByLanguage = Object.fromEntries(supported);
    }
  }
  const url = release.notesCompareUrl;
  if (typeof url === 'string' && /^https:\/\/github\.com\/turboism\/Turboism\/compare\/[a-f0-9]{40}\.\.\.[a-f0-9]{40}$/.test(url) &&
      url.endsWith('...' + release.sourceRevision)) result.notesCompareUrl = url;
  return result;
}
export function selectReleaseNotes(release, language) {
  const available = release.notesByLanguage?.[language];
  return {text: available ?? release.notesByLanguage?.en ?? release.notes,
    language: available ? language : 'en', fallback: !available && language !== 'en'};
}
export function countForAsset(counts, asset) {
  return counts?.assets?.find(row => row.key === asset.key && row.name === asset.name && row.sha256 === asset.sha256) ?? null;
}
