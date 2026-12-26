import type { Language } from "@/lib/i18n";

export { CHANGELOG_PAGE_SIZE } from "./changelog-constants";

const en = {
  eyebrow: "RELEASE HISTORY",
  title: "Turboism Changelog",
  intro:
    "Published releases across Stable, Beta, and Nightly channels with localized notes and direct package links.",
  filterLabel: "Filter releases by channel",
  all: "All",
  stable: "Stable",
  beta: "Beta",
  nightly: "Nightly",
  downloadPage: "Download latest",
  githubReleases: "GitHub Releases",
  windows: "Windows installer",
  portable: "Portable ZIP",
  installerChecksum: "Installer SHA-256",
  portableChecksum: "ZIP SHA-256",
  githubRelease: "Release",
  build: "Build",
  notesFallbackNotice:
    "Localized release notes are not available for this version yet. Showing the English original.",
  notesEmpty: "See the GitHub release page for details about this version.",
  loadMore: "Load more releases",
  empty: "No releases in this channel",
  emptyText:
    "No published releases matched this channel filter. Switch channels or browse all releases on GitHub.",
  unavailable: "Release history is temporarily unavailable",
  unavailableText:
    "Could not load published releases from GitHub right now. You can browse all releases directly on GitHub or visit the download page.",
};

export type ChangelogCopy = typeof en;

export const changelogCopy: Record<Language, ChangelogCopy> = {
  en,
  ko: {
    eyebrow: "릴리스 기록",
    title: "Turboism 변경 기록",
    intro: "안정, 베타, Nightly 채널의 공식 릴리스 노트와 직접 다운로드 링크를 확인할 수 있습니다.",
    filterLabel: "채널별 릴리스 필터",
    all: "전체",
    stable: "안정 버전",
    beta: "베타 버전",
    nightly: "Nightly",
    downloadPage: "최신 버전 다운로드",
    githubReleases: "GitHub 릴리스",
    windows: "Windows 설치 프로그램",
    portable: "포터블 ZIP",
    installerChecksum: "설치 프로그램 SHA-256",
    portableChecksum: "포터블 ZIP SHA-256",
    githubRelease: "릴리스",
    build: "빌드",
    notesFallbackNotice: "이 버전의 한국어 변경 사항이 아직 없어 영어 원문을 표시합니다.",
    notesEmpty: "이 버전의 자세한 내용은 GitHub 릴리스 페이지에서 확인하세요.",
    loadMore: "릴리스 더 보기",
    empty: "이 채널의 릴리스가 없습니다",
    emptyText:
      "선택한 채널에 해당하는 게시된 릴리스가 없습니다. 다른 채널을 선택하거나 GitHub에서 전체 릴리스를 확인하세요.",
    unavailable: "릴리스 기록을 일시적으로 불러올 수 없습니다",
    unavailableText:
      "지금은 GitHub에서 게시된 릴리스 목록을 불러올 수 없습니다. GitHub 릴리스 페이지나 다운로드 페이지를 이용해 주세요.",
  },
  zh: {
    eyebrow: "发布历史",
    title: "Turboism 更新日志",
    intro: "查看正式版、测试版与 Nightly 通道的已发布版本、多语言更新说明与安装包直链。",
    filterLabel: "按通道筛选版本",
    all: "全部",
    stable: "正式版",
    beta: "测试版",
    nightly: "Nightly",
    downloadPage: "下载最新版本",
    githubReleases: "GitHub 发行页",
    windows: "Windows 安装器",
    portable: "ZIP 便携包",
    installerChecksum: "安装器 SHA-256",
    portableChecksum: "便携包 SHA-256",
    githubRelease: "发行页",
    build: "构建",
    notesFallbackNotice: "此版本暂无中文说明，显示英文原文。",
    notesEmpty: "请前往 GitHub 发行页查看此版本的详细说明。",
    loadMore: "加载更多版本",
    empty: "当前通道暂无已发布版本",
    emptyText: "当前筛选条件下没有匹配的历史版本，请切换其他通道或前往 GitHub 查看全部发行版。",
    unavailable: "暂时无法加载更新日志",
    unavailableText:
      "暂时无法从 GitHub 获取已发布版本列表，请直接访问 GitHub Releases 或前往下载页。",
  },
  ja: {
    eyebrow: "リリース履歴",
    title: "Turboism 変更履歴",
    intro:
      "正式版・テスト版・Nightly チャンネルの公開済みリリースノートと直接ダウンロードリンクをまとめています。",
    filterLabel: "チャンネル別に絞り込む",
    all: "すべて",
    stable: "正式版",
    beta: "テスト版",
    nightly: "Nightly",
    downloadPage: "最新版をダウンロード",
    githubReleases: "GitHub Releases",
    windows: "Windows インストーラー",
    portable: "ポータブル ZIP",
    installerChecksum: "インストーラー SHA-256",
    portableChecksum: "ポータブル ZIP SHA-256",
    githubRelease: "リリース",
    build: "ビルド",
    notesFallbackNotice: "このバージョンの日本語訳は未提供のため、英語の原文を表示しています。",
    notesEmpty: "このバージョンの詳細は GitHub のリリースページをご覧ください。",
    loadMore: "さらに表示",
    empty: "このチャンネルのリリースはありません",
    emptyText:
      "選択したチャンネルに一致する公開済みリリースはありません。別のチャンネルを選ぶか、GitHub で全履歴を確認してください。",
    unavailable: "リリース履歴を一時的に取得できません",
    unavailableText:
      "現在 GitHub から公開済みリリースを読み込めません。GitHub Releases またはダウンロードページをご利用ください。",
  },
};
