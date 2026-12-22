import type { Language } from '@/lib/i18n';

export interface FeatureDemoLocaleContent {
  title: string;
  summary: string;
  transcript: readonly string[];
}

export interface FeatureDemo {
  id: string;
  hasAudio: boolean;
  locales: Record<Language, FeatureDemoLocaleContent>;
}

export const featureDemos: readonly FeatureDemo[] = [
  {
    id: 'BV1U2ni6uE3j',
    hasAudio: false,
    locales: {
      en: {
        title: 'Shortcuts and command palette',
        summary: 'Press Ctrl+K to search commands and trigger frequent rigging actions with custom keyboard shortcuts.',
        transcript: [
          '0:00 — Open Live2D Cubism Editor with a model loaded.',
          '0:06 — Press Ctrl+K to open the Turboism command palette.',
          '0:14 — Type a command name to filter actions and press Enter to run it immediately.',
          '0:22 — Use custom keyboard shortcuts to repeat frequent rigging operations without menus.',
        ],
      },
      zh: {
        title: '快捷键和命令面板',
        summary: '按 Ctrl+K 打开命令面板搜索操作，并通过自定义快捷键快速执行常用绑定功能。',
        transcript: [
          '0:00 — 在 Live2D Cubism Editor 中打开已加载的模型。',
          '0:06 — 按下 Ctrl+K 呼出 Turboism 命令面板。',
          '0:14 — 输入命令关键词过滤操作，按回车即可立即执行。',
          '0:22 — 使用自定义快捷键重复执行高频绑定操作，无需层层打开菜单。',
        ],
      },
      ja: {
        title: 'ショートカットとコマンドパレット',
        summary: 'Ctrl+K でコマンドを検索し、カスタムショートカットで頻出のリギング操作を素早く実行します。',
        transcript: [
          '0:00 — モデルを読み込んだ状態で Live2D Cubism Editor を開きます。',
          '0:06 — Ctrl+K を押して Turboism コマンドパレットを開きます。',
          '0:14 — コマンド名を入力して操作を絞り込み、Enter キーで即座に実行します。',
          '0:22 — カスタムショートカットを使って、メニューを開かずに頻出のリギング操作を繰り返します。',
        ],
      },
      ko: {
        title: '단축키와 명령 팔레트',
        summary: 'Ctrl+K로 명령을 검색하고 사용자 지정 단축키로 자주 쓰는 리깅 작업을 빠르게 실행합니다.',
        transcript: [
          '0:00 — 모델이 열린 상태에서 Live2D Cubism Editor를 시작합니다.',
          '0:06 — Ctrl+K를 눌러 Turboism 명령 팔레트를 엽니다.',
          '0:14 — 명령 이름을 입력해 작업을 필터링하고 Enter 키로 즉시 실행합니다.',
          '0:22 — 사용자 지정 단축키로 메뉴를 열지 않고 자주 쓰는 리깅 작업을 반복합니다.',
        ],
      },
    },
  },
  {
    id: 'BV13AnB67Ejw',
    hasAudio: false,
    locales: {
      en: {
        title: 'External PSD editing',
        summary: 'Open model artwork in an external image editor and sync PSD updates back into Cubism automatically.',
        transcript: [
          '0:00 — Select a part or ArtMesh in Live2D Cubism Editor.',
          '0:06 — Launch external PSD editing from Turboism to open the source file in your paint application.',
          '0:14 — Edit and save the artwork layers in the external PSD editor.',
          '0:21 — Return to Cubism Editor and watch the updated texture sync automatically without manual re-import.',
        ],
      },
      zh: {
        title: '外部 PSD 编辑',
        summary: '在外部绘图软件中直接编辑模型原画并保存，修改会自动同步回 Cubism。',
        transcript: [
          '0:00 — 在 Live2D Cubism Editor 中选中需要修改的部件或图形网格。',
          '0:06 — 通过 Turboism 启动外部 PSD 编辑，在绘图软件中打开源文件。',
          '0:14 — 在外部软件中修改图层并保存 PSD 文件。',
          '0:21 — 切回 Cubism Editor，更新后的贴图会自动同步，无需手动重新导入。',
        ],
      },
      ja: {
        title: '外部 PSD 編集',
        summary: '外部ペイントソフトで PSD を直接編集して保存し、Cubism 側へ自動同期します。',
        transcript: [
          '0:00 — Live2D Cubism Editor でパーツまたはアートメッシュを選択します。',
          '0:06 — Turboism から外部 PSD 編集を起動し、ペイントソフトで元ファイルを開きます。',
          '0:14 — 外部エディタでレイヤーを編集して保存します。',
          '0:21 — Cubism Editor に戻ると、手動再インポートなしで更新されたテクスチャが自動同期されます。',
        ],
      },
      ko: {
        title: '외부 PSD 편집',
        summary: '외부 페인트 프로그램에서 PSD를 편집하고 저장하면 Cubism으로 변경 사항이 자동 동기화됩니다.',
        transcript: [
          '0:00 — Live2D Cubism Editor에서 수정할 파츠나 아트메쉬를 선택합니다.',
          '0:06 — Turboism에서 외부 PSD 편집을 실행해 외부 그림 프로그램에서 원본 파일을 엽니다.',
          '0:14 — 외부 편집기에서 레이어를 수정하고 PSD 파일을 저장합니다.',
          '0:21 — Cubism Editor로 돌아오면 수동 재가져오기 없이 수정된 텍스처가 자동 반영됩니다.',
        ],
      },
    },
  },
  {
    id: 'BV1rPnN6qEzy',
    hasAudio: false,
    locales: {
      en: {
        title: 'Selection brush',
        summary: 'Paint directly across the canvas to select dense mesh vertices or deformer points in one stroke.',
        transcript: [
          '0:00 — Activate the Turboism selection brush on a detailed ArtMesh.',
          '0:07 — Adjust the brush radius and paint over the vertices you want to include.',
          '0:15 — Hold the modifier key to paint out unwanted vertices from the current selection.',
          '0:22 — Deform the selected vertex region smoothly without tedious box or lasso retries.',
        ],
      },
      zh: {
        title: '选区笔刷',
        summary: '像画笔一样直接在画布上涂抹，一次精准框选密集网格顶点或变形控制点。',
        transcript: [
          '0:00 — 在高密度图形网格上启用 Turboism 选区笔刷。',
          '0:07 — 调整笔刷半径，直接涂抹需要选中的网格顶点。',
          '0:15 — 按住修饰键涂抹即可从当前选区中剔除多余顶点。',
          '0:22 — 直接对选中的顶点区域进行形变，省去反复框选或套索微调。',
        ],
      },
      ja: {
        title: '選択ブラシ',
        summary: 'キャンバス上をブラシでなぞるだけで、細かいメッシュ頂点や制御点を一気に選択します。',
        transcript: [
          '0:00 — 細かいアートメッシュ上で Turboism の選択ブラシを有効にします。',
          '0:07 — ブラシサイズを調整し、選択したい頂点の上をなぞります。',
          '0:15 — 修飾キーを押しながらなぞって、不要な頂点を選択から除外します。',
          '0:22 — 選択した頂点領域をそのまま変形でき、矩形や投げ縄のやり直しを減らします。',
        ],
      },
      ko: {
        title: '선택 브러시',
        summary: '캔버스 위를 브러시로 칠하듯 드래그해 촘촘한 메쉬 정점을 한 번에 선택합니다.',
        transcript: [
          '0:00 — 정점이 많은 아트메쉬에서 Turboism 선택 브러시를 활성화합니다.',
          '0:07 — 브러시 크기를 조절한 뒤 선택할 정점 위를 문질러 선택합니다.',
          '0:15 — 보조 키를 누른 채 문질러 불필요한 정점을 선택 영역에서 제외합니다.',
          '0:22 — 선택된 정점 영역을 바로 변형해 반복적인 드래그 선택을 줄입니다.',
        ],
      },
    },
  },
  {
    id: 'BV12YnN6mEqB',
    hasAudio: false,
    locales: {
      en: {
        title: 'Real-time mirroring for warp deformers',
        summary: 'Drag warp deformer handles on one side and watch the opposite side mirror symmetrically in real time.',
        transcript: [
          '0:00 — Select a symmetrical warp deformer on the model.',
          '0:06 — Enable real-time mirroring mode in Turboism.',
          '0:13 — Move control points on the left side while the corresponding right-side points mirror live.',
          '0:21 — Confirm balanced left-right deformation across keyframes in a single pass.',
        ],
      },
      zh: {
        title: '弯曲变形器实时镜像操作',
        summary: '拖动弯曲变形器一侧控制点时，另一侧同步实时对称形变。',
        transcript: [
          '0:00 — 选中模型中需要左右对称调整的弯曲变形器。',
          '0:06 — 在 Turboism 中开启弯曲变形器实时镜像模式。',
          '0:13 — 拖动左侧控制点，右侧对应控制点实时做出对称形变。',
          '0:21 — 一次操作即可完成左右平衡的关键帧形变。',
        ],
      },
      ja: {
        title: 'ワープデフォーマのリアルタイムミラー操作',
        summary: 'ワープデフォーマの片側を動かすと、反対側もリアルタイムに左右対称へ連動します。',
        transcript: [
          '0:00 — モデルの左右対称なワープデフォーマを選択します。',
          '0:06 — Turboism でリアルタイムミラーモードを有効にします。',
          '0:13 — 左側の制御点を動かすと、対応する右側の制御点もリアルタイムに鏡像移動します。',
          '0:21 — 一度の操作で左右バランスの取れたキーフレーム変形を仕上げます。',
        ],
      },
      ko: {
        title: '워프 디포머 실시간 미러 조작',
        summary: '워프 디포머의 한쪽 제어점을 움직이면 반대쪽도 실시간으로 대칭 변형됩니다.',
        transcript: [
          '0:00 — 모델에서 좌우 대칭으로 편집할 워프 디포머를 선택합니다.',
          '0:06 — Turboism에서 실시간 미러 모드를 켭니다.',
          '0:13 — 왼쪽 제어점을 드래그하면 대응하는 오른쪽 제어점이 실시간으로 대칭 이동합니다.',
          '0:21 — 한 번의 편집으로 좌우 균형이 맞는 키프레임 변형을 완성합니다.',
        ],
      },
    },
  },
  {
    id: 'BV1tYnz61Eyo',
    hasAudio: false,
    locales: {
      en: {
        title: 'One-click bounding box mirror for warp deformers',
        summary: 'Mirror an entire warp deformer across its bounding box with a single action.',
        transcript: [
          '0:00 — Select a warp deformer that has been sculpted for one direction.',
          '0:07 — Trigger the one-click bounding box mirror command.',
          '0:14 — Turboism flips all deformer vertices cleanly across the bounding box axis.',
          '0:21 — Apply the mirrored shape directly to the opposite parameter keyform.',
        ],
      },
      zh: {
        title: '弯曲变形器包围框一键镜像',
        summary: '基于弯曲变形器包围框中心轴，一键翻转整个变形器形态。',
        transcript: [
          '0:00 — 选中已经完成一侧造型的弯曲变形器。',
          '0:07 — 执行包围框一键镜像命令。',
          '0:14 — Turboism 会沿包围框中心轴精准翻转所有变形控制点。',
          '0:21 — 直接将镜像后的形态用于对称方向的参数关键帧。',
        ],
      },
      ja: {
        title: 'ワープデフォーマのバウンディングボックスをワンクリックでミラー',
        summary: 'ワープデフォーマ全体をバウンディングボックス基準でワンクリック反転します。',
        transcript: [
          '0:00 — 片側の形を作り込んだワープデフォーマを選択します。',
          '0:07 — バウンディングボックスのワンクリックミラーを実行します。',
          '0:14 — Turboism がバウンディングボックス軸に沿って全制御点を正確に反転します。',
          '0:21 — 反転した形状をそのまま反対側のキーフォームに適用します。',
        ],
      },
      ko: {
        title: '워프 디포머 바운딩 박스 원클릭 미러',
        summary: '워프 디포머 전체를 바운딩 박스 축 기준으로 한 번에 좌우 반전합니다.',
        transcript: [
          '0:00 — 한쪽 방향의 형태를 잡은 워프 디포머를 선택합니다.',
          '0:07 — 바운딩 박스 원클릭 미러 명령을 실행합니다.',
          '0:14 — Turboism이 바운딩 박스 중심축을 기준으로 모든 제어점을 정확히 반전합니다.',
          '0:21 — 반전된 형태를 반대쪽 파라미터 키폼에 바로 적용합니다.',
        ],
      },
    },
  },
  {
    id: 'BV1wcnN66EfM',
    hasAudio: false,
    locales: {
      en: {
        title: 'Frame animation import',
        summary: 'Import image sequences as frame-by-frame animation assets with automated parameter setup.',
        transcript: [
          '0:00 — Open the Turboism frame animation importer inside Cubism Editor.',
          '0:07 — Pick an ordered folder or sequence of PNG frames.',
          '0:15 — Turboism generates the ArtMeshes and binds frame visibility to a stepping parameter.',
          '0:22 — Scrub the parameter slider to preview smooth frame-by-frame playback on the model.',
        ],
      },
      zh: {
        title: '帧动画导入',
        summary: '一键导入序列帧图片，自动生成图形网格并绑定逐帧切换参数。',
        transcript: [
          '0:00 — 在 Cubism Editor 中打开 Turboism 帧动画导入工具。',
          '0:07 — 选择按顺序命名的 PNG 序列帧文件夹。',
          '0:15 — Turboism 自动创建图形网格，并将各帧显隐绑定到步进参数。',
          '0:22 — 拖动参数滑块即可在模型上流畅预览逐帧动画效果。',
        ],
      },
      ja: {
        title: 'フレームアニメーションのインポート',
        summary: '連番画像を一括インポートし、パラメータ連動のコマ送りアニメーションを自動構築します。',
        transcript: [
          '0:00 — Cubism Editor 内で Turboism のフレームアニメーションインポートを開きます。',
          '0:07 — 連番の PNG 画像フォルダまたはファイル群を選択します。',
          '0:15 — Turboism がアートメッシュを生成し、各フレームの表示切替をパラメータに自動で割り当てます。',
          '0:22 — パラメータを動かしてモデル上の滑らかなコマ送り再生を確認します。',
        ],
      },
      ko: {
        title: '프레임 애니메이션 가져오기',
        summary: '연속 이미지 시퀀스를 가져와 파라미터 기반 프레임 애니메이션으로 자동 구성합니다.',
        transcript: [
          '0:00 — Cubism Editor에서 Turboism 프레임 애니메이션 가져오기 도구를 엽니다.',
          '0:07 — 순서대로 정렬된 PNG 시퀀스 폴더나 이미지를 선택합니다.',
          '0:15 — Turboism이 아트메쉬를 생성하고 각 프레임 표시를 단계 파라미터에 자동 연결합니다.',
          '0:22 — 파라미터 슬라이더를 움직여 모델에서 부드러운 프레임 애니메이션을 확인합니다.',
        ],
      },
    },
  },
  {
    id: 'BV1AFnN63EX3',
    hasAudio: false,
    locales: {
      en: {
        title: '3D model import',
        summary: 'Bring 3D reference models into Cubism Editor to guide head turns and perspective rigging.',
        transcript: [
          '0:00 — Launch the 3D model importer from Turboism in Cubism Editor.',
          '0:07 — Select a 3D model file to load into the viewport alongside the Live2D canvas.',
          '0:15 — Rotate and align the 3D model angles to match your rigging axes.',
          '0:22 — Use the 3D view as a live perspective reference while sculpting X/Y/Z parameters.',
        ],
      },
      zh: {
        title: '3D 模型导入',
        summary: '将 3D 模型导入 Cubism 视口作为立体参考，辅助头部转面与透视绑定。',
        transcript: [
          '0:00 — 在 Cubism Editor 中通过 Turboism 打开 3D 模型导入功能。',
          '0:07 — 选择本地 3D 模型文件并加载到 Live2D 画布旁。',
          '0:15 — 旋转并校准 3D 模型的朝向，使其与当前绑定角度对齐。',
          '0:22 — 在调整 X/Y/Z 轴参数时借助 3D 视图实时对照透视关系。',
        ],
      },
      ja: {
        title: '3D モデルのインポート',
        summary: '3D モデルを Cubism 内に読み込み、顔の向きや立体パースのガイドとして活用します。',
        transcript: [
          '0:00 — Cubism Editor で Turboism の 3D モデルインポートを起動します。',
          '0:07 — 3D モデルファイルを選択し、Live2D キャンバスと並べて読み込みます。',
          '0:15 — 3D モデルを回転・位置合わせしてリギング軸に揃えます。',
          '0:22 — X/Y/Z パラメータ造形時の立体ガイドとしてリアルタイムに参照します。',
        ],
      },
      ko: {
        title: '3D 모델 가져오기',
        summary: '3D 모델을 Cubism 안으로 불러와 각도와 원근감을 확인하며 리깅할 수 있습니다.',
        transcript: [
          '0:00 — Cubism Editor에서 Turboism 3D 모델 가져오기 기능을 실행합니다.',
          '0:07 — 3D 모델 파일을 선택해 Live2D 캔버스와 함께 불러옵니다.',
          '0:15 — 3D 모델의 각도와 위치를 리깅 축에 맞게 정렬합니다.',
          '0:22 — X/Y/Z 파라미터를 조형할 때 실시간 입체 가이드로 활용합니다.',
        ],
      },
    },
  },
  {
    id: 'BV11Xni6NEHn',
    hasAudio: false,
    locales: {
      en: {
        title: 'Custom UI themes',
        summary: 'Switch Cubism Editor colors and visual themes on the fly without restarting the app.',
        transcript: [
          '0:00 — Open the Turboism theme switcher inside Live2D Cubism Editor.',
          '0:07 — Preview available light, dark, and accent color palettes.',
          '0:15 — Select a custom theme to restyle panels, toolbars, and borders immediately.',
          '0:22 — Continue rigging with a comfortable contrast scheme tailored to your workspace.',
        ],
      },
      zh: {
        title: '自定义 UI 主题',
        summary: '无需重启软件即可实时切换 Cubism Editor 界面配色与自定义主题。',
        transcript: [
          '0:00 — 在 Live2D Cubism Editor 中打开 Turboism 主题切换面板。',
          '0:07 — 浏览预设的浅色、深色与自定义强调色方案。',
          '0:15 — 选择目标主题后，面板、工具栏和边框样式立即生效。',
          '0:22 — 在更符合个人习惯的界面对比度下继续创作。',
        ],
      },
      ja: {
        title: 'カスタム UI テーマ',
        summary: 'アプリを再起動せずに Cubism Editor の配色やカスタムテーマを即座に切り替えます。',
        transcript: [
          '0:00 — Live2D Cubism Editor 内で Turboism のテーマ切替を開きます。',
          '0:07 — ライト、ダーク、アクセントカラーのプリセットをプレビューします。',
          '0:15 — カスタムテーマを選ぶと、パネルやツールバーの配色が即座に反映されます。',
          '0:22 — 作業環境に合った見やすいコントラストのままリギングを続けられます。',
        ],
      },
      ko: {
        title: '사용자 UI 테마',
        summary: '프로그램을 재시작하지 않고 Cubism Editor의 색상과 UI 테마를 즉시 변경합니다.',
        transcript: [
          '0:00 — Live2D Cubism Editor에서 Turboism 테마 전환 메뉴를 엽니다.',
          '0:07 — 라이트, 다크 및 강조 색상 팔레트를 미리 확인합니다.',
          '0:15 — 원하는 사용자 테마를 선택하면 패널과 툴바 스타일이 즉시 적용됩니다.',
          '0:22 — 작업 환경에 맞는 편안한 대비로 리깅 작업을 이어갑니다.',
        ],
      },
    },
  },
  {
    id: 'BV1A4WB6kE3Z',
    hasAudio: false,
    locales: {
      en: {
        title: 'Native Tab enhancements',
        summary: 'Navigate open documents faster with improved native tab controls, reordering, and quick actions.',
        transcript: [
          '0:00 — Open multiple model and animation tabs in Live2D Cubism Editor.',
          '0:07 — Use Turboism tab enhancements to reorder, middle-click close, or switch tabs rapidly.',
          '0:15 — Open the tab context menu for batch actions like closing other tabs.',
          '0:22 — Keep multi-file workspaces organized without hunting through cramped tab bars.',
        ],
      },
      zh: {
        title: '原生 Tab 增强',
        summary: '为 Cubism 原生标签页增加拖拽排序、快捷关闭与批量管理等增强体验。',
        transcript: [
          '0:00 — 在 Live2D Cubism Editor 中同时打开多个模型与动画标签页。',
          '0:07 — 使用 Turboism 标签页增强功能进行快速切换、排序与中键关闭。',
          '0:15 — 通过标签右键菜单执行关闭其他标签等批量操作。',
          '0:22 — 在多文件协作时让顶部标签栏保持清爽有序。',
        ],
      },
      ja: {
        title: 'ネイティブ Tab 強化',
        summary: '複数タブの並び替えや素早いクローズ、一括操作でネイティブタブの使い勝手を向上します。',
        transcript: [
          '0:00 — Live2D Cubism Editor で複数のモデルやアニメーションタブを開きます。',
          '0:07 — Turboism のタブ強化機能で並び替えやミドルクリック終了、高速切替を行います。',
          '0:15 — タブのコンテキストメニューから他タブを一括で閉じるなどの操作を実行します。',
          '0:22 — 複数ファイルを開いた作業でもタブバーをすっきり整理できます。',
        ],
      },
      ko: {
        title: '네이티브 Tab 강화',
        summary: '기본 문서 탭에 정렬, 빠른 닫기, 일괄 관리 기능을 더해 다중 파일 작업을 매끄럽게 만듭니다.',
        transcript: [
          '0:00 — Live2D Cubism Editor에서 여러 모델과 애니메이션 탭을 엽니다.',
          '0:07 — Turboism 탭 강화 기능으로 순서를 바꾸거나 가운데 클릭으로 빠르게 닫습니다.',
          '0:15 — 탭 컨텍스트 메뉴에서 다른 탭 모두 닫기 등 일괄 작업을 실행합니다.',
          '0:22 — 여러 파일을 동시에 다룰 때도 탭 표시줄을 깔끔하게 유지합니다.',
        ],
      },
    },
  },
  {
    id: 'BV1c8WB66Ehi',
    hasAudio: false,
    locales: {
      en: {
        title: 'Batch parameter transfer',
        summary: 'Move keyforms across multiple objects from one parameter to another in a single batch operation.',
        transcript: [
          '0:00 — Select multiple ArtMeshes or deformers bound to an existing parameter.',
          '0:07 — Open the Turboism batch parameter transfer dialog and choose source and target parameters.',
          '0:15 — Run the transfer to migrate all keyform values automatically without manual re-keying.',
          '0:22 — Test the target parameter slider to verify every object moved cleanly.',
        ],
      },
      zh: {
        title: '参数批量转移',
        summary: '将多个对象上绑定的关键帧形态一次性从源参数批量迁移至目标参数。',
        transcript: [
          '0:00 — 选中多个已经绑定了参数的图形网格或变形器。',
          '0:07 — 打开 Turboism 参数批量转移窗口，指定源参数与目标参数。',
          '0:15 — 执行转移，所有关键帧形态自动迁移，无需逐个重新打点。',
          '0:22 — 拖动目标参数滑块，确认全部对象的形变已完整迁移。',
        ],
      },
      ja: {
        title: 'パラメータの一括移行',
        summary: '複数オブジェクトのキーフォームを別のパラメータへ一括で安全に移行します。',
        transcript: [
          '0:00 — 既存パラメータに紐づいた複数のアートメッシュやデフォーマを選択します。',
          '0:07 — Turboism のパラメータ一括移行ダイアログで移行元と移行先を指定します。',
          '0:15 — 移行を実行すると、手作業の打ち直しなしで全キーフォームが自動移行されます。',
          '0:22 — 移行先パラメータを動かし、すべてのオブジェクトが正しく動くことを確認します。',
        ],
      },
      ko: {
        title: '파라미터 일괄 이동',
        summary: '여러 오브젝트의 키폼을 원본 파라미터에서 대상 파라미터로 한 번에 옮깁니다.',
        transcript: [
          '0:00 — 기존 파라미터에 연결된 여러 아트메쉬나 디포머를 선택합니다.',
          '0:07 — Turboism 파라미터 일괄 이동 창에서 원본과 대상 파라미터를 지정합니다.',
          '0:15 — 이동을 실행해 수동 재작업 없이 모든 키폼 값을 자동으로 이전합니다.',
          '0:22 — 대상 파라미터 슬라이더를 움직여 모든 오브젝트가 정상 반영되었는지 확인합니다.',
        ],
      },
    },
  },
  {
    id: 'BV1r8WB6zE36',
    hasAudio: false,
    locales: {
      en: {
        title: 'Parameter lock and sync',
        summary: 'Lock sensitive parameters against accidental edits and sync linked parameter sliders together.',
        transcript: [
          '0:00 — Open the Parameter panel with paired controls such as left and right eyes.',
          '0:07 — Toggle parameter lock on finished parameters to prevent unintended keyframe edits.',
          '0:15 — Enable parameter sync so moving one slider updates its paired parameter simultaneously.',
          '0:22 — Preview symmetrical expressions smoothly with synchronized parameter playback.',
        ],
      },
      zh: {
        title: '参数锁定与同步',
        summary: '锁定已完成的参数防止误改，并支持将成对参数联动同步拖动。',
        transcript: [
          '0:00 — 在参数面板中定位左右眼等需要成对调试的参数。',
          '0:07 — 锁定已完成的参数，避免后续操作误触修改关键帧。',
          '0:15 — 开启参数同步后，拖动其中一个滑块即可同步联动配对参数。',
          '0:22 — 流畅预览对称表情与联动动作效果。',
        ],
      },
      ja: {
        title: 'パラメータのロックと同期',
        summary: '仕上げたパラメータをロックして誤操作を防ぎ、対になるパラメータを同期操作します。',
        transcript: [
          '0:00 — 左右の目など対になるパラメータをパラメータパネルで表示します。',
          '0:07 — 完成したパラメータをロックし、意図しないキー編集を防ぎます。',
          '0:15 — パラメータ同期を有効にすると、片方のスライダー操作でもう一方も連動します。',
          '0:22 — 同期されたスライダーで左右対称の表情を滑らかに確認します。',
        ],
      },
      ko: {
        title: '파라미터 잠금 및 동기화',
        summary: '완료된 파라미터를 잠가 실수를 방지하고, 짝을 이루는 파라미터 슬라이더를 함께 동기화합니다.',
        transcript: [
          '0:00 — 파라미터 패널에서 양쪽 눈처럼 쌍으로 동작하는 파라미터를 확인합니다.',
          '0:07 — 완성된 파라미터를 잠가 의도치 않은 키프레임 수정을 막습니다.',
          '0:15 — 파라미터 동기화를 켜서 한 슬라이더를 움직일 때 짝 파라미터도 함께 움직이게 합니다.',
          '0:22 — 동기화된 파라미터로 대칭 표정을 부드럽게 미리 확인합니다.',
        ],
      },
    },
  },
  {
    id: 'BV1A9sL6UErQ',
    hasAudio: false,
    locales: {
      en: {
        title: 'ArtMesh mirror axis operations',
        summary: 'Define a custom mirror axis to flip or symmetrize ArtMesh vertices with precision.',
        transcript: [
          '0:00 — Select an ArtMesh that needs symmetrical vertex alignment.',
          '0:07 — Place and adjust the Turboism mirror axis directly on the canvas.',
          '0:15 — Run the mirror operation to copy or flip vertex positions across the axis.',
          '0:22 — Inspect the resulting symmetric mesh ready for clean rigging.',
        ],
      },
      zh: {
        title: '图形网格镜像轴操作',
        summary: '在画布上自定义镜像轴，精准翻转或对称化图形网格顶点。',
        transcript: [
          '0:00 — 选中需要对称调整顶点的图形网格。',
          '0:07 — 在画布上放置并微调 Turboism 镜像参考轴。',
          '0:15 — 执行镜像操作，沿参考轴精准复制或翻转顶点位置。',
          '0:22 — 检查生成的对称网格，直接进入后续绑定流程。',
        ],
      },
      ja: {
        title: 'アートメッシュのミラー軸操作',
        summary: 'キャンバス上に任意のミラー軸を設定し、アートメッシュ頂点を正確に反転・対称化します。',
        transcript: [
          '0:00 — 頂点を左右対称に整えたいアートメッシュを選択します。',
          '0:07 — キャンバス上で Turboism のミラー軸を配置・調整します。',
          '0:15 — ミラー操作を実行し、軸を基準に頂点位置を複製または反転します。',
          '0:22 — きれいに揃った対称メッシュを確認し、そのままリギングに進みます。',
        ],
      },
      ko: {
        title: '아트메쉬 미러 축 조작',
        summary: '캔버스에 사용자 지정 미러 축을 배치해 아트메쉬 정점을 정밀하게 반전하거나 대칭화합니다.',
        transcript: [
          '0:00 — 정점을 대칭으로 정리할 아트메쉬를 선택합니다.',
          '0:07 — 캔버스 위에 Turboism 미러 축을 배치하고 위치를 맞춥니다.',
          '0:15 — 미러 작업을 실행해 축 기준으로 정점 위치를 복제하거나 반전합니다.',
          '0:22 — 깔끔하게 대칭 정렬된 메쉬 결과를 확인합니다.',
        ],
      },
    },
  },
  {
    id: 'BV1CFyWziED4',
    hasAudio: false,
    locales: {
      en: {
        title: 'Recent file preview thumbnails',
        summary: 'Hover or browse recent projects with visual model thumbnails so you always open the right file.',
        transcript: [
          '0:00 — Open the recent files menu in Live2D Cubism Editor.',
          '0:07 — Hover across recent project paths to view crisp preview thumbnails generated by Turboism.',
          '0:15 — Distinguish similar file versions visually without opening each project first.',
          '0:21 — Click the desired thumbnail entry to load the exact model immediately.',
        ],
      },
      zh: {
        title: '最近预览缩略图',
        summary: '在最近文件列表中直接查看模型预览缩略图，一眼区分不同版本工程。',
        transcript: [
          '0:00 — 在 Live2D Cubism Editor 中打开最近文件列表。',
          '0:07 — 将鼠标悬停在历史工程条目上，查看 Turboism 生成的清晰预览缩略图。',
          '0:15 — 无需逐个打开文件，即可直观区分名称相近的模型版本。',
          '0:21 — 点击目标条目即可立即加载正确的工程文件。',
        ],
      },
      ja: {
        title: '最近使ったファイルのプレビューサムネイル',
        summary: '最近使ったファイル一覧にモデルのサムネイルを表示し、目的のファイルを迷わず開けます。',
        transcript: [
          '0:00 — Live2D Cubism Editor で最近使ったファイルメニューを開きます。',
          '0:07 — 履歴項目にカーソルを合わせ、Turboism が生成したプレビューサムネイルを確認します。',
          '0:15 — 似た名前のバージョンもファイルを開かずに視覚的に見分けられます。',
          '0:21 — 目的のサムネイル項目をクリックして即座にモデルを読み込みます。',
        ],
      },
      ko: {
        title: '최근 파일 미리보기 썸네일',
        summary: '최근 파일 목록에서 모델 썸네일을 미리 확인해 원하는 버전의 프로젝트를 바로 엽니다.',
        transcript: [
          '0:00 — Live2D Cubism Editor에서 최근 파일 메뉴를 엽니다.',
          '0:07 — 최근 항목에 마우스를 올려 Turboism이 생성한 미리보기 썸네일을 확인합니다.',
          '0:15 — 파일 이름이 비슷해도 열어 보지 않고 시각적으로 버전을 구분합니다.',
          '0:21 — 원하는 항목을 클릭해 해당 모델을 즉시 불러옵니다.',
        ],
      },
    },
  },
  {
    id: 'BV1pFyWziEZu',
    hasAudio: false,
    locales: {
      en: {
        title: 'Texture atlas model image lock',
        summary: 'Lock placed model images in the texture atlas editor to prevent accidental shifts during packing.',
        transcript: [
          '0:00 — Open the Texture Atlas editing dialog in Live2D Cubism Editor.',
          '0:07 — Lock critical model images with Turboism so their layout positions stay fixed.',
          '0:15 — Rearrange or auto-pack surrounding parts while locked images remain untouched.',
          '0:22 — Save the atlas with zero unintended pixel shifts on protected textures.',
        ],
      },
      zh: {
        title: '纹理集模型图像锁定',
        summary: '在纹理集编辑窗口中锁定指定模型图像，自动排版或拖动时避免误移位。',
        transcript: [
          '0:00 — 在 Live2D Cubism Editor 中打开纹理集编辑窗口。',
          '0:07 — 使用 Turboism 锁定关键模型图像，固定其在纹理集中的位置。',
          '0:15 — 对其他部件进行移动或自动排版时，被锁定的图像保持纹丝不动。',
          '0:22 — 保存纹理集，确保受保护贴图不会发生意外偏移。',
        ],
      },
      ja: {
        title: 'テクスチャアトラスのモデル画像ロック',
        summary: 'テクスチャアトラス上のモデル画像をロックし、再配置や自動レイアウト時のズレを防ぎます。',
        transcript: [
          '0:00 — Live2D Cubism Editor でテクスチャアトラス編集ダイアログを開きます。',
          '0:07 — Turboism で重要なモデル画像をロックし、配置位置を固定します。',
          '0:15 — 周囲のパーツを移動・自動配置しても、ロックされた画像は動かずに保護されます。',
          '0:22 — 意図しない位置ズレなしでテクスチャアトラスを保存します。',
        ],
      },
      ko: {
        title: '텍스처 아틀라스 모델 이미지 잠금',
        summary: '텍스처 아틀라스 편집기에서 모델 이미지를 잠가 배치 작업 중 실수로 움직이지 않게 보호합니다.',
        transcript: [
          '0:00 — Live2D Cubism Editor에서 텍스처 아틀라스 편집 창을 엽니다.',
          '0:07 — Turboism으로 중요한 모델 이미지를 잠가 배치 위치를 고정합니다.',
          '0:15 — 주변 파츠를 옮기거나 자동 배치해도 잠긴 이미지는 그대로 유지됩니다.',
          '0:22 — 보호된 텍스처의 위치 어긋남 없이 아틀라스를 저장합니다.',
        ],
      },
    },
  },
  {
    id: 'BV1i7y2zpEDJ',
    hasAudio: false,
    locales: {
      en: {
        title: 'Row and column deformation for warp deformers',
        summary: 'Select and deform entire rows or columns of a warp deformer grid with smooth falloff.',
        transcript: [
          '0:00 — Select a multi-division warp deformer in Live2D Cubism Editor.',
          '0:07 — Pick an entire row or column of control points with Turboism.',
          '0:15 — Drag or scale the selected row or column to shape hair, ribbons, or clothing evenly.',
          '0:22 — Achieve clean curves in seconds instead of nudging control points one by one.',
        ],
      },
      zh: {
        title: '曲面变形器行列变形',
        summary: '整行或整列选中曲面变形器控制点并平滑联动形变，快速塑形头发与衣物。',
        transcript: [
          '0:00 — 在 Live2D Cubism Editor 中选中细分较多的曲面变形器。',
          '0:07 — 通过 Turboism 快速选中整行或整列控制点。',
          '0:15 — 整体拖动或缩放所选行列，均匀塑造头发、丝带或衣物轮廓。',
          '0:22 — 几秒即可调出顺滑曲线，无需逐个微调控制点。',
        ],
      },
      ja: {
        title: 'ワープデフォーマの行・列変形',
        summary: 'ワープデフォーマの行や列をまとめて選択・変形し、髪や衣装の曲線を素早く整えます。',
        transcript: [
          '0:00 — 分割数の多いワープデフォーマを Live2D Cubism Editor で選択します。',
          '0:07 — Turboism で制御点の行または列をまとめて選択します。',
          '0:15 — 選択した行や列を移動・拡縮し、髪やリボン、衣装を均一に形作ります。',
          '0:22 — 1 点ずつ調整する手間を省き、短時間で滑らかな曲線に仕上げます。',
        ],
      },
      ko: {
        title: '워프 디포머 행·열 변형',
        summary: '워프 디포머 제어점의 행이나 열 전체를 한 번에 선택하고 변형해 곡선을 매끄럽게 다듬습니다.',
        transcript: [
          '0:00 — 분할 수가 많은 워프 디포머를 Live2D Cubism Editor에서 선택합니다.',
          '0:07 — Turboism으로 제어점의 전체 행 또는 열을 선택합니다.',
          '0:15 — 선택한 행·열을 이동하거나 크기를 조절해 머리카락과 의상 곡선을 고르게 만듭니다.',
          '0:22 — 점을 하나씩 옮기지 않고 빠르게 깔끔한 곡선 변형을 완성합니다.',
        ],
      },
    },
  },
  {
    id: 'BV1tk1szSE6e',
    hasAudio: false,
    locales: {
      en: {
        title: 'Performance optimizations',
        summary: 'Reduce UI stutter and speed up heavy Live2D Cubism Editor models with Turboism runtime optimizations.',
        transcript: [
          '0:00 — Load a complex high-vertex Live2D model inside Cubism Editor.',
          '0:07 — Compare standard viewport scrubbing and panel responsiveness before optimization.',
          '0:15 — Enable Turboism runtime optimizations to cut redundant redraws and frame spikes.',
          '0:22 — Scrub parameters and zoom the canvas smoothly at higher, steadier frame rates.',
        ],
      },
      zh: {
        title: '性能优化',
        summary: '通过 Turboism 运行时性能优化减少重型模型的卡顿，提升视口与参数拖动流畅度。',
        transcript: [
          '0:00 — 在 Cubism Editor 中加载顶点密集的复杂 Live2D 模型。',
          '0:07 — 对比优化前拖动参数与操作面板时的视口响应延迟。',
          '0:15 — 启用 Turboism 运行时优化，减少冗余重绘与帧率抖动。',
          '0:22 — 再次拖动参数和缩放画布，帧率更高且交互明显更顺滑。',
        ],
      },
      ja: {
        title: 'パフォーマンス最適化',
        summary: 'Turboism のランタイム最適化により、重いモデル編集時のカクつきを抑えて操作を高速化します。',
        transcript: [
          '0:00 — 頂点数の多い複雑な Live2D モデルを Cubism Editor に読み込みます。',
          '0:07 — 最適化前のパラメータ操作やパネル応答の引っかかりを確認します。',
          '0:15 — Turboism のランタイム最適化を有効にし、不要な再描画とフレーム落ちを抑えます。',
          '0:22 — パラメータ操作やキャンバス拡大縮小がより高く安定したフレームレートで動作します。',
        ],
      },
      ko: {
        title: '성능 최적화',
        summary: 'Turboism 런타임 최적화로 무거운 Live2D 모델 편집 시 끊김을 줄이고 반응 속도를 높입니다.',
        transcript: [
          '0:00 — 정점이 많은 복잡한 Live2D 모델을 Cubism Editor에 불러옵니다.',
          '0:07 — 최적화 전 뷰포트 조작과 파라미터 드래그 시의 버벅임을 확인합니다.',
          '0:15 — Turboism 런타임 최적화를 적용해 불필요한 다시 그리기와 프레임 저하를 줄입니다.',
          '0:22 — 더 높고 안정적인 프레임 속도로 파라미터와 캔버스를 부드럽게 조작합니다.',
        ],
      },
    },
  },
];
