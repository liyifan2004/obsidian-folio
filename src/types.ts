import { getLanguage } from 'obsidian';

// 语言定义
export type Language = 
	| 'en'      // English
	| 'zh'      // 简体中文
	| 'zh-TW'   // 繁體中文
	| 'ja'      // 日本語
	| 'ko'      // 한국어
	| 'fr'      // Français
	| 'de'      // Deutsch
	| 'es'      // Español
	| 'ar';     // العربية

// 语言名称
const languageNames: Record<Language, string> = {
	'en': 'English',
	'zh': '简体中文',
	'zh-TW': '繁體中文',
	'ja': '日本語',
	'ko': '한국어',
	'fr': 'Français',
	'de': 'Deutsch',
	'es': 'Español',
	'ar': 'العربية'
};

// 从 Obsidian 语言代码映射到我们的语言代码（键一律小写，查找前先归一化）
const obsidianLanguageMap: Record<string, Language> = {
	'en': 'en',
	'zh': 'zh',
	'zh-cn': 'zh',
	'zh-hans': 'zh',
	'zh-tw': 'zh-TW',
	'zh-hant': 'zh-TW',
	'zh-hk': 'zh-TW',
	'ja': 'ja',
	'ko': 'ko',
	'fr': 'fr',
	'de': 'de',
	'es': 'es',
	'ar': 'ar'
};

// 翻译数据
const translations: Record<Language, Record<string, string>> = {
	// 英语
	en: {
		// 设置
		'settingOverlap': 'Content overlap',
		'settingOverlapDesc': 'Number of lines of overlap between panes (0-10), estimated from the note line height',
		'settingLanguage': 'Language',
		'settingLanguageAuto': 'Auto (follow Obsidian)',
		'settingLanguageDesc': 'Display language (auto-detected by default). Command names update after reloading the plugin.',
		'settingsGeneral': 'Workspace',
		'settingsAppearance': 'Appearance',
		'settingStatus': 'Current status',
		'settingHowToStart': 'How to start',
		'settingHowToStartDesc': 'Open a note, then click the ribbon icon or search MultiFolio in the command palette.',
		'settingHotkeys': 'Hotkeys',
		'settingHotkeysDesc': 'Click a command to open Obsidian settings → hotkeys with that command filtered',
		'statusInactive': 'Not active',
		'statusDual': 'Dual pane',
		'statusTriple': 'Triple pane',
		'followBadge': 'Follows main',
		'edgeAtStart': 'Start of document',
		'edgeAtEnd': 'End of document',

		// 命令
		'cmdToggle': 'Toggle dual pane mode',
		'cmdToggleTriple': 'Toggle triple pane mode',
		'cmdStop': 'Stop synchronized reading',
		'cmdPageUp': 'Page up',
		'cmdPageDown': 'Page down',
		'cmdDoublePageUp': 'Double page up',
		'cmdDoublePageDown': 'Double page down',

		// 菜单
		'menuDualMode': 'Dual pane mode',
		'menuTripleMode': 'Triple pane mode',
		'menuStop': 'Stop',

		// 通知
		'noticeNeedFile': 'Open a note first, then turn pages',
		'noticeNotSupported': 'This view is not a note. Switch to a note, then try again',
		'noticeLeftClosed': 'Left pane closed, stop following',
		'noticeRightClosed': 'Right pane closed, stop following',
		'noticeStopped': 'Synchronized reading stopped',
		'noticeDualStarted': 'Dual pane mode started',
		'noticeTripleStarted': 'Triple pane mode started',
		'noticeNotActive': 'Not syncing · click the ribbon icon',
		'noticeTripleDowngraded': 'Left pane closed, switched to dual pane mode',
		'noticeStartingDual': 'Starting dual pane mode…',
		'noticeStartingTriple': 'Starting triple pane mode…',
		'noticeIntro': 'MultiFolio is ready: open a note, then click the ribbon icon or search MultiFolio in the command palette to start',
		'emptyHint': 'Open a note, then click the ribbon icon or search MultiFolio to start',
		'paneRoleMain': 'main',
		'paneRoleLeft': 'left',
		'paneRoleRight': 'right',
		
		// 工具栏
		'ribbonTooltip': 'MultiFolio: multicolumn workspace',
		
		// 功能说明
		'featureSync': 'Sync scroll',
		'featureSyncDesc': 'Scroll left pane, right pane follows automatically',
		'featureTripleDesc': 'Left (prev) + center (main) + right (next)',
		'featurePageUpDesc': 'Scroll both panes up by one page',
		'featurePageDownDesc': 'Scroll both panes down by one page',
		
		// 其他
		'support': 'Support',
		'feedback': 'Feedback',
		'docs': 'Documentation',
		
		'modeActive': 'Active',
	},
	
	// 简体中文
	zh: {
		// 设置
		'settingOverlap': '内容重叠行数',
		'settingOverlapDesc': '两个窗格之间的重叠行数（0-10 行），按正文行高估算',
		'settingLanguage': '语言',
		'settingLanguageAuto': '自动（跟随 Obsidian）',
		'settingLanguageDesc': '显示语言（默认自动检测）。命令名称在重载插件后更新。',
		'settingsGeneral': '工作区',
		'settingsAppearance': '外观',
		'settingStatus': '当前状态',
		'settingHowToStart': '怎么开始',
		'settingHowToStartDesc': '打开笔记后，点击左侧工具栏图标，或在命令面板搜索 MultiFolio。',
		'settingHotkeys': '快捷键',
		'settingHotkeysDesc': '点击命令可跳到 Obsidian 设置 → 快捷键并筛选该命令',
		'statusInactive': '未激活',
		'statusDual': '双栏模式',
		'statusTriple': '三栏模式',
		'followBadge': '跟随主栏',
		'edgeAtStart': '已在开头',
		'edgeAtEnd': '已在结尾',

		// 命令
		'cmdToggle': '切换双栏模式',
		'cmdToggleTriple': '切换三栏模式',
		'cmdStop': '停止同步阅读',
		'cmdPageUp': '上翻一页',
		'cmdPageDown': '下翻一页',
		'cmdDoublePageUp': '上翻两页',
		'cmdDoublePageDown': '下翻两页',

		// 菜单
		'menuDualMode': '双栏模式',
		'menuTripleMode': '三栏模式',
		'menuStop': '停止',

		// 通知
		'noticeNeedFile': '请先打开一个笔记，再翻页',
		'noticeNotSupported': '当前视图不是笔记，请切换到笔记后再试',
		'noticeLeftClosed': '左侧窗格已关闭，停止跟随',
		'noticeRightClosed': '右侧窗格已关闭，停止跟随',
		'noticeStopped': '同步阅读已停止',
		'noticeDualStarted': '双栏模式已启动',
		'noticeTripleStarted': '三栏模式已启动',
		'noticeNotActive': '未在同步阅读 · 点左侧图标开启',
		'noticeTripleDowngraded': '左侧窗格已关闭，已切换为双栏模式',
		'noticeStartingDual': '正在启动双栏模式…',
		'noticeStartingTriple': '正在启动三栏模式…',
		'noticeIntro': 'MultiFolio 已就绪：打开一个笔记后，点击左侧工具栏图标，或在命令面板搜索 MultiFolio 开启同步阅读',
		'emptyHint': '打开笔记后，点击左侧图标或搜索 MultiFolio 开启同步阅读',
		'paneRoleMain': '主',
		'paneRoleLeft': '左',
		'paneRoleRight': '右',
		
		// 工具栏
		'ribbonTooltip': 'MultiFolio: 多栏工作区',
		
		// 功能说明
		'featureSync': '同步滚动',
		'featureSyncDesc': '主窗格滚动，跟随窗格自动跟随',
		'featureTripleDesc': '左窗格（前一屏）+ 中窗格（主窗口）+ 右窗格（后一屏）',
		'featurePageUpDesc': '同时向上滚动一页',
		'featurePageDownDesc': '同时向下滚动一页',
		
		// 其他
		'support': '支持',
		'feedback': '反馈问题',
		'docs': '文档',
		
		'modeActive': '已启用',
	},
	
	// 繁體中文
	'zh-TW': {
		// 設置
		'settingOverlap': '內容重疊行數',
		'settingOverlapDesc': '兩個窗格之間的重疊行數（0-10 行），按正文行高估算',
		'settingLanguage': '語言',
		'settingLanguageAuto': '自動（跟隨 Obsidian）',
		'settingLanguageDesc': '顯示語言（預設自動檢測）。命令名稱在重載外掛後更新。',
		'settingsGeneral': '工作區',
		'settingsAppearance': '外觀',
		'settingStatus': '目前狀態',
		'settingHowToStart': '如何開始',
		'settingHowToStartDesc': '開啟筆記後，點擊左側工具列圖示，或在命令面板搜尋 MultiFolio。',
		'settingHotkeys': '快捷鍵',
		'settingHotkeysDesc': '點擊命令可跳到 Obsidian 設定 → 快捷鍵並篩選該命令',
		'statusInactive': '未啟用',
		'statusDual': '雙欄模式',
		'statusTriple': '三欄模式',
		'followBadge': '跟隨主欄',
		'edgeAtStart': '已在開頭',
		'edgeAtEnd': '已在結尾',

		// 命令
		'cmdToggle': '切換雙欄模式',
		'cmdToggleTriple': '切換三欄模式',
		'cmdStop': '停止同步閱讀',
		'cmdPageUp': '上翻一頁',
		'cmdPageDown': '下翻一頁',
		'cmdDoublePageUp': '上翻兩頁',
		'cmdDoublePageDown': '下翻兩頁',

		// 菜單
		'menuDualMode': '雙欄模式',
		'menuTripleMode': '三欄模式',
		'menuStop': '停止',

		// 通知
		'noticeNeedFile': '請先開啟一個筆記，再翻頁',
		'noticeNotSupported': '目前檢視不是筆記，請切換到筆記後再試',
		'noticeLeftClosed': '左側窗格已關閉，停止跟隨',
		'noticeRightClosed': '右側窗格已關閉，停止跟隨',
		'noticeStopped': '同步閱讀已停止',
		'noticeDualStarted': '雙欄模式已啟動',
		'noticeTripleStarted': '三欄模式已啟動',
		'noticeNotActive': '未在同步閱讀 · 點左側圖示開啟',
		'noticeTripleDowngraded': '左側窗格已關閉，已切換為雙欄模式',
		'noticeStartingDual': '正在啟動雙欄模式…',
		'noticeStartingTriple': '正在啟動三欄模式…',
		'noticeIntro': 'MultiFolio 已就緒：開啟筆記後，點擊左側工具列圖示，或在命令面板搜尋 MultiFolio 開始同步閱讀',
		'emptyHint': '開啟筆記後，點擊左側圖示或搜尋 MultiFolio 開始同步閱讀',
		'paneRoleMain': '主',
		'paneRoleLeft': '左',
		'paneRoleRight': '右',
		
		// 工具列
		'ribbonTooltip': 'MultiFolio: 多欄工作區',
		
		// 功能說明
		'featureSync': '同步捲動',
		'featureSyncDesc': '主窗格捲動，跟隨窗格自動跟隨',
		'featureTripleDesc': '左窗格（前一屏）+ 中窗格（主視窗）+ 右窗格（後一屏）',
		'featurePageUpDesc': '同時向上捲動一頁',
		'featurePageDownDesc': '同時向下捲動一頁',
		
		// 其他
		'support': '支援',
		'feedback': '回饋問題',
		'docs': '文件',
		
		// 模式標籤
		'modeActive': '已啟用',
	},
	
	// 日本語
	ja: {
		// 設定
		'settingOverlap': '内容の重複行数',
		'settingOverlapDesc': 'ペイン間の重複行数（0-10行、本文の行高で推定）',
		'settingLanguage': '言語',
		'settingLanguageAuto': '自動（Obsidian に合わせる）',
		'settingLanguageDesc': '表示言語（デフォルトで自動検出）。コマンド名はプラグインの再読み込み後に更新されます。',
		'settingsGeneral': 'ワークスペース',
		'settingsAppearance': '外観',
		'settingStatus': '現在の状態',
		'settingHowToStart': 'はじめ方',
		'settingHowToStartDesc': 'ノートを開き、左のリボンアイコンをクリックするか、コマンドパレットで MultiFolio を検索します。',
		'settingHotkeys': 'ホットキー',
		'settingHotkeysDesc': 'コマンドをクリックすると Obsidian 設定 → ホットキーでそのコマンドを絞り込みます',
		'statusInactive': '未起動',
		'statusDual': '2ペインモード',
		'statusTriple': '3ペインモード',
		'followBadge': 'メインに追従',
		'edgeAtStart': '文書の先頭です',
		'edgeAtEnd': '文書の末尾です',

		// コマンド
		'cmdToggle': '2ペインモードを切り替え',
		'cmdToggleTriple': '3ペインモードを切り替え',
		'cmdStop': '同期読み込みを停止',
		'cmdPageUp': '1ページ上へ',
		'cmdPageDown': '1ページ下へ',
		'cmdDoublePageUp': '2ページ上へ',
		'cmdDoublePageDown': '2ページ下へ',

		// メニュー
		'menuDualMode': '2ペインモード',
		'menuTripleMode': '3ペインモード',
		'menuStop': '停止',

		// 通知
		'noticeNeedFile': 'ノートを開いてからページを送ってください',
		'noticeNotSupported': 'このビューはノートではありません。ノートに切り替えてから再試行してください',
		'noticeLeftClosed': '左ペインが閉じられました',
		'noticeRightClosed': '右ペインが閉じられました',
		'noticeStopped': '同期読み込みを停止しました',
		'noticeDualStarted': '2ペインモードを開始しました',
		'noticeTripleStarted': '3ペインモードを開始しました',
		'noticeNotActive': '同期中ではありません · リボンから開始',
		'noticeTripleDowngraded': '左ペインが閉じられたため、2ペインモードに切り替えました',
		'noticeStartingDual': '2ペインモードを開始しています…',
		'noticeStartingTriple': '3ペインモードを開始しています…',
		'noticeIntro': 'MultiFolio の準備ができました。ノートを開き、リボンアイコンをクリックするか、コマンドパレットで MultiFolio を検索して開始してください',
		'emptyHint': 'ノートを開き、リボンアイコンをクリックするか、コマンドパレットで MultiFolio を検索して開始します',
		'paneRoleMain': 'メイン',
		'paneRoleLeft': '左',
		'paneRoleRight': '右',
		
		// リボン
		'ribbonTooltip': 'MultiFolio: マルチカラムワークスペース',
		
		// 機能説明
		'featureSync': '同期スクロール',
		'featureSyncDesc': '左ペインをスクロールすると右ペインも自動的にスクロール',
		'featureTripleDesc': '左（前）+ 中央（メイン）+ 右（次）',
		'featurePageUpDesc': '両方のペインを同時に1ページ上へスクロール',
		'featurePageDownDesc': '両方のペインを同時に1ページ下へスクロール',
		
		// その他
		'support': 'サポート',
		'feedback': 'フィードバック',
		'docs': 'ドキュメント',
		
		// モードラベル
		'modeActive': '有効',
	},
	
	// 한국어
	ko: {
		// 설정
		'settingOverlap': '콘텐츠 중복 줄 수',
		'settingOverlapDesc': '창 간 중복 줄 수 (0-10줄, 본문 줄 높이로 추정)',
		'settingLanguage': '언어',
		'settingLanguageAuto': '자동 (Obsidian 설정 따름)',
		'settingLanguageDesc': '표시 언어 (기본값: 자동 감지). 명령어 이름은 플러그인을 다시 로드한 후 업데이트됩니다.',
		'settingsGeneral': '작업 공간',
		'settingsAppearance': '모양',
		'settingStatus': '현재 상태',
		'settingHowToStart': '시작 방법',
		'settingHowToStartDesc': '노트를 연 뒤 왼쪽 리본 아이콘을 클릭하거나 명령 팔레트에서 MultiFolio를 검색하세요.',
		'settingHotkeys': '단축키',
		'settingHotkeysDesc': '명령을 클릭하면 Obsidian 설정 → 단축키에서 해당 명령으로 필터링됩니다',
		'statusInactive': '비활성',
		'statusDual': '2창 모드',
		'statusTriple': '3창 모드',
		'followBadge': '메인 따라가기',
		'edgeAtStart': '문서의 시작',
		'edgeAtEnd': '문서의 끝',

		// 명령어
		'cmdToggle': '2창 모드 전환',
		'cmdToggleTriple': '3창 모드 전환',
		'cmdStop': '동기화 읽기 중지',
		'cmdPageUp': '한 페이지 위로',
		'cmdPageDown': '한 페이지 아래로',
		'cmdDoublePageUp': '두 페이지 위로',
		'cmdDoublePageDown': '두 페이지 아래로',

		// 메뉴
		'menuDualMode': '2창 모드',
		'menuTripleMode': '3창 모드',
		'menuStop': '중지',

		// 알림
		'noticeNeedFile': '노트를 연 뒤 페이지를 넘기세요',
		'noticeNotSupported': '현재 보기는 노트가 아닙니다. 노트로 전환한 뒤 다시 시도하세요',
		'noticeLeftClosed': '왼쪽 창이 닫혔습니다',
		'noticeRightClosed': '오른쪽 창이 닫혔습니다',
		'noticeStopped': '동기화 읽기가 중지되었습니다',
		'noticeDualStarted': '2창 모드가 시작되었습니다',
		'noticeTripleStarted': '3창 모드가 시작되었습니다',
		'noticeNotActive': '동기화 중 아님 · 리본 아이콘 클릭',
		'noticeTripleDowngraded': '왼쪽 창이 닫혀 2창 모드로 전환했습니다',
		'noticeStartingDual': '2창 모드를 시작하는 중…',
		'noticeStartingTriple': '3창 모드를 시작하는 중…',
		'noticeIntro': 'MultiFolio가 준비되었습니다. 노트를 연 뒤 리본 아이콘을 클릭하거나 명령 팔레트에서 MultiFolio를 검색해 시작하세요',
		'emptyHint': '노트를 연 뒤 리본 아이콘을 클릭하거나 명령 팔레트에서 MultiFolio를 검색해 시작하세요',
		'paneRoleMain': '메인',
		'paneRoleLeft': '왼쪽',
		'paneRoleRight': '오른쪽',
		
		// 리본
		'ribbonTooltip': 'MultiFolio: 다중 열 작업 공간',
		
		// 기능 설명
		'featureSync': '동기화 스크롤',
		'featureSyncDesc': '왼쪽 창을 스크롤하면 오른쪽 창이 자동으로 따라감',
		'featureTripleDesc': '왼쪽 (이전) + 중앙 (메인) + 오른쪽 (다음)',
		'featurePageUpDesc': '양쪽 창을 동시에 한 페이지 위로 스크롤',
		'featurePageDownDesc': '양쪽 창을 동시에 한 페이지 아래로 스크롤',
		
		// 기타
		'support': '지원',
		'feedback': '피드백',
		'docs': '문서',
		
		// 모드 라벨
		'modeActive': '활성화됨',
	},
	
	// Français
	fr: {
		// Paramètres
		'settingOverlap': 'Chevauchement',
		'settingOverlapDesc': "Nombre de lignes de chevauchement entre les volets (0-10), estimé d'après la hauteur de ligne du texte",
		'settingLanguage': 'Langue',
		'settingLanguageAuto': 'Auto (suivre Obsidian)',
		'settingLanguageDesc': 'Langue d\'affichage (détection automatique par défaut). Les noms de commandes sont mis à jour après rechargement du plugin.',
		'settingsGeneral': 'Espace de travail',
		'settingsAppearance': 'Apparence',
		'settingStatus': 'État actuel',
		'settingHowToStart': 'Pour commencer',
		'settingHowToStartDesc': "Ouvrez une note, puis cliquez sur l'icône du ruban ou recherchez MultiFolio dans la palette de commandes.",
		'settingHotkeys': 'Raccourcis',
		'settingHotkeysDesc': 'Cliquez sur une commande pour ouvrir les paramètres Obsidian → Raccourcis avec cette commande filtrée',
		'statusInactive': 'Inactif',
		'statusDual': 'Mode 2 volets',
		'statusTriple': 'Mode 3 volets',
		'followBadge': 'Suit le principal',
		'edgeAtStart': 'Début du document',
		'edgeAtEnd': 'Fin du document',

		// Commandes
		'cmdToggle': 'Activer/Désactiver mode 2 volets',
		'cmdToggleTriple': 'Activer/Désactiver mode 3 volets',
		'cmdStop': 'Arrêter la lecture synchronisée',
		'cmdPageUp': 'Page précédente',
		'cmdPageDown': 'Page suivante',
		'cmdDoublePageUp': 'Page précédente x2',
		'cmdDoublePageDown': 'Page suivante x2',

		// Menu
		'menuDualMode': 'Mode 2 volets',
		'menuTripleMode': 'Mode 3 volets',
		'menuStop': 'Arrêter',

		// Notifications
		'noticeNeedFile': 'Ouvrez une note avant de tourner les pages',
		'noticeNotSupported': "Cette vue n'est pas une note. Passez sur une note puis réessayez",
		'noticeLeftClosed': 'Volet gauche fermé',
		'noticeRightClosed': 'Volet droit fermé',
		'noticeStopped': 'Lecture synchronisée arrêtée',
		'noticeDualStarted': 'Mode 2 volets activé',
		'noticeTripleStarted': 'Mode 3 volets activé',
		'noticeNotActive': 'Pas synchronisé · cliquez sur le ruban',
		'noticeTripleDowngraded': 'Volet gauche fermé, passage en mode 2 volets',
		'noticeStartingDual': 'Activation du mode 2 volets…',
		'noticeStartingTriple': 'Activation du mode 3 volets…',
		'noticeIntro': "MultiFolio est prêt : ouvrez une note, puis cliquez sur l'icône du ruban ou recherchez MultiFolio dans la palette de commandes pour démarrer",
		'emptyHint': "Ouvrez une note, puis cliquez sur l'icône du ruban ou recherchez MultiFolio pour démarrer",
		'paneRoleMain': 'principal',
		'paneRoleLeft': 'gauche',
		'paneRoleRight': 'droite',
		
		// Ruban
		'ribbonTooltip': 'MultiFolio: espace de travail multicolonnes',
		
		// Description des fonctionnalités
		'featureSync': 'Défilement synchronisé',
		'featureSyncDesc': 'Le volet droit suit automatiquement le volet gauche',
		'featureTripleDesc': 'Gauche (précédent) + Centre (principal) + Droite (suivant)',
		'featurePageUpDesc': 'Défiler les deux volets vers le haut',
		'featurePageDownDesc': 'Défiler les deux volets vers le bas',
		
		// Autre
		'support': 'Support',
		'feedback': 'Retour',
		'docs': 'Documentation',
		
		// Étiquettes de mode
		'modeActive': 'Actif',
	},
	
	// Deutsch
	de: {
		// Einstellungen
		'settingOverlap': 'Überlappung',
		'settingOverlapDesc': 'Anzahl der überlappenden Zeilen (0-10), geschätzt aus der Zeilenhöhe des Textes',
		'settingLanguage': 'Sprache',
		'settingLanguageAuto': 'Automatisch (Obsidian folgen)',
		'settingLanguageDesc': 'Anzeigesprache (Standard: automatisch). Befehlsnamen werden nach dem Neuladen des Plugins aktualisiert.',
		'settingsGeneral': 'Arbeitsbereich',
		'settingsAppearance': 'Darstellung',
		'settingStatus': 'Aktueller Status',
		'settingHowToStart': 'So starten Sie',
		'settingHowToStartDesc': 'Öffnen Sie eine Notiz und klicken Sie dann auf das Ribbon-Symbol oder suchen Sie MultiFolio in der Befehlspalette.',
		'settingHotkeys': 'Tastenkürzel',
		'settingHotkeysDesc': 'Klicken Sie auf einen Befehl, um die Obsidian-Einstellungen → Tastenkürzel mit diesem Befehl gefiltert zu öffnen',
		'statusInactive': 'Nicht aktiv',
		'statusDual': '2-Fenster-Modus',
		'statusTriple': '3-Fenster-Modus',
		'followBadge': 'Folgt Haupt',
		'edgeAtStart': 'Anfang des Dokuments',
		'edgeAtEnd': 'Ende des Dokuments',

		// Befehle
		'cmdToggle': '2-Fenster-Modus umschalten',
		'cmdToggleTriple': '3-Fenster-Modus umschalten',
		'cmdStop': 'Synchronisiertes Lesen stoppen',
		'cmdPageUp': 'Seite nach oben',
		'cmdPageDown': 'Seite nach unten',
		'cmdDoublePageUp': 'Zwei Seiten nach oben',
		'cmdDoublePageDown': 'Zwei Seiten nach unten',

		// Menü
		'menuDualMode': '2-Fenster-Modus',
		'menuTripleMode': '3-Fenster-Modus',
		'menuStop': 'Stoppen',

		// Benachrichtigungen
		'noticeNeedFile': 'Öffnen Sie eine Notiz, bevor Sie blättern',
		'noticeNotSupported': 'Diese Ansicht ist keine Notiz. Wechseln Sie zu einer Notiz und versuchen Sie es erneut',
		'noticeLeftClosed': 'Linkes Fenster geschlossen',
		'noticeRightClosed': 'Rechtes Fenster geschlossen',
		'noticeStopped': 'Synchronisiertes Lesen gestoppt',
		'noticeDualStarted': '2-Fenster-Modus gestartet',
		'noticeTripleStarted': '3-Fenster-Modus gestartet',
		'noticeNotActive': 'Nicht synchron · Ribbon-Symbol klicken',
		'noticeTripleDowngraded': 'Linkes Fenster geschlossen, auf 2-Fenster-Modus umgeschaltet',
		'noticeStartingDual': '2-Fenster-Modus wird gestartet…',
		'noticeStartingTriple': '3-Fenster-Modus wird gestartet…',
		'noticeIntro': 'MultiFolio ist bereit: Öffnen Sie eine Notiz und klicken Sie dann auf das Ribbon-Symbol oder suchen Sie MultiFolio in der Befehlspalette, um zu starten',
		'emptyHint': 'Öffnen Sie eine Notiz und klicken Sie auf das Ribbon-Symbol oder suchen Sie MultiFolio, um zu starten',
		'paneRoleMain': 'Haupt',
		'paneRoleLeft': 'links',
		'paneRoleRight': 'rechts',
		
		// Ribbon
		'ribbonTooltip': 'MultiFolio: Mehrspaltiger Arbeitsbereich',
		
		// Funktionsbeschreibung
		'featureSync': 'Synchronisiertes Scrollen',
		'featureSyncDesc': 'Rechtes Fenster folgt automatisch dem linken',
		'featureTripleDesc': 'Links (vorherig) + Mitte (Haupt) + Rechts (nächster)',
		'featurePageUpDesc': 'Beide Fenster gleichzeitig nach oben scrollen',
		'featurePageDownDesc': 'Beide Fenster gleichzeitig nach unten scrollen',
		
		// Sonstiges
		'support': 'Support',
		'feedback': 'Feedback',
		'docs': 'Dokumentation',
		
		// Modus-Labels
		'modeActive': 'Aktiv',
	},
	
	// Español
	es: {
		// Configuración
		'settingOverlap': 'Solapamiento',
		'settingOverlapDesc': 'Número de líneas de solapamiento entre paneles (0-10), estimado según la altura de línea del texto',
		'settingLanguage': 'Idioma',
		'settingLanguageAuto': 'Automático (seguir Obsidian)',
		'settingLanguageDesc': 'Idioma de visualización (detección automática por defecto). Los nombres de comandos se actualizan al recargar el complemento.',
		'settingsGeneral': 'Espacio de trabajo',
		'settingsAppearance': 'Apariencia',
		'settingStatus': 'Estado actual',
		'settingHowToStart': 'Cómo empezar',
		'settingHowToStartDesc': 'Abre una nota y haz clic en el icono de la cinta o busca MultiFolio en la paleta de comandos.',
		'settingHotkeys': 'Atajos',
		'settingHotkeysDesc': 'Haz clic en un comando para abrir los ajustes de Obsidian → Atajos con ese comando filtrado',
		'statusInactive': 'Inactivo',
		'statusDual': 'Modo 2 paneles',
		'statusTriple': 'Modo 3 paneles',
		'followBadge': 'Sigue principal',
		'edgeAtStart': 'Inicio del documento',
		'edgeAtEnd': 'Fin del documento',

		// Comandos
		'cmdToggle': 'Alternar modo 2 paneles',
		'cmdToggleTriple': 'Alternar modo 3 paneles',
		'cmdStop': 'Detener lectura sincronizada',
		'cmdPageUp': 'Página anterior',
		'cmdPageDown': 'Página siguiente',
		'cmdDoublePageUp': 'Dos páginas arriba',
		'cmdDoublePageDown': 'Dos páginas abajo',

		// Menú
		'menuDualMode': 'Modo 2 paneles',
		'menuTripleMode': 'Modo 3 paneles',
		'menuStop': 'Detener',

		// Notificaciones
		'noticeNeedFile': 'Abre una nota antes de pasar de página',
		'noticeNotSupported': 'Esta vista no es una nota. Cambia a una nota y vuelve a intentarlo',
		'noticeLeftClosed': 'Panel izquierdo cerrado',
		'noticeRightClosed': 'Panel derecho cerrado',
		'noticeStopped': 'Lectura sincronizada detenida',
		'noticeDualStarted': 'Modo 2 paneles iniciado',
		'noticeTripleStarted': 'Modo 3 paneles iniciado',
		'noticeNotActive': 'Sin sincronizar · clic en la cinta',
		'noticeTripleDowngraded': 'Panel izquierdo cerrado, cambiado a modo 2 paneles',
		'noticeStartingDual': 'Iniciando modo 2 paneles…',
		'noticeStartingTriple': 'Iniciando modo 3 paneles…',
		'noticeIntro': 'MultiFolio está listo: abre una nota y haz clic en el icono de la cinta o busca MultiFolio en la paleta de comandos para empezar',
		'emptyHint': 'Abre una nota y haz clic en el icono de la cinta o busca MultiFolio para empezar',
		'paneRoleMain': 'principal',
		'paneRoleLeft': 'izquierda',
		'paneRoleRight': 'derecha',
		
		// Cinta
		'ribbonTooltip': 'MultiFolio: espacio de trabajo multicolumna',
		
		// Descripción de características
		'featureSync': 'Desplazamiento sincronizado',
		'featureSyncDesc': 'El panel derecho sigue automáticamente al izquierdo',
		'featureTripleDesc': 'Izquierda (anterior) + Centro (principal) + Derecha (siguiente)',
		'featurePageUpDesc': 'Desplazar ambos paneles hacia arriba',
		'featurePageDownDesc': 'Desplazar ambos paneles hacia abajo',
		
		// Otros
		'support': 'Soporte',
		'feedback': 'Comentarios',
		'docs': 'Documentación',
		
		// Etiquetas de modo
		'modeActive': 'Activo',
	},
	
	// العربية
	ar: {
		// الإعدادات
		'settingOverlap': 'التداخل',
		'settingOverlapDesc': 'عدد أسطر التداخل بين النوافذ (0-10) مقدرة من ارتفاع سطر النص',
		'settingLanguage': 'اللغة',
		'settingLanguageAuto': 'تلقائي (تبع Obsidian)',
		'settingLanguageDesc': 'لغة العرض (الكشف التلقائي افتراضيًا). تُحدَّث أسماء الأوامر بعد إعادة تحميل الإضافة.',
		'settingsGeneral': 'مساحة العمل',
		'settingsAppearance': 'المظهر',
		'settingStatus': 'الحالة الحالية',
		'settingHowToStart': 'كيفية البدء',
		'settingHowToStartDesc': 'افتح ملاحظة ثم انقر على أيقونة الشريط الجانبي أو ابحث عن MultiFolio في لوحة الأوامر.',
		'settingHotkeys': 'اختصارات لوحة المفاتيح',
		'settingHotkeysDesc': 'انقر على أمر لفتح إعدادات Obsidian → اختصارات مع تصفية هذا الأمر',
		'statusInactive': 'غير مفعّل',
		'statusDual': 'وضع نافذتين',
		'statusTriple': 'وضع ثلاث نوافذ',
		'followBadge': 'يتبع الرئيسية',
		'edgeAtStart': 'بداية المستند',
		'edgeAtEnd': 'نهاية المستند',

		// الأوامر
		'cmdToggle': 'تبديل وضع نافذتين',
		'cmdToggleTriple': 'تبديل وضع ثلاث نوافذ',
		'cmdStop': 'إيقاف القراءة المتزامنة',
		'cmdPageUp': 'صفحة للأعلى',
		'cmdPageDown': 'صفحة للأسفل',
		'cmdDoublePageUp': 'صفحتان للأعلى',
		'cmdDoublePageDown': 'صفحتان للأسفل',

		// القائمة
		'menuDualMode': 'وضع نافذتين',
		'menuTripleMode': 'وضع ثلاث نوافذ',
		'menuStop': 'إيقاف',

		// الإشعارات
		'noticeNeedFile': 'افتح ملاحظة أولاً ثم انتقل بين الصفحات',
		'noticeNotSupported': 'هذا العرض ليس ملاحظة. انتقل إلى ملاحظة ثم حاول مرة أخرى',
		'noticeLeftClosed': 'تم إغلاق النافذة اليسرى',
		'noticeRightClosed': 'تم إغلاق النافذة اليمنى',
		'noticeStopped': 'تم إيقاف القراءة المتزامنة',
		'noticeDualStarted': 'تم تشغيل وضع نافذتين',
		'noticeTripleStarted': 'تم تشغيل وضع ثلاث نوافذ',
		'noticeNotActive': 'غير متزامن · انقر على أيقونة الشريط',
		'noticeTripleDowngraded': 'تم إغلاق النافذة اليسرى، وتم التبديل إلى وضع نافذتين',
		'noticeStartingDual': 'جارٍ تشغيل وضع نافذتين…',
		'noticeStartingTriple': 'جارٍ تشغيل وضع ثلاث نوافذ…',
		'noticeIntro': 'MultiFolio جاهز: افتح ملاحظة ثم انقر على أيقونة الشريط الجانبي أو ابحث عن MultiFolio في لوحة الأوامر للبدء',
		'emptyHint': 'افتح ملاحظة ثم انقر على أيقونة الشريط الجانبي أو ابحث عن MultiFolio للبدء',
		'paneRoleMain': 'رئيسي',
		'paneRoleLeft': 'يسار',
		'paneRoleRight': 'يمين',
		
		// الشريط
		'ribbonTooltip': 'MultiFolio: مساحة عمل متعددة الأعمدة',
		
		// وصف الميزات
		'featureSync': 'التمرير المتزامن',
		'featureSyncDesc': 'النافذة اليمنى تتبع اليسرى تلقائيًا',
		'featureTripleDesc': 'اليسار (السابق) + الوسط (الرئيسي) + اليمين (التالي)',
		'featurePageUpDesc': 'تمرير النافذتين للأعلى معًا',
		'featurePageDownDesc': 'تمرير النافذتين للأسفل معًا',
		
		// أخرى
		'support': 'الدعم',
		'feedback': 'ردود الفعل',
		'docs': 'التوثيق',
		
		// تسميات الوضع
		'modeActive': 'مفعل',
	}
};

// 当前语言
let currentLanguage: Language = 'en';

/**
 * 设置语言
 */
export function setLanguage(lang: Language): void {
	currentLanguage = lang;
}

/**
 * 取得指定语言的翻译键列表。
 *
 * 供自动化测试校验 9 种语言的键集一致性（缺键会静默回退英文，
 * 用户只会看到中英混排而没有任何报错）。
 */
export function getTranslationKeys(lang: Language): string[] {
	return Object.keys(translations[lang] ?? {});
}

/**
 * 翻译函数
 */
export function t(key: string): string {
	const translation = translations[currentLanguage]?.[key];
	if (translation) return translation;
	return translations['en']?.[key] || key;
}

/**
 * 检测 Obsidian 语言
 */
export function detectObsidianLanguage(): Language {
	try {
		const lang = getLanguage();
		const normalized = lang.toLowerCase();

		// 首先检查完整语言代码（如 zh-TW 优先于 zh）
		if (obsidianLanguageMap[normalized]) {
			return obsidianLanguageMap[normalized];
		}

		// 然后检查基础语言代码
		const baseLang = normalized.split('-')[0];
		if (obsidianLanguageMap[baseLang]) {
			return obsidianLanguageMap[baseLang];
		}
	} catch (e) {
		console.warn('Failed to detect Obsidian language:', e);
	}
	return 'en';
}

/**
 * 获取语言名称
 */
export function getLanguageName(lang: Language): string {
	return languageNames[lang] || lang;
}

/**
 * 获取所有可用语言
 */
export function getAvailableLanguages(): Language[] {
	return Object.keys(languageNames) as Language[];
}

// 插件设置接口
export interface DualPanePluginSettings {
	overlapLines: number;
	language: LanguageSetting;
	seenIntro: boolean;
}

export const DEFAULT_SETTINGS: DualPanePluginSettings = {
	overlapLines: 2,
	language: 'auto',
	seenIntro: false
};

// 语言设置：'auto' = 跟随 Obsidian 界面语言
export type LanguageSetting = 'auto' | Language;

/**
 * 解析生效语言：'auto' 或非法值回退自动检测（O-007）
 */
export function resolveLanguage(setting: LanguageSetting): Language {
	if (setting !== 'auto' && (setting as string) in languageNames) {
		return setting;
	}
	return detectObsidianLanguage();
}
