/** Optional presentation metadata must never make verified downloads unavailable. */
export function optionalReleaseNotes(release) {
  const result = {};
  const locales = release.notesByLanguage;
  if (locales && typeof locales === "object" && !Array.isArray(locales)) {
    // New API locales must not invalidate translations this website understands.
    const supported = Object.entries(locales).filter(([key]) =>
      ["en", "zh", "ja", "ko"].includes(key),
    );
    if (
      typeof locales.en === "string" &&
      supported.every(
        ([, value]) =>
          typeof value === "string" && value.trim().length > 0 && value.length <= 20000,
      )
    ) {
      result.notesByLanguage = Object.fromEntries(supported);
    }
  }
  const url = release.notesCompareUrl;
  if (
    typeof url === "string" &&
    /^https:\/\/github\.com\/turboism\/Turboism\/compare\/[a-f0-9]{40}\.\.\.[a-f0-9]{40}$/.test(
      url,
    ) &&
    url.endsWith("..." + release.sourceRevision)
  )
    result.notesCompareUrl = url;
  return result;
}
export function selectReleaseNotes(release, language) {
  const available = release.notesByLanguage?.[language];
  return {
    text: available ?? release.notesByLanguage?.en ?? release.notes,
    language: available ? language : "en",
    fallback: !available && language !== "en",
  };
}
export function compactUpdateDocumentForLocale(document, language = "en") {
  if (!document || document.status !== "ready" || !document.release) {
    return {
      document,
      notes: null,
    };
  }
  const selected = selectReleaseNotes(document.release, language);
  const { notesByLanguage: unusedNotesByLanguage, ...releaseRest } = document.release;
  void unusedNotesByLanguage;
  return {
    document: {
      ...document,
      release: {
        ...releaseRest,
        notes: "",
      },
    },
    notes: {
      text: selected.text,
      language: selected.language,
      fallback: selected.fallback,
      hasNotes: Boolean(selected.text),
    },
  };
}
export function selectReleaseNotesForLoadedLocale(release, language, loadedLanguage) {
  const direct = selectReleaseNotes(release, language);
  if (direct.text) return direct;
  if (loadedLanguage && loadedLanguage !== language) {
    const loaded = selectReleaseNotes(release, loadedLanguage);
    if (loaded.text) return loaded;
  }
  const locales = release.notesByLanguage;
  if (locales && typeof locales === "object") {
    for (const candidate of Object.keys(locales)) {
      const candidateNotes = selectReleaseNotes(release, candidate);
      if (candidateNotes.text) return candidateNotes;
    }
  }
  return direct;
}
export function countForAsset(counts, asset) {
  return (
    counts?.assets?.find(
      (row) => row.key === asset.key && row.name === asset.name && row.sha256 === asset.sha256,
    ) ?? null
  );
}
const SUPPORTED_COMPATIBILITY_LANGUAGES = ["en", "zh", "ja", "ko"];
export const DEFAULT_COMPATIBILITY_URL = "https://turboism.dev/docs/use/compatibility";
export function defaultCompatibilityUrl(language = "en", channel = "stable") {
  const locale = SUPPORTED_COMPATIBILITY_LANGUAGES.includes(language) ? language : "en";
  return channel === "beta"
    ? `/docs/${locale}/beta/use/compatibility`
    : `/docs/${locale}/use/compatibility`;
}
const PLATFORM_LABELS = {
  "windows-x64": "Windows x64",
  "windows-arm64": "Windows ARM64",
  "macos-arm64": "macOS ARM64",
  "macos-x64": "macOS x64",
  "linux-x64": "Linux x64",
};
export function formatCompatibilityLine(compatibility, language = "en") {
  if (!compatibility) return null;
  const separator = language === "zh" || language === "ja" ? "、" : ", ";
  const ranges = compatibility.cubismEditor.ranges
    .map((range) => (range.from === range.to ? range.from : `${range.from}–${range.to}`))
    .join(separator);
  const platforms = compatibility.platforms
    .map((platform) => PLATFORM_LABELS[platform] ?? platform)
    .join(" / ");
  if (language === "zh") return `支持 Cubism Editor ${ranges} · ${platforms}`;
  if (language === "ja") return `Cubism Editor ${ranges} 対応 · ${platforms}`;
  if (language === "ko") return `Cubism Editor ${ranges} 지원 · ${platforms}`;
  return `Supports Cubism Editor ${ranges} · ${platforms}`;
}
function resolveCompatibilityUrl(matrixUrl, language, channel) {
  if (
    !matrixUrl ||
    matrixUrl === DEFAULT_COMPATIBILITY_URL ||
    matrixUrl === `${DEFAULT_COMPATIBILITY_URL}/` ||
    matrixUrl === "/docs/use/compatibility" ||
    matrixUrl === "/docs/use/compatibility/"
  ) {
    return defaultCompatibilityUrl(language, channel);
  }
  return matrixUrl;
}
export function selectReleaseCompatibility(release, language = "en", channel = release?.channel) {
  const compatibility = release?.compatibility ?? null;
  return {
    summary: formatCompatibilityLine(compatibility, language),
    matrixUrl: resolveCompatibilityUrl(compatibility?.matrixUrl, language, channel),
    hasDetails: Boolean(compatibility),
  };
}
