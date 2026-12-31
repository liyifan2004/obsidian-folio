import {
	Plugin,
	Menu,
	Notice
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
	private statusBarEl: HTMLElement | null = null;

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
			callback: () => this.toggleMode('dual')
		});

		// 三栏模式命令
		this.addCommand({
			id: 'toggle-triple-pane',
			name: t('cmdToggleTriple'),
			callback: () => this.toggleMode('triple')
		});

		// 停止同步命令
		this.addCommand({
			id: 'stop-follow-mode',
			name: t('cmdStop'),
			callback: () => {
				if (this.followMode.isFollowing()) {
					this.followMode.stopFollowMode();
				} else {
					new Notice(t('noticeNotActive'));
				}
			}
		});

		// 翻页命令
		this.addCommand({
			id: 'page-up',
			name: t('cmdPageUp'),
			callback: () => this.followMode.pageScroll('up')
		});

		this.addCommand({
			id: 'page-down',
			name: t('cmdPageDown'),
			callback: () => this.followMode.pageScroll('down')
		});

		this.addCommand({
			id: 'double-page-up',
			name: t('cmdDoublePageUp'),
		callback: () => {
			this.followMode.pageScroll('up');
			window.setTimeout(() => this.followMode.pageScroll('up'), 50);
		}
		});

		this.addCommand({
			id: 'double-page-down',
			name: t('cmdDoublePageDown'),
		callback: () => {
			this.followMode.pageScroll('down');
			window.setTimeout(() => this.followMode.pageScroll('down'), 50);
		}
		});

		// ========== 工具栏图标 ==========
		this.ribbonEl = this.addRibbonIcon('columns', t('ribbonTooltip'), (evt) => {
			this.showModeMenu(evt);
		});
		this.ribbonEl.setAttribute('aria-pressed', 'false');

		// ========== 状态栏项 ==========
		const statusBarEl = this.addStatusBarItem();
		statusBarEl.addClass('multifolio-status');
		statusBarEl.setAttribute('role', 'button');
		statusBarEl.setAttribute('tabindex', '0');
		statusBarEl.setAttribute('aria-label', t('cmdStop'));
		this.registerDomEvent(statusBarEl, 'click', () => {
			this.followMode.stopFollowMode();
		});
		this.registerDomEvent(statusBarEl, 'keydown', (evt: KeyboardEvent) => {
			if (evt.key === 'Enter' || evt.key === ' ') {
				evt.preventDefault();
				this.followMode.stopFollowMode();
			}
		});
		this.statusBarEl = statusBarEl;
		this.updateActiveState(this.followMode.isFollowing(), this.followMode.getCurrentMode());

		// ========== 设置标签页 ==========
		this.addSettingTab(new DualPaneSettingTab(this.app, this));
	}

	onunload() {
		// 静默清理资源（保留窗格标记以便重载后识别，O-002）
		if (this.followMode) {
			this.followMode.destroy();
		}
	}

	/**
	 * 把「当前是否在同步阅读、处于哪种模式」同步到 ribbon 图标与状态栏项。
	 */
	private updateActiveState(active: boolean, mode: ViewMode): void {
		if (this.ribbonEl) {
			this.ribbonEl.toggleClass('multifolio-ribbon-active', active);
			this.ribbonEl.setAttribute('aria-pressed', String(active));
		}
		if (this.statusBarEl) {
			const label = active
				? (mode === 'triple' ? t('statusTriple') : t('statusDual'))
				: '';
			this.statusBarEl.setText(label);
			this.statusBarEl.toggleClass('multifolio-status-hidden', !active);
			this.statusBarEl.setAttribute('aria-hidden', String(!active));
		}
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
