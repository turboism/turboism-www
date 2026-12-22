import type { Language } from '@/lib/i18n';

const en = {
  eyebrow:'A LITTLE MORE POSSIBILITY',title:'Download Turboism',intro:'',
  stable:'Stable',beta:'Beta',nightly:'Nightly',nightlyHint:'New changes built nightly',nightlyWarning:'Daily development builds are checked at 04:20 Beijing time, and published only when main has new changes. Back up projects before use.',stableHint:'For everyday work',betaHint:'Try upcoming changes',betaWarning:'Beta builds may change or contain bugs. Not recommended for production use. Back up your projects before trying them.',
  unavailable:'Download information is unavailable',unavailableText:'The official update service did not return verifiable release information. No unverified package is offered here.',blocked:'The update service is requesting browser verification. Automated update checks cannot complete until that configuration is fixed.',unreachableText:'The release service did not respond in time. This is usually temporary — please try again in a moment.',invalidText:'The release service returned data that failed verification, so no package is offered. Please try again later, or use the GitHub releases page.',
  empty:'No release in this channel yet',emptyText:'This channel has not published a version. You can use the other channel without changing your update preference.',
  retry:'Try again',githubPage:'Open GitHub releases',githubFallback:'Alternative: GitHub mirror',edgeDownload:'Accelerated download',officialFallback:'Original direct download',routeChecking:'Automatically checking download routes…',routeEdge:'Auto-selected: accelerated CDN',routeOfficial:'Auto-selected: official direct',loading:'Checking release information…',channel:'Release channel',source:'Download source',official:'Official direct download',github:'GitHub',
  sourceHint:'Official files do not require a visit to GitHub. Network speed varies by region and provider.',
  recommended:'Recommended for Windows',windows:'Windows installer',windowsHint:'Best choice, configure through the installer wizard, uninstaller included',
  portable:'Portable ZIP',portableHint:'Manual installation; includes all bundled plugins and offline GraalJS',
  expandNotes:'Show full release notes',collapseNotes:'Show less',

  developerFiles:'For plugin developers',developerFilesHint:'SDK and event processor jars are available on GitHub Releases.',
  download:'Download',integrity:'File details & SHA-256',copy:'Copy hash',copied:'Copied',copyFailed:'Select and copy the hash below',checksum:'Checksum file',published:'Published',revision:'Source commit',version:'Version',
  notes:'Release notes',notesFallback:'Read the notes for this exact version',install:'Getting started',step1:'Close Cubism and back up your project',step2:'Download the installer or a portable archive',step3:'Follow the installation guide and reopen Cubism',guide:'Installation guide',safety:'Check the file hash before installation. A SHA-256 checksum is not a code-signing certificate.',compatibility:'Supported Cubism Editor versions and features vary by release',compatibilityDetails:'Compatibility details',
  api:'For clients & developers',apiText:'Three independent JSON feeds, with SHA-256, download sources and conditional requests. A service error is not “up to date”.',apiGuide:'Update API contract',counts:'initiated download requests',countsNote:'Request counts are not unique users or completed downloads',back:'Back to stable',
  previousVersions:'Previous versions',previousVersionsHint:'Need to roll back a project? Download an earlier build from this channel.',previousVersionsEmpty:'No earlier versions are listed for this channel yet.',previousVersionsUnavailable:'Could not load older versions right now. Browse all archived releases on GitHub.',viewChangelog:'Full changelog',githubRelease:'Release',
};

export type DownloadCopy = typeof en;

/** Picks the explanation that matches why the release feed could not be used. */
export function unavailableMessage(text: DownloadCopy, code: string): string {
  if (code === 'BLOCKED') return text.blocked;
  if (code === 'TIMEOUT' || code === 'NETWORK' || code === 'HTTP_ERROR') return text.unreachableText;
  if (code === 'INVALID_RESPONSE') return text.invalidText;
  return text.unavailableText;
}

export const downloadCopy: Record<Language, DownloadCopy> = {
  en,
  ko: {
    eyebrow:'더 많은 가능성',title:'Turboism 다운로드',intro:'',
    stable:'안정 버전',beta:'베타 버전',nightly:'Nightly',nightlyHint:'매일 밤 새 변경 사항 빌드',nightlyWarning:'매일 베이징 시간 04:20에 main의 변경 사항을 확인하고, 새 변경 사항이 있을 때만 개발 빌드를 게시합니다. 사용 전에 프로젝트를 백업하세요.',stableHint:'일상적인 작업에 권장',betaHint:'새로운 기능을 미리 체험',betaWarning:'베타 버전에는 아직 발견되지 않은 문제가 있을 수 있어 프로덕션 환경에서의 사용은 권장하지 않습니다. 사용 전에 프로젝트를 백업하세요.',
    unavailable:'다운로드 정보를 불러올 수 없습니다',unavailableText:'공식 업데이트 서비스에서 검증 가능한 릴리스 정보를 받지 못했습니다. 검증되지 않은 설치 파일은 제공하지 않습니다.',blocked:'업데이트 서비스에서 브라우저 인증을 요구하고 있습니다. 해당 설정이 수정되기 전에는 자동 업데이트 확인을 완료할 수 없습니다.',unreachableText:'릴리스 서비스에 연결하지 못했습니다. 일시적인 문제일 수 있으니 잠시 후 다시 확인해 주세요.',invalidText:'릴리스 서비스가 반환한 데이터가 검증을 통과하지 못해 설치 파일을 제공하지 않습니다. 잠시 후 다시 시도하거나 GitHub 릴리스를 이용해 주세요.',
    empty:'아직 게시된 버전이 없습니다',emptyText:'이 채널에는 아직 릴리스가 없습니다. 업데이트 설정을 변경하지 않고 다른 채널을 선택할 수 있습니다.',
    retry:'다시 확인',githubPage:'GitHub 릴리스 보기',githubFallback:'대체 다운로드: GitHub',edgeDownload:'가속 다운로드',officialFallback:'기존 직접 다운로드',routeChecking:'다운로드 경로를 자동 확인하는 중…',routeEdge:'자동 선택: 가속 CDN',routeOfficial:'자동 선택: 공식 직접 다운로드',loading:'릴리스 정보를 확인하는 중…',channel:'릴리스 채널',source:'다운로드 경로',official:'공식 직접 다운로드',github:'GitHub',sourceHint:'공식 파일은 GitHub를 거치지 않고 받을 수 있습니다. 다운로드 속도는 지역과 통신사에 따라 다릅니다.',
    recommended:'Windows 권장',windows:'Windows 설치 프로그램',windowsHint:'최선의 선택, 설치 마법사로 설정, 제거 프로그램 포함',
    portable:'포터블 ZIP',portableHint:'수동 설치, 전체 번들 플러그인과 오프라인 GraalJS 포함',
    expandNotes:'전체 변경 사항 보기',collapseNotes:'접기',

    developerFiles:'플러그인 개발자 안내',developerFilesHint:'SDK 및 이벤트 프로세서 JAR 파일은 GitHub Releases에서 다운로드할 수 있습니다.',
    download:'다운로드',integrity:'파일 정보 및 SHA-256',copy:'해시 복사',copied:'복사 완료',copyFailed:'아래 해시를 선택하여 복사하세요',checksum:'체크섬 파일',published:'게시일',revision:'소스 커밋',version:'버전',
    notes:'변경 사항',notesFallback:'이 버전의 변경 사항 보기',install:'시작하기',step1:'Cubism을 종료하고 프로젝트를 백업하세요',step2:'설치 프로그램이나 포터블 패키지를 다운로드하세요',step3:'설치 안내에 따라 설정한 뒤 Cubism을 실행하세요',guide:'설치 안내',safety:'설치 전에 파일의 SHA-256 해시를 확인하세요. 체크섬은 코드 서명 인증서가 아닙니다.',compatibility:'지원되는 Cubism Editor 버전과 기능 범위는 릴리스마다 다릅니다',compatibilityDetails:'호환성 상세',
    api:'클라이언트 및 개발자 안내',apiText:'세 개의 독립적인 JSON 피드에서 SHA-256, 다운로드 경로 및 조건부 요청을 지원합니다. 서비스 오류는 최신 버전임을 의미하지 않습니다.',apiGuide:'업데이트 API 명세',counts:'회 다운로드 요청',countsNote:'요청 수는 고유 사용자 수나 다운로드 완료 횟수가 아닙니다',back:'안정 버전으로 돌아가기',
    previousVersions:'이전 버전',previousVersionsHint:'프로젝트를 이전 버전으로 되돌려야 하나요? 이 채널의 이전 빌드를 다운로드할 수 있습니다.',previousVersionsEmpty:'이 채널에는 아직 표시할 이전 버전이 없습니다.',previousVersionsUnavailable:'지금은 이전 버전 목록을 불러올 수 없습니다. GitHub에서 전체 릴리스 기록을 확인해 주세요.',viewChangelog:'전체 변경 기록',githubRelease:'릴리스',
  },
  zh: {
    eyebrow:'A LITTLE MORE POSSIBILITY',title:'下载 Turboism',intro:'',
    stable:'正式版',beta:'测试版',nightly:'Nightly',nightlyHint:'每晚构建新改动',nightlyWarning:'每日北京时间 04:20 检查 main，仅有新改动时构建发布；可能包含未完成的功能，使用前请备份工程',stableHint:'用于日常创作',betaHint:'提前体验新改动',betaWarning:'测试版可能包含尚未发现的问题，不推荐用于生产环境；体验前请先备份工程',
    unavailable:'下载信息暂不可用',unavailableText:'官方更新服务暂未返回可验证的发布信息，因此这里不会提供未经验证的安装包',blocked:'更新服务正在要求浏览器人机验证，配置修正前，客户端暂时无法自动检查更新',unreachableText:'暂时连不上发布服务，通常很快就会恢复，请稍后重新检查',invalidText:'发布服务返回的数据未通过校验，因此不提供安装包；请稍后重试，或前往 GitHub 发行页下载',
    empty:'这个通道还没有发布版本',emptyText:'该通道暂未发布安装包，可以手动选择另一个通道查看，不会自动更改你的更新偏好',
    retry:'重新检查',githubPage:'查看 GitHub 发行页',githubFallback:'备用下载：GitHub',edgeDownload:'加速下载',officialFallback:'原始官方直连',routeChecking:'正在自动测试下载线路…',routeEdge:'智能选线：加速 CDN',routeOfficial:'智能选线：官方直连',loading:'正在检查发布信息…',channel:'发布通道',source:'下载来源',official:'官方直连',github:'GitHub',
    sourceHint:'官方文件无需跳转 GitHub；实际下载速度取决于地区与运营商',
    recommended:'Windows 推荐',windows:'Windows 安装器',windowsHint:'最佳选择, 通过安装向导配置, 带有卸载入口',
    portable:'ZIP 便携包',portableHint:'手动安装，内置全部随包插件与离线 GraalJS',
    expandNotes:'展开完整更新说明',collapseNotes:'收起更新说明',

    developerFiles:'插件开发者',developerFilesHint:'SDK 与事件处理器 jar 可在 GitHub Releases 下载。',
    download:'下载',integrity:'文件详情与 SHA-256',copy:'复制校验值',copied:'已复制',copyFailed:'请选中下方校验值复制',checksum:'校验文件',published:'发布时间',revision:'源码提交',version:'版本',
    notes:'更新说明',notesFallback:'阅读这个版本的更新说明',install:'开始使用',step1:'关闭 Cubism，并备份你的工程',step2:'下载安装器或便携压缩包',step3:'按安装指南完成配置，再打开 Cubism',guide:'安装指南',safety:'安装前请核对文件的 SHA-256 校验值；校验值不等同于代码签名证书',compatibility:'不同版本支持的 Cubism Editor 版本与功能范围请查看兼容性详情',compatibilityDetails:'兼容性详情',
    api:'客户端与开发者',apiText:'正式、测试与 Nightly 三条独立 JSON 接口，包含校验值、下载来源，并支持条件请求。请求失败不等于“已经是最新版”',apiGuide:'更新接口说明',counts:'次下载请求',countsNote:'下载请求次数不等于独立用户数或下载完成次数',back:'返回正式版',
    previousVersions:'历史版本',previousVersionsHint:'需要回退工程版本？可从此通道下载早期构建。',previousVersionsEmpty:'当前通道暂无更早的历史版本记录。',previousVersionsUnavailable:'暂时无法加载历史版本列表，请前往 GitHub Releases 查看全部历史发行版。',viewChangelog:'完整更新日志',githubRelease:'发行页',
  },
  ja: {
    eyebrow:'A LITTLE MORE POSSIBILITY',title:'Turboism をダウンロード',intro:'',
    stable:'正式版',beta:'テスト版',nightly:'Nightly',nightlyHint:'毎晩、新しい変更をビルド',nightlyWarning:'毎日北京時間 04:20 に main を確認し、変更がある場合のみビルドを公開します。使用前にプロジェクトをバックアップしてください。',stableHint:'日々の制作に',betaHint:'新しい変更を試す',betaWarning:'テスト版には不具合が含まれる場合があります。本番環境での使用は推奨されません。使用前にプロジェクトをバックアップしてください。',
    unavailable:'ダウンロード情報を取得できません',unavailableText:'公式更新サービスから検証可能な情報が返されませんでした。未検証のファイルは表示しません。',blocked:'更新サービスがブラウザー認証を要求しています。設定が修正されるまで自動更新確認は利用できません。',unreachableText:'リリースサービスに接続できませんでした。一時的な問題の可能性があります。しばらくしてから再確認してください。',invalidText:'リリースサービスの応答が検証に通らなかったため、ファイルは表示しません。しばらくしてから再試行するか、GitHub のリリースをご利用ください。',
    empty:'このチャンネルはまだ未公開です',emptyText:'このチャンネルには公開済みバージョンがありません。別のチャンネルを手動で選べます。',
    retry:'再確認',githubPage:'GitHub のリリース',githubFallback:'代替ダウンロード：GitHub',edgeDownload:'高速ダウンロード',officialFallback:'従来の公式ダウンロード',routeChecking:'ダウンロード経路を確認中…',routeEdge:'自動選択：高速 CDN',routeOfficial:'自動選択：公式直接ダウンロード',loading:'リリースを確認中…',channel:'チャンネル',source:'ダウンロード元',official:'公式ダウンロード',github:'GitHub',
    sourceHint:'公式ファイルは GitHub を経由しません。速度は地域や回線により異なります。',
    recommended:'Windows におすすめ',windows:'Windows インストーラー',windowsHint:'最適な選択肢。インストールウィザードで設定、アンインストーラー付き',
    portable:'ポータブル ZIP',portableHint:'手動インストール。全同梱プラグインとオフライン GraalJS を含む',
    expandNotes:'すべての更新内容を表示',collapseNotes:'折りたたむ',

    developerFiles:'プラグイン開発者向け',developerFilesHint:'SDK およびイベントプロセッサーの JAR ファイルは GitHub Releases から入手できます。',
    download:'ダウンロード',integrity:'ファイル詳細と SHA-256',copy:'ハッシュをコピー',copied:'コピーしました',copyFailed:'下のハッシュを選択してコピーしてください',checksum:'検証ファイル',published:'公開日',revision:'ソース',version:'バージョン',
    notes:'更新内容',notesFallback:'このバージョンの更新内容を読む',install:'使い始める',step1:'Cubism を閉じ、プロジェクトをバックアップ',step2:'インストーラーかアーカイブをダウンロード',step3:'導入ガイドに従って設定し、Cubism を起動',guide:'導入ガイド',safety:'導入前に SHA-256 を照合してください。チェックサムはコード署名ではありません。',compatibility:'対応する Cubism Editor バージョンと機能範囲はリリースにより異なります',compatibilityDetails:'互換性の詳細',
    api:'クライアントと開発者向け',apiText:'3 つの独立した JSON フィードにハッシュと配布元を掲載し、条件付きリクエストに対応します。通信失敗は「最新版」を意味しません。',apiGuide:'更新 API の仕様',counts:'回のダウンロード要求',countsNote:'要求数はユーザー数や完了数ではありません',back:'正式版に戻る',
    previousVersions:'過去のバージョン',previousVersionsHint:'プロジェクトを以前のバージョンへ戻す必要がある場合は、このチャンネルの過去ビルドを利用できます。',previousVersionsEmpty:'このチャンネルに表示できる過去のバージョンはまだありません。',previousVersionsUnavailable:'現在、過去のバージョン一覧を読み込めません。GitHub Releases からすべての履歴を確認してください。',viewChangelog:'すべての変更履歴',githubRelease:'リリース',
  }
};
