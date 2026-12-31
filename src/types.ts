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
		'settingOverlapDesc': 'Number of lines of overlap between panes (0-10)',
		'settingLanguage': 'Language',
		'settingLanguageAuto': 'Auto (follow Obsidian)',
		'settingLanguageDesc': 'Display language (auto-detected by default). Command names update after reloading the plugin.',
		'settingsGeneral': 'Workspace',
		'settingHotkeys': 'Hotkeys',
		'settingHotkeysDesc': 'Configure keyboard shortcuts in Obsidian settings → hotkeys',
		
		// 命令
		'cmdToggle': 'Toggle dual pane mode',
		'cmdToggleTriple': 'Toggle triple pane mode',
		'cmdStop': 'Stop synchronized reading',
		'cmdPageUp': 'Page up (both panes)',
		'cmdPageDown': 'Page down (both panes)',
		'cmdDoublePageUp': 'Double page up',
		'cmdDoublePageDown': 'Double page down',
		
		// 菜单
		'menuDualMode': 'Dual pane mode',
		'menuTripleMode': 'Triple pane mode',
		'menuStop': 'Stop',
		
		// 通知
		'noticeNeedFile': 'Please open a file first',
		'noticeNotSupported': 'Current view type not supported',
		'noticeLeftClosed': 'Left pane closed, stop following',
		'noticeRightClosed': 'Right pane closed, stop following',
		'noticeStopped': 'Synchronized reading stopped',
		'noticeDualStarted': 'Dual pane mode started',
		'noticeTripleStarted': 'Triple pane mode started',
		'noticeNotActive': 'Not in synchronized reading',
		'noticeTripleDowngraded': 'Left pane closed, switched to dual pane mode',
		'noticeStartingDual': 'Starting dual pane mode…',
		'noticeStartingTriple': 'Starting triple pane mode…',
		'paneRoleMain': 'main',
		'paneRoleLeft': 'left',
		'paneRoleRight': 'right',
		'statusDual': 'Dual pane',
		'statusTriple': 'Triple pane',
		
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
		'settingOverlapDesc': '两个窗格之间的重叠行数（0-10行）',
		'settingLanguage': '语言',
		'settingLanguageAuto': '自动（跟随 Obsidian）',
		'settingLanguageDesc': '显示语言（默认自动检测）。命令名称在重载插件后更新。',
		'settingsGeneral': '工作区',
		'settingHotkeys': '快捷键',
		'settingHotkeysDesc': '在 Obsidian 设置 → 快捷键中配置',
		
		// 命令
		'cmdToggle': '切换双栏模式',
		'cmdToggleTriple': '切换三栏模式',
		'cmdStop': '停止同步阅读',
		'cmdPageUp': '双栏上翻页',
		'cmdPageDown': '双栏下翻页',
		'cmdDoublePageUp': '双栏上翻两页',
		'cmdDoublePageDown': '双栏下翻两页',
		
		// 菜单
		'menuDualMode': '双栏模式',
		'menuTripleMode': '三栏模式',
		'menuStop': '停止',
		
		// 通知
		'noticeNeedFile': '请先打开一个文件',
		'noticeNotSupported': '当前视图类型不支持',
		'noticeLeftClosed': '左侧窗格已关闭，停止跟随',
		'noticeRightClosed': '右侧窗格已关闭，停止跟随',
		'noticeStopped': '同步阅读已停止',
		'noticeDualStarted': '双栏模式已启动',
		'noticeTripleStarted': '三栏模式已启动',
		'noticeNotActive': '当前未在同步阅读',
		'noticeTripleDowngraded': '左侧窗格已关闭，已切换为双栏模式',
		'noticeStartingDual': '正在启动双栏模式…',
		'noticeStartingTriple': '正在启动三栏模式…',
		'paneRoleMain': '主',
		'paneRoleLeft': '左',
		'paneRoleRight': '右',
		'statusDual': '双栏模式',
		'statusTriple': '三栏模式',
		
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
		'settingOverlapDesc': '兩個窗格之間的重疊行數（0-10行）',
		'settingLanguage': '語言',
		'settingLanguageAuto': '自動（跟隨 Obsidian）',
		'settingLanguageDesc': '顯示語言（預設自動檢測）。命令名稱在重載外掛後更新。',
		'settingsGeneral': '工作區',
		'settingHotkeys': '快捷鍵',
		'settingHotkeysDesc': '在 Obsidian 設定 → 快捷鍵中設定',
		
		// 命令
		'cmdToggle': '切換雙欄模式',
		'cmdToggleTriple': '切換三欄模式',
		'cmdStop': '停止同步閱讀',
		'cmdPageUp': '雙欄上翻頁',
		'cmdPageDown': '雙欄下翻頁',
		'cmdDoublePageUp': '雙欄上翻兩頁',
		'cmdDoublePageDown': '雙欄下翻兩頁',
		
		// 菜單
		'menuDualMode': '雙欄模式',
		'menuTripleMode': '三欄模式',
		'menuStop': '停止',
		
		// 通知
		'noticeNeedFile': '請先開啟一個檔案',
		'noticeNotSupported': '目前檢視類型不支援',
		'noticeLeftClosed': '左側窗格已關閉，停止跟隨',
		'noticeRightClosed': '右側窗格已關閉，停止跟隨',
		'noticeStopped': '同步閱讀已停止',
		'noticeDualStarted': '雙欄模式已啟動',
		'noticeTripleStarted': '三欄模式已啟動',
		'noticeNotActive': '目前未在同步閱讀',
		'noticeTripleDowngraded': '左側窗格已關閉，已切換為雙欄模式',
		'noticeStartingDual': '正在啟動雙欄模式…',
		'noticeStartingTriple': '正在啟動三欄模式…',
		'paneRoleMain': '主',
		'paneRoleLeft': '左',
		'paneRoleRight': '右',
		'statusDual': '雙欄模式',
		'statusTriple': '三欄模式',
		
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
		'settingOverlapDesc': 'ペイン間の重複行数（0-10行）',
		'settingLanguage': '言語',
		'settingLanguageAuto': '自動（Obsidian に合わせる）',
		'settingLanguageDesc': '表示言語（デフォルトで自動検出）。コマンド名はプラグインの再読み込み後に更新されます。',
		'settingsGeneral': 'ワークスペース',
		'settingHotkeys': 'ホットキー',
		'settingHotkeysDesc': 'Obsidian 設定 → ホットキーで設定',
		
		// コマンド
		'cmdToggle': '2ペインモードを切り替え',
		'cmdToggleTriple': '3ペインモードを切り替え',
		'cmdStop': '同期読み込みを停止',
		'cmdPageUp': '両方のペインを1ページ上へ',
		'cmdPageDown': '両方のペインを1ページ下へ',
		'cmdDoublePageUp': '両方のペインを2ページ上へ',
		'cmdDoublePageDown': '両方のペインを2ページ下へ',
		
		// メニュー
		'menuDualMode': '2ペインモード',
		'menuTripleMode': '3ペインモード',
		'menuStop': '停止',
		
		// 通知
		'noticeNeedFile': 'ファイルを開いてください',
		'noticeNotSupported': '現在のビュータイプはサポートされていません',
		'noticeLeftClosed': '左ペインが閉じられました',
		'noticeRightClosed': '右ペインが閉じられました',
		'noticeStopped': '同期読み込みを停止しました',
		'noticeDualStarted': '2ペインモードを開始しました',
		'noticeTripleStarted': '3ペインモードを開始しました',
		'noticeNotActive': '同期読み込み中ではありません',
		'noticeTripleDowngraded': '左ペインが閉じられたため、2ペインモードに切り替えました',
		'noticeStartingDual': '2ペインモードを開始しています…',
		'noticeStartingTriple': '3ペインモードを開始しています…',
		'paneRoleMain': 'メイン',
		'paneRoleLeft': '左',
		'paneRoleRight': '右',
		'statusDual': '2ペインモード',
		'statusTriple': '3ペインモード',
		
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
		'settingOverlapDesc': '창 간 중복 줄 수 (0-10줄)',
		'settingLanguage': '언어',
		'settingLanguageAuto': '자동 (Obsidian 설정 따름)',
		'settingLanguageDesc': '표시 언어 (기본값: 자동 감지). 명령어 이름은 플러그인을 다시 로드한 후 업데이트됩니다.',
		'settingsGeneral': '작업 공간',
		'settingHotkeys': '단축키',
		'settingHotkeysDesc': 'Obsidian 설정 → 단축키에서 설정',
		
		// 명령어
		'cmdToggle': '2창 모드 전환',
		'cmdToggleTriple': '3창 모드 전환',
		'cmdStop': '동기화 읽기 중지',
		'cmdPageUp': '양쪽 창 페이지 위로',
		'cmdPageDown': '양쪽 창 페이지 아래로',
		'cmdDoublePageUp': '양쪽 창 2페이지 위로',
		'cmdDoublePageDown': '양쪽 창 2페이지 아래로',
		
		// 메뉴
		'menuDualMode': '2창 모드',
		'menuTripleMode': '3창 모드',
		'menuStop': '중지',
		
		// 알림
		'noticeNeedFile': '파일을 먼저 열어주세요',
		'noticeNotSupported': '현재 보기 유형은 지원되지 않습니다',
		'noticeLeftClosed': '왼쪽 창이 닫혔습니다',
		'noticeRightClosed': '오른쪽 창이 닫혔습니다',
		'noticeStopped': '동기화 읽기가 중지되었습니다',
		'noticeDualStarted': '2창 모드가 시작되었습니다',
		'noticeTripleStarted': '3창 모드가 시작되었습니다',
		'noticeNotActive': '동기화 읽기 중이 아닙니다',
		'noticeTripleDowngraded': '왼쪽 창이 닫혀 2창 모드로 전환했습니다',
		'noticeStartingDual': '2창 모드를 시작하는 중…',
		'noticeStartingTriple': '3창 모드를 시작하는 중…',
		'paneRoleMain': '메인',
		'paneRoleLeft': '왼쪽',
		'paneRoleRight': '오른쪽',
		'statusDual': '2창 모드',
		'statusTriple': '3창 모드',
		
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
		'settingOverlapDesc': "Nombre de lignes de chevauchement entre les volets (0-10)",
		'settingLanguage': 'Langue',
		'settingLanguageAuto': 'Auto (suivre Obsidian)',
		'settingLanguageDesc': 'Langue d\'affichage (détection automatique par défaut). Les noms de commandes sont mis à jour après rechargement du plugin.',
		'settingsGeneral': 'Espace de travail',
		'settingHotkeys': 'Raccourcis',
		'settingHotkeysDesc': 'Configurer dans Obsidian → Raccourcis',
		
		// Commandes
		'cmdToggle': 'Activer/Désactiver mode 2 volets',
		'cmdToggleTriple': 'Activer/Désactiver mode 3 volets',
		'cmdStop': 'Arrêter la lecture synchronisée',
		'cmdPageUp': 'Page précédente (les deux volets)',
		'cmdPageDown': 'Page suivante (les deux volets)',
		'cmdDoublePageUp': 'Page précédente x2',
		'cmdDoublePageDown': 'Page suivante x2',
		
		// Menu
		'menuDualMode': 'Mode 2 volets',
		'menuTripleMode': 'Mode 3 volets',
		'menuStop': 'Arrêter',
		
		// Notifications
		'noticeNeedFile': 'Veuillez ouvrir un fichier',
		'noticeNotSupported': 'Type de vue non supporté',
		'noticeLeftClosed': 'Volet gauche fermé',
		'noticeRightClosed': 'Volet droit fermé',
		'noticeStopped': 'Lecture synchronisée arrêtée',
		'noticeDualStarted': 'Mode 2 volets activé',
		'noticeTripleStarted': 'Mode 3 volets activé',
		'noticeNotActive': 'Pas en lecture synchronisée',
		'noticeTripleDowngraded': 'Volet gauche fermé, passage en mode 2 volets',
		'noticeStartingDual': 'Activation du mode 2 volets…',
		'noticeStartingTriple': 'Activation du mode 3 volets…',
		'paneRoleMain': 'principal',
		'paneRoleLeft': 'gauche',
		'paneRoleRight': 'droite',
		'statusDual': '2 volets',
		'statusTriple': '3 volets',
		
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
		'settingOverlapDesc': 'Anzahl der überlappenden Zeilen (0-10)',
		'settingLanguage': 'Sprache',
		'settingLanguageAuto': 'Automatisch (Obsidian folgen)',
		'settingLanguageDesc': 'Anzeigesprache (Standard: automatisch). Befehlsnamen werden nach dem Neuladen des Plugins aktualisiert.',
		'settingsGeneral': 'Arbeitsbereich',
		'settingHotkeys': 'Tastenkürzel',
		'settingHotkeysDesc': 'In Obsidian Einstellungen → Tastenkürzel konfigurieren',
		
		// Befehle
		'cmdToggle': '2-Fenster-Modus umschalten',
		'cmdToggleTriple': '3-Fenster-Modus umschalten',
		'cmdStop': 'Synchronisiertes Lesen stoppen',
		'cmdPageUp': 'Seite nach oben (beide Fenster)',
		'cmdPageDown': 'Seite nach unten (beide Fenster)',
		'cmdDoublePageUp': 'Zwei Seiten nach oben',
		'cmdDoublePageDown': 'Zwei Seiten nach unten',
		
		// Menü
		'menuDualMode': '2-Fenster-Modus',
		'menuTripleMode': '3-Fenster-Modus',
		'menuStop': 'Stoppen',
		
		// Benachrichtigungen
		'noticeNeedFile': 'Bitte öffnen Sie eine Datei',
		'noticeNotSupported': 'Ansichtstyp nicht unterstützt',
		'noticeLeftClosed': 'Linkes Fenster geschlossen',
		'noticeRightClosed': 'Rechtes Fenster geschlossen',
		'noticeStopped': 'Synchronisiertes Lesen gestoppt',
		'noticeDualStarted': '2-Fenster-Modus gestartet',
		'noticeTripleStarted': '3-Fenster-Modus gestartet',
		'noticeNotActive': 'Kein synchronisiertes Lesen aktiv',
		'noticeTripleDowngraded': 'Linkes Fenster geschlossen, auf 2-Fenster-Modus umgeschaltet',
		'noticeStartingDual': '2-Fenster-Modus wird gestartet…',
		'noticeStartingTriple': '3-Fenster-Modus wird gestartet…',
		'paneRoleMain': 'Haupt',
		'paneRoleLeft': 'links',
		'paneRoleRight': 'rechts',
		'statusDual': '2 Fenster',
		'statusTriple': '3 Fenster',
		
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
		'settingOverlapDesc': 'Número de líneas de solapamiento (0-10)',
		'settingLanguage': 'Idioma',
		'settingLanguageAuto': 'Automático (seguir Obsidian)',
		'settingLanguageDesc': 'Idioma de visualización (detección automática por defecto). Los nombres de comandos se actualizan al recargar el complemento.',
		'settingsGeneral': 'Espacio de trabajo',
		'settingHotkeys': 'Atajos',
		'settingHotkeysDesc': 'Configurar en Obsidian → Atajos',
		
		// Comandos
		'cmdToggle': 'Alternar modo 2 paneles',
		'cmdToggleTriple': 'Alternar modo 3 paneles',
		'cmdStop': 'Detener lectura sincronizada',
		'cmdPageUp': 'Página anterior (ambos paneles)',
		'cmdPageDown': 'Página siguiente (ambos paneles)',
		'cmdDoublePageUp': 'Dos páginas arriba',
		'cmdDoublePageDown': 'Dos páginas abajo',
		
		// Menú
		'menuDualMode': 'Modo 2 paneles',
		'menuTripleMode': 'Modo 3 paneles',
		'menuStop': 'Detener',
		
		// Notificaciones
		'noticeNeedFile': 'Abra un archivo primero',
		'noticeNotSupported': 'Tipo de vista no soportado',
		'noticeLeftClosed': 'Panel izquierdo cerrado',
		'noticeRightClosed': 'Panel derecho cerrado',
		'noticeStopped': 'Lectura sincronizada detenida',
		'noticeDualStarted': 'Modo 2 paneles iniciado',
		'noticeTripleStarted': 'Modo 3 paneles iniciado',
		'noticeNotActive': 'No hay lectura sincronizada activa',
		'noticeTripleDowngraded': 'Panel izquierdo cerrado, cambiado a modo 2 paneles',
		'noticeStartingDual': 'Iniciando modo 2 paneles…',
		'noticeStartingTriple': 'Iniciando modo 3 paneles…',
		'paneRoleMain': 'principal',
		'paneRoleLeft': 'izquierda',
		'paneRoleRight': 'derecha',
		'statusDual': '2 paneles',
		'statusTriple': '3 paneles',
		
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
		'settingOverlapDesc': 'عدد أسطر التداخل (0-10)',
		'settingLanguage': 'اللغة',
		'settingLanguageAuto': 'تلقائي (تبع Obsidian)',
		'settingLanguageDesc': 'لغة العرض (الكشف التلقائي افتراضيًا). تُحدَّث أسماء الأوامر بعد إعادة تحميل الإضافة.',
		'settingsGeneral': 'مساحة العمل',
		'settingHotkeys': 'اختصارات لوحة المفاتيح',
		'settingHotkeysDesc': 'تكوين في إعدادات Obsidian → اختصارات',
		
		// الأوامر
		'cmdToggle': 'تبديل وضع نافذتين',
		'cmdToggleTriple': 'تبديل وضع ثلاث نوافذ',
		'cmdStop': 'إيقاف القراءة المتزامنة',
		'cmdPageUp': 'صفحة للأعلى (النافذتين)',
		'cmdPageDown': 'صفحة للأسفل (النافذتين)',
		'cmdDoublePageUp': 'صفحتان للأعلى',
		'cmdDoublePageDown': 'صفحتان للأسفل',
		
		// القائمة
		'menuDualMode': 'وضع نافذتين',
		'menuTripleMode': 'وضع ثلاث نوافذ',
		'menuStop': 'إيقاف',
		
		// الإشعارات
		'noticeNeedFile': 'الرجاء فتح ملف أولاً',
		'noticeNotSupported': 'نوع العرض غير مدعوم',
		'noticeLeftClosed': 'تم إغلاق النافذة اليسرى',
		'noticeRightClosed': 'تم إغلاق النافذة اليمنى',
		'noticeStopped': 'تم إيقاف القراءة المتزامنة',
		'noticeDualStarted': 'تم تشغيل وضع نافذتين',
		'noticeTripleStarted': 'تم تشغيل وضع ثلاث نوافذ',
		'noticeNotActive': 'لست في وضع القراءة المتزامنة',
		'noticeTripleDowngraded': 'تم إغلاق النافذة اليسرى، وتم التبديل إلى وضع نافذتين',
		'noticeStartingDual': 'جارٍ تشغيل وضع نافذتين…',
		'noticeStartingTriple': 'جارٍ تشغيل وضع ثلاث نوافذ…',
		'paneRoleMain': 'رئيسي',
		'paneRoleLeft': 'يسار',
		'paneRoleRight': 'يمين',
		'statusDual': 'نافذتان',
		'statusTriple': 'ثلاث نوافذ',
		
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
}

export const DEFAULT_SETTINGS: DualPanePluginSettings = {
	overlapLines: 2,
	language: 'auto'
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
