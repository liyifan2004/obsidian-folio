import {
	Plugin,
	Menu,
	Notice,
	MarkdownView,
	setIcon
} from 'obsidian';
import { DualPaneFollowMode, ViewMode } from './src/followMode';
import { DualPanePluginSettings, DEFAULT_SETTINGS, t, resolveLanguage, setLanguage } from './src/types';
import { DualPaneSettingTab } from './src/settings';

/**
 * MultiFolio - 多栏工作区插件
 *
 * Features:
 * - Dual Pane Mode: Main editor + Right follower (next screen)
 * - Triple Pane Mode: Left follower (prev) + Main editor + Right follower (next)
 * - Synchronized scrolling
 * - Page navigation commands
 * - Multi-language support (9 languages)
 */
export default class DualPaneSyncPlugin extends Plugin {
	settings: DualPanePluginSettings;
	followMode: DualPaneFollowMode;
	private ribbonEl: HTMLElement | null = null;
	private settingTab: DualPaneSettingTab | null = null;
	private emptyHintTimer: number | null = null;

	async onload() {
		await this.loadSettings();

		// 按设置解析并应用语言（'auto' 跟随 Obsidian）
		setLanguage(resolveLanguage(this.settings.language));

		// 初始化跟随模式
		this.followMode = new DualPaneFollowMode(this.app.workspace, this.settings, (active, mode) => {
			this.updateActiveState(active, mode);
		});

		// ========== 命令注册 ==========

		// 双栏模式命令
		this.addCommand({
			id: 'toggle-dual-pane',
			name: t('cmdToggle'),
			icon: 'columns',
			callback: () => this.toggleMode('dual')
		});

		// 三栏模式命令
		this.addCommand({
			id: 'toggle-triple-pane',
			name: t('cmdToggleTriple'),
			icon: 'layout-grid',
			callback: () => this.toggleMode('triple')
		});

		// 停止同步命令：未激活时不出现在命令面板里；从热键或自动化执行时给出说明性提示
		this.addCommand({
			id: 'stop-follow-mode',
			name: t('cmdStop'),
			icon: 'square',
			checkCallback: (checking: boolean) => {
				if (checking) return this.followMode.isFollowing();
				if (!this.followMode.isFollowing()) {
					new Notice(t('noticeNotActive'));
					return false;
				}
				this.followMode.stopFollowMode();
				return true;
			}
		});

		// 翻页命令：没有 markdown 视图时不出现在命令面板里；直接执行时提示先打开笔记
		const hasMarkdownView = (): boolean =>
			this.app.workspace.getActiveViewOfType(MarkdownView) !== null;

		this.addCommand({
			id: 'page-up',
			name: t('cmdPageUp'),
			icon: 'arrow-up',
			checkCallback: (checking: boolean) => {
				if (checking) return hasMarkdownView();
				if (!hasMarkdownView()) {
					new Notice(t('noticeNeedFile'));
					return false;
				}
				this.followMode.pageScroll('up');
				return true;
			}
		});

		this.addCommand({
			id: 'page-down',
			name: t('cmdPageDown'),
			icon: 'arrow-down',
			checkCallback: (checking: boolean) => {
				if (checking) return hasMarkdownView();
				if (!hasMarkdownView()) {
					new Notice(t('noticeNeedFile'));
					return false;
				}
				this.followMode.pageScroll('down');
				return true;
			}
		});

		this.addCommand({
			id: 'double-page-up',
			name: t('cmdDoublePageUp'),
			icon: 'chevrons-up',
			checkCallback: (checking: boolean) => {
				if (checking) return hasMarkdownView();
				if (!hasMarkdownView()) {
					new Notice(t('noticeNeedFile'));
					return false;
				}
				this.followMode.pageScroll('up');
				window.setTimeout(() => this.followMode.pageScroll('up'), 50);
				return true;
			}
		});

		this.addCommand({
			id: 'double-page-down',
			name: t('cmdDoublePageDown'),
			icon: 'chevrons-down',
			checkCallback: (checking: boolean) => {
				if (checking) return hasMarkdownView();
				if (!hasMarkdownView()) {
					new Notice(t('noticeNeedFile'));
					return false;
				}
				this.followMode.pageScroll('down');
				window.setTimeout(() => this.followMode.pageScroll('down'), 50);
				return true;
			}
		});

		// ========== 工具栏图标 ==========
		this.ribbonEl = this.addRibbonIcon('columns', t('ribbonTooltip'), (evt) => {
			this.showModeMenu(evt);
		});
		this.ribbonEl.setAttribute('aria-pressed', 'false');
		this.updateActiveState(this.followMode.isFollowing(), this.followMode.getCurrentMode());

		// ========== 设置标签页 ==========
		this.settingTab = new DualPaneSettingTab(this.app, this);
		this.addSettingTab(this.settingTab);

		// 首次启用时给一次上手提示（只弹一次，标记落在 settings 内随声明式设置一并持久化）
		if (!this.settings.seenIntro) {
			this.settings.seenIntro = true;
			void this.saveSettings();
			new Notice(t('noticeIntro'), 8000);
		}

		// 空白标签页里的轻提示：跟随工作区变化更新（稍作延迟，等空状态 DOM 渲染完）
		this.app.workspace.onLayoutReady(() => this.scheduleEmptyWorkspaceHint());
		this.registerEvent(this.app.workspace.on('layout-change', () => this.scheduleEmptyWorkspaceHint()));
		this.registerEvent(this.app.workspace.on('file-open', () => this.scheduleEmptyWorkspaceHint()));
		this.registerEvent(this.app.workspace.on('active-leaf-change', () => this.scheduleEmptyWorkspaceHint()));
	}

	/** 延迟刷新空白页轻提示，避免 layout-change 接连触发时反复重排。 */
	private scheduleEmptyWorkspaceHint(): void {
		if (this.emptyHintTimer !== null) window.clearTimeout(this.emptyHintTimer);
		this.emptyHintTimer = window.setTimeout(() => {
			this.emptyHintTimer = null;
			this.updateEmptyWorkspaceHint();
		}, 80);
	}

	/** 在空白标签页的空状态下方放一行 MultiFolio 上手轻提示（不注入其它视图）。 */
	private updateEmptyWorkspaceHint(): void {
		try {
			const doc = activeDocument;
			doc.querySelectorAll<HTMLElement>('.multifolio-empty-hint').forEach((el) => el.remove());
			if (this.followMode?.isFollowing()) return;
			const contents = Array.from(
				doc.querySelectorAll<HTMLElement>('.workspace-leaf-content[data-type="empty"] .view-content')
			);
			for (const content of contents) {
				const container = content.querySelector<HTMLElement>('.empty-state-container') ?? content;
				const hintEl = container.createDiv({ cls: 'multifolio-empty-hint' });
				const iconEl = hintEl.createSpan('multifolio-empty-hint-icon');
				setIcon(iconEl, 'columns');
				hintEl.createSpan({ cls: 'multifolio-empty-hint-text', text: t('emptyHint') });
			}
		} catch {
			// 轻提示失败不影响插件其余功能
		}
	}

	onunload() {
		// 静默清理资源（保留窗格标记以便重载后识别，O-002）
		if (this.followMode) {
			this.followMode.destroy();
		}
		if (this.emptyHintTimer !== null) {
			window.clearTimeout(this.emptyHintTimer);
			this.emptyHintTimer = null;
		}
		activeDocument.querySelectorAll<HTMLElement>('.multifolio-empty-hint').forEach((el) => el.remove());
		this.settingTab = null;
	}

	/**
	 * 把「当前是否在同步阅读、处于哪种模式」同步到 ribbon 图标。
	 *
	 * 不新增状态栏项：宿主的 `.status-bar` 是 fixed 浮层（bottom:0; right:0），
	 * 本插件再加文字项会把浮层向左加宽 60 CSS px，加重对右侧窗格底部正文的遮挡。
	 * 状态改由 ribbon 激活态 + aria-pressed + 窗格标题角色后缀表达。
	 */
	private updateActiveState(active: boolean, mode: ViewMode): void {
		if (!this.ribbonEl) return;
		this.ribbonEl.toggleClass('multifolio-ribbon-active', active);
		this.ribbonEl.setAttribute('aria-pressed', String(active));
		// 激活时换字形：双栏 columns-2 / 三栏 columns-3，颜色不能是唯一通道
		const icon = active ? (mode === 'triple' ? 'columns-3' : 'columns-2') : 'columns';
		setIcon(this.ribbonEl, icon);
		const modeLabel = mode === 'triple' ? t('menuTripleMode') : t('menuDualMode');
		this.ribbonEl.setAttribute(
			'aria-label',
			active ? `${t('ribbonTooltip')} (${modeLabel})` : t('ribbonTooltip')
		);
		// 设置页开着时同步刷新「当前状态」行
		if (this.settingTab?.containerEl?.isConnected) {
			this.settingTab.update();
		}
		this.updateEmptyWorkspaceHint();
	}

	/**
	 * 显示模式选择菜单
	 */
	private showModeMenu(evt: MouseEvent): void {
		const isActive = this.followMode.isFollowing();
		const currentMode = this.followMode.getCurrentMode();

		const menu = new Menu();

		// 双栏模式选项
		menu.addItem((item) => {
			const label = t('menuDualMode');
			const status = isActive && currentMode === 'dual'
				? ` (${t('modeActive')})`
				: '';
			item
				.setTitle(label + status)
				.setIcon(isActive && currentMode === 'dual' ? 'check' : 'columns')
				.onClick(() => this.toggleMode('dual'));
		});

		// 三栏模式选项
		menu.addItem((item) => {
			const label = t('menuTripleMode');
			const status = isActive && currentMode === 'triple'
				? ` (${t('modeActive')})`
				: '';
			item
				.setTitle(label + status)
				.setIcon(isActive && currentMode === 'triple' ? 'check' : 'layout-grid')
				.onClick(() => this.toggleMode('triple'));
		});

		// 分隔线
		menu.addSeparator();

		// 停止选项
		menu.addItem((item) => {
			item
				.setTitle(t('menuStop'))
				.setIcon('square')
				.setDisabled(!isActive)
				.onClick(() => this.followMode.stopFollowMode());
		});

		// 锚定到触发图标的矩形：鼠标点击与键盘激活（clientX/Y 为 0）一致。
		const targetNode = evt.targetNode;
		const anchorEl = targetNode?.instanceOf(HTMLElement)
			? targetNode.closest<HTMLElement>('.side-dock-ribbon-action')
			: null;
		const rect = anchorEl?.getBoundingClientRect();
		if (rect) {
			menu.showAtPosition({ x: rect.left, y: rect.bottom });
		} else {
			menu.showAtPosition({ x: evt.clientX, y: evt.clientY });
		}
	}

	/**
	 * 切换模式
	 */
	private async toggleMode(mode: ViewMode): Promise<void> {
		const isActive = this.followMode.isFollowing();
		const currentMode = this.followMode.getCurrentMode();

		if (isActive && currentMode === mode) {
			// 如果已经是当前模式，则停止
			this.followMode.stopFollowMode();
		} else {
			// 切换到指定模式
			await this.followMode.switchMode(mode);
		}
	}

	async loadSettings() {
		const data = (await this.loadData()) as Partial<DualPanePluginSettings> | null;
		this.settings = { ...DEFAULT_SETTINGS, ...(data ?? {}) };
	}

	async saveSettings() {
		// 跟随引擎持有的 settings 与本对象为同一引用，doSync 每次实时读取，
		// 无需重建引擎实例（重建会造成监听器/定时器泄漏，O-001）
		await this.saveData(this.settings);
	}
}
