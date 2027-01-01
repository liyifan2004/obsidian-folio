import {
	WorkspaceLeaf,
	TFile,
	MarkdownView,
	Notice,
	View,
	Workspace,
	setIcon
} from 'obsidian';
		  
import { DualPanePluginSettings, t } from './types';
import {
	clampScroll,
	isAtDocumentEnd,
	isAtDocumentStart,
	leftScrollFromMain,
	mainScrollFromLeft,
	mainScrollFromRight,
	nearestBoundary,
	pageScrollTarget,
	rightScrollFromMain
} from './scrollMath';

export type ViewMode = 'dual' | 'triple';

export type PaneRole = 'main' | 'left' | 'right';

const PANE_ROLE_KEYS: Record<PaneRole, string> = {
	main: 'paneRoleMain',
	left: 'paneRoleLeft',
	right: 'paneRoleRight',
};

const PANE_ROLE_ICONS: Record<PaneRole, string> = {
	main: 'columns-2',
	left: 'panel-left',
	right: 'panel-right',
};

type EdgeSide = 'start' | 'end';

/** 窗格宽度低于该值时头部徽标只留图标（文字放不下时整体隐藏，避免半截文字）。 */
const COMPACT_HEADER_WIDTH = 240;

/** 标签页宽度低于该值时隐藏标题，只保留角色徽标。 */
const COMPACT_TAB_WIDTH = 150;

/**
 * Return a copy of a markdown view state with `mode` replaced.
 *
 * `source` (raw source editor vs live preview) belongs to the pane, not to
 * the synchronized mode: overwriting it forces every follower into raw source
 * whenever the main pane switches modes. Only `mode` is synchronized.
 */
export function withPaneMode(
	state: Record<string, unknown> | undefined,
	mode: 'source' | 'preview'
): Record<string, unknown> {
	return { ...(state ?? {}), mode };
}

/**
 * Folio - 双栏/三栏跟随模式
 */
export class DualPaneFollowMode {
	private workspace: Workspace;
	private settings: DualPanePluginSettings;

	private mainLeaf: WorkspaceLeaf | null = null;
	private leftFollowLeaf: WorkspaceLeaf | null = null;
	private rightFollowLeaf: WorkspaceLeaf | null = null;

	// 窗格身份注册表：停止后仍保留，供重启时复用/回收自有跟随窗格（O-002）
	private followerRegistry: {
		main: WorkspaceLeaf | null;
		left: WorkspaceLeaf | null;
		right: WorkspaceLeaf | null;
	} = { main: null, left: null, right: null };

	private isActive: boolean = false;
	private currentMode: ViewMode = 'dual';

	private scrollCleanups: (() => void)[] = [];
	private eventRemovers: (() => void)[] = [];
	private resizeObserver: ResizeObserver | null = null;
	private resizeDebounceTimer: number | null = null;
	private reconcileDebounceTimer: number | null = null;
	private fallbackInterval: number | null = null;
	private lastMainMode: string | null = null;
	private isReconciling: boolean = false;

	private isSyncing: boolean = false;
	private isResizing: boolean = false;
	private isStarting: boolean = false;

	private onStateChange?: (active: boolean, mode: ViewMode) => void;

	// 使用更稳定的同步：保存主窗口的滚动比例和具体位置
	private mainScrollRatio: number = 0;  // 0-1 之间的比例
	private mainScrollTop: number = 0;    // 具体像素值

	constructor(
		workspace: Workspace,
		settings: DualPanePluginSettings,
		onStateChange?: (active: boolean, mode: ViewMode) => void
	) {
		this.workspace = workspace;
		this.settings = settings;
		this.onStateChange = onStateChange;
	}

	private notifyState(): void {
		this.onStateChange?.(this.isActive, this.currentMode);
	}

	isFollowing(): boolean {
		return this.isActive;
	}

	getCurrentMode(): ViewMode {
		return this.currentMode;
	}

	/** 当前绑定在主窗格的文件名（设置页状态行用），无绑定时返回 null。 */
	getBoundFileName(): string | null {
		if (!this.isActive || !this.mainLeaf) return null;
		const file = this.getLeafFile(this.mainLeaf);
		return file ? file.basename : null;
	}

	/**
	 * 启动跟随模式
	 * opts.mainLeaf：模式切换时指定主窗格，避免因焦点漂移选错主窗格
	 */
	async startFollowMode(mode: ViewMode = 'dual', opts?: { mainLeaf?: WorkspaceLeaf }): Promise<boolean> {
		if (this.isStarting) return false;
		this.isStarting = true;
		let startingNotice: Notice | null = null;

		try {
			if (this.isActive) {
				this.stopFollowMode({ silent: true });
			}

			let activeLeaf = opts?.mainLeaf ?? this.workspace.getMostRecentLeaf();
			if (!activeLeaf) {
				new Notice(t('noticeNotSupported'));
				return false;
			}

			let file = this.getLeafFile(activeLeaf);
			if (!file) {
				new Notice(t('noticeNotSupported'));
				return false;
			}

			// 若当前窗格是注册表中的跟随窗格，而原主窗格仍可用且同文件，则恢复原角色（O-002）
			if (this.isRegisteredFollower(activeLeaf) && this.followerRegistry.main
				&& this.followerRegistry.main !== activeLeaf
				&& this.isReusable(this.followerRegistry.main, file)) {
				activeLeaf = this.followerRegistry.main;
				file = this.getLeafFile(activeLeaf) ?? file;
			}

			this.currentMode = mode;
			this.mainLeaf = activeLeaf;
			this.unmarkFollowLeaf(activeLeaf);
			this.markFollowLeaf(activeLeaf, 'main');

			// 保存当前精确的滚动状态
			this.saveMainScrollState();

			// 建栏与等待渲染合计可达 1 秒以上：先给出可见反馈（B9）
			startingNotice = new Notice(
				t(mode === 'triple' ? 'noticeStartingTriple' : 'noticeStartingDual'),
				0
			);

			if (mode === 'triple') {
				await this.setupTriplePane(file);
			} else {
				await this.setupDualPane(file);
			}

			this.isActive = true;
			this.notifyState();
			this.setupFollow();

			// 等待内容完全渲染后恢复位置
			await this.waitAndRestoreScroll();

			// 操作反馈：启动完成后把「正在启动…」替换为成功提示并短暂保留
			const modeText = mode === 'triple' ? t('noticeTripleStarted') : t('noticeDualStarted');
			startingNotice.setMessage(modeText);
			const noticeToHide = startingNotice;
			window.setTimeout(() => noticeToHide.hide(), 3000);
			this.updateActivePaneHighlight();
			return true;

		} catch (error) {
			console.error('启动跟随模式失败:', error);
			startingNotice?.hide();
			new Notice(t('noticeNotSupported'));
			this.cleanup();
			return false;
		} finally {
			this.isStarting = false;
		}
	}

	/**
	 * 保存主窗口的滚动状态
	 */
	private saveMainScrollState(): void {
		if (!this.mainLeaf) return;
		
		try {
			const container = this.getScrollContainer(this.mainLeaf.view);
			if (!container) return;
			
			this.mainScrollTop = container.scrollTop;
			const maxScroll = container.scrollHeight - container.clientHeight;
			this.mainScrollRatio = maxScroll > 0 ? this.mainScrollTop / maxScroll : 0;
		} catch {
			this.mainScrollRatio = 0;
			this.mainScrollTop = 0;
		}
	}

	/**
	 * 等待内容渲染并恢复滚动位置
	 */
	private async waitAndRestoreScroll(): Promise<void> {
		if (!this.mainLeaf) return;

		// 等待内容渲染（长文档需要更长时间）
		await this.waitForRender(this.mainLeaf, 800);

		// 恢复主窗口位置 - 优先使用比例，更稳定
		const container = this.getScrollContainer(this.mainLeaf.view);
		if (container) {
			const maxScroll = container.scrollHeight - container.clientHeight;
			const targetScroll = maxScroll > 0 ? this.mainScrollRatio * maxScroll : 0;
			
			// 使用比例和像素的加权平均，更精确
			const finalScroll = maxScroll > 0 
				? Math.min(targetScroll, maxScroll)
				: this.mainScrollTop;
			
			container.scrollTop = finalScroll;
		}

		// 等待滚动稳定
		await new Promise(resolve => window.setTimeout(resolve, 150));

		// 同步到跟随窗口
		this.forceSyncAll();
	}

	/**
	 * 等待窗口内容渲染完成
	 */
	private async waitForRender(leaf: WorkspaceLeaf, timeout: number = 500): Promise<void> {
		const startTime = Date.now();
		
		while (Date.now() - startTime < timeout) {
			const container = this.getScrollContainer(leaf.view);
			if (container && container.scrollHeight > 100) {
				// 内容似乎已加载，再等待一小段时间让渲染完成
				await new Promise(resolve => window.setTimeout(resolve, 100));
				return;
			}
			await new Promise(resolve => window.setTimeout(resolve, 50));
		}
	}

	/**
	 * 强制同步所有窗口
	 */
	private forceSyncAll(): void {
		if (!this.isActive) return;
		
		// 先让主窗口同步到其他窗口
		this.doSync('main', true);
		
		// 对于长文档，可能需要多次同步才能稳定
		window.setTimeout(() => this.doSync('main', true), 100);
		window.setTimeout(() => this.doSync('main', true), 300);
	}

	/**
	 * 设置双栏模式：复用/回收自有窗格，避免重复分栏（O-002）
	 */
	private async setupDualPane(file: TFile): Promise<void> {
		this.retireObsoleteFollowers('dual', file);
		this.rightFollowLeaf = await this.acquireOrCreateFollower('right', file);
	}

	/**
	 * 设置三栏模式
	 */
	private async setupTriplePane(file: TFile): Promise<void> {
		this.retireObsoleteFollowers('triple', file);
		this.rightFollowLeaf = await this.acquireOrCreateFollower('right', file);
		this.leftFollowLeaf = await this.acquireOrCreateFollower('left', file);
	}

	/**
	 * 回收目标模式不再需要的自有跟随窗格，并清理失效的注册项。
	 * 只处理「本插件创建（在注册表中）且仍显示目标文件」的窗格；
	 * 用户已接管（换了文件）的窗格一律不动。
	 */
	private retireObsoleteFollowers(targetMode: ViewMode, file: TFile): void {
		if (targetMode === 'dual') {
			const left = this.followerRegistry.left;
			if (left && left !== this.mainLeaf && this.isReusable(left, file)) {
				left.detach();
			}
			this.followerRegistry.left = null;
		}
		for (const role of ['main', 'left', 'right'] as const) {
			const leaf = this.followerRegistry[role];
			if (leaf && !this.isLeafValid(leaf)) {
				this.followerRegistry[role] = null;
			}
		}
	}

	/**
	 * 取得跟随窗格：优先复用注册表；其次复用带标记的同文件窗格（插件重载场景）；否则新建
	 */
	private async acquireOrCreateFollower(role: 'left' | 'right', file: TFile): Promise<WorkspaceLeaf> {
		const recorded = this.followerRegistry[role];
		if (recorded && recorded !== this.mainLeaf && this.isReusable(recorded, file)) {
			this.markFollowLeaf(recorded, role);
			return recorded;
		}

		const marked = this.findFollowLeaf(file, role);
		if (marked && marked !== this.mainLeaf) {
			this.markFollowLeaf(marked, role);
			return marked;
		}

		const leaf = this.workspace.createLeafBySplit(this.mainLeaf!, 'vertical', role === 'left');
		await new Promise(resolve => window.setTimeout(resolve, 200));

		const mainMode = this.getLeafMode(this.mainLeaf!);
		await leaf.openFile(file, { state: { mode: mainMode } });
		await this.waitForRender(leaf, 500);

		this.markFollowLeaf(leaf, role);
		return leaf;
	}

	/**
	 * 注册表窗格是否可复用：仍有效且显示目标文件
	 */
	private isReusable(leaf: WorkspaceLeaf, file: TFile): boolean {
		if (!this.isLeafValid(leaf)) return false;
		const current = this.getLeafFile(leaf);
		return !!current && current.path === file.path;
	}

	private isRegisteredFollower(leaf: WorkspaceLeaf): boolean {
		return this.followerRegistry.left === leaf || this.followerRegistry.right === leaf;
	}

	/**
	 * 设置跟随
	 */
	private setupFollow(): void {
		if (!this.isActive) return;

		this.setupScrollSync();
		this.setupWorkspaceListeners();
		this.setupResizeListener();
		this.setupFallbackPolling();
	}

	/**
	 * 设置滚动同步
	 */
	private setupScrollSync(): void {
		this.scrollCleanups.forEach(cleanup => cleanup());
		this.scrollCleanups = [];

		if (this.mainLeaf) {
			const mainContainer = this.getScrollContainer(this.mainLeaf.view);
			if (mainContainer) {
				const cleanup = this.attachScrollListener(mainContainer, 'main');
				if (cleanup) this.scrollCleanups.push(cleanup);
			}
		}

		if (this.leftFollowLeaf) {
			const leftContainer = this.getScrollContainer(this.leftFollowLeaf.view);
			if (leftContainer) {
				const cleanup = this.attachScrollListener(leftContainer, 'left');
				if (cleanup) this.scrollCleanups.push(cleanup);
			}
		}

		if (this.rightFollowLeaf) {
			const rightContainer = this.getScrollContainer(this.rightFollowLeaf.view);
			if (rightContainer) {
				const cleanup = this.attachScrollListener(rightContainer, 'right');
				if (cleanup) this.scrollCleanups.push(cleanup);
			}
		}
	}

	/**
	 * 附加滚动监听器（AbortController 统一清理）
	 */
	private attachScrollListener(container: HTMLElement, source: 'main' | 'left' | 'right'): (() => void) | null {
		let rafId: number | null = null;
		let settleTimer: number | null = null;
		// 使用容器所在窗口调度帧：popout 窗口的 rAF 不会被主窗口的后台节流拖住（B10）
		const win = container.ownerDocument.defaultView ?? window;

		const handler = () => {
			if (this.isSyncing || this.isResizing) return;
			if (rafId) return;

			rafId = win.requestAnimationFrame(() => {
				rafId = null;
				if (this.isActive && !this.isResizing) {
					// 连续滚动期间保持逐像素跟手；滚动停止后再吸附到行边界（B3）
					this.doSync(source, false);
				}
			});

			if (settleTimer !== null) win.clearTimeout(settleTimer);
			settleTimer = win.setTimeout(() => {
				settleTimer = null;
				if (this.isActive && !this.isResizing) this.doSync(source, true);
			}, 160);
		};

		const controller = new AbortController();
		container.addEventListener('scroll', handler, { passive: true, signal: controller.signal });

		return () => {
			controller.abort();
			if (rafId) win.cancelAnimationFrame(rafId);
			if (settleTimer !== null) win.clearTimeout(settleTimer);
		};
	}

	/**
	 * 设置窗口大小变化监听 - 关键改进
	 */
	private setupResizeListener(): void {
		if (this.resizeObserver) {
			this.resizeObserver.disconnect();
		}

		// 使用 ResizeObserver 监听容器大小变化
		this.resizeObserver = new ResizeObserver((entries) => {
			if (!this.isActive) return;
			
			// 标记正在调整大小，暂停滚动同步
			this.isResizing = true;
			
			// 清除之前的定时器
			if (this.resizeDebounceTimer) {
				window.clearTimeout(this.resizeDebounceTimer);
			}
			
			// 防抖：等待调整完成后重新同步
			this.resizeDebounceTimer = window.setTimeout(() => {
				if (this.isActive) {
					// 重新计算同步
					this.forceSyncAll();
					this.isResizing = false;
					this.updateActivePaneHighlight();
				}
			}, 150);
		});

		// 观察所有相关元素
		const observeContainer = (leaf: WorkspaceLeaf | null) => {
			if (!leaf) return;
			const container = this.getScrollContainer(leaf.view);
			if (container) {
				this.resizeObserver?.observe(container);
			}
			// 同时观察视图容器本身（栏宽变化）
			this.resizeObserver?.observe(leaf.view.containerEl);
		};

		observeContainer(this.mainLeaf);
		observeContainer(this.leftFollowLeaf);
		observeContainer(this.rightFollowLeaf);
	}

	/**
	 * 工作区事件驱动的状态对账（O-004）：
	 * 文件切换/活动窗格/布局变化即时触发；模式切换无专用事件，由兜底轮询覆盖
	 */
	private setupWorkspaceListeners(): void {
		const scheduleReconcile = () => {
			if (this.reconcileDebounceTimer) {
				window.clearTimeout(this.reconcileDebounceTimer);
			}
			this.reconcileDebounceTimer = window.setTimeout(() => {
				this.reconcileDebounceTimer = null;
				this.reconcile();
			}, 100);
		};

		const onLayoutChange = () => {
			window.setTimeout(() => this.checkAndCleanup(), 100);
			this.updateActivePaneHighlight();
			scheduleReconcile();
		};

		const onActiveLeafChange = () => {
			this.updateActivePaneHighlight();
			scheduleReconcile();
		};

		const ref1 = this.workspace.on('layout-change', onLayoutChange);
		const ref2 = this.workspace.on('file-open', scheduleReconcile);
		const ref3 = this.workspace.on('active-leaf-change', onActiveLeafChange);
		this.eventRemovers.push(
			() => this.workspace.offref(ref1),
			() => this.workspace.offref(ref2),
			() => this.workspace.offref(ref3)
		);
	}

	/**
	 * 低频兜底轮询（500ms）：检查主窗格模式切换（无专用事件），兼作事件遗漏兜底
	 */
	private setupFallbackPolling(): void {
		if (this.fallbackInterval) {
			window.clearInterval(this.fallbackInterval);
		}

		this.lastMainMode = this.mainLeaf ? this.getLeafMode(this.mainLeaf) : null;

		this.fallbackInterval = window.setInterval(() => {
			if (!this.isActive || !this.mainLeaf) return;
			this.reconcile();
			this.checkMainModeChange();
		}, 500);
	}

	private checkMainModeChange(): void {
		if (!this.mainLeaf) return;

		const currentMode = this.getLeafMode(this.mainLeaf);
		if (currentMode !== this.lastMainMode) {
			this.lastMainMode = currentMode;
			void this.applyModeChange(currentMode);
		}
	}

	/**
	 * Apply a mode change of the main pane to the whole workspace.
	 *
	 * Order matters here:
	 *
	 *   1. The follower panes switch mode FIRST. Their scroll container is
	 *      replaced (`.cm-scroller` → `.markdown-preview-view`), so any
	 *      listener attached before the switch would be bound to a detached
	 *      element.
	 *   2. Only THEN are the scroll listeners and the ResizeObserver rebuilt,
	 *      so they observe the containers that actually exist afterwards.
	 *
	 * Skipping step 1 would leave the followers in a different mode than the
	 * main pane — the "same document, different viewpoints" promise breaks —
	 * and the pixel-geometry sync would compare two different coordinate
	 * systems (different line heights, different line counts).
	 */
	private async applyModeChange(mode: 'source' | 'preview'): Promise<void> {
		await this.syncFollowerModes(mode);

		// Rebuild the scroll listeners: the scroll container changes identity
		// on a mode switch, so the old listeners are bound to a detached node.
		this.setupScrollSync();
		// Same reason for the ResizeObserver: it observes a concrete element
		// object, so a stale one silently stops firing — F-015 would die
		// after the first mode switch.
		this.setupResizeListener();

		window.setTimeout(() => {
			if (this.isActive) this.forceSyncAll();
		}, 300);
	}

	/**
	 * Switch the follower panes to `mode`, keeping the main pane as the
	 * reference.
	 *
	 * Uses the documented `leaf.getViewState()` / `leaf.setViewState()` pair:
	 * the markdown view's mode lives in the view state under `mode`
	 * (`'source'` / `'preview'`), and `source: true` additionally means
	 * "raw source" rather than Obsidian's live-preview editing mode. This is
	 * the same route the community uses to drive the mode toggle
	 * programmatically, so it works on every supported Obsidian version.
	 */
	private async syncFollowerModes(mode: 'source' | 'preview'): Promise<void> {
		const followers: WorkspaceLeaf[] = [];
		if (this.leftFollowLeaf) followers.push(this.leftFollowLeaf);
		if (this.rightFollowLeaf) followers.push(this.rightFollowLeaf);

		for (const leaf of followers) {
			if (!this.isLeafValid(leaf)) continue;
			try {
				if (this.getLeafMode(leaf) === mode) continue;

				const viewState = leaf.getViewState();
				// Only `mode` is synchronized. Each follower keeps its own
				// `source` flag (raw source vs live preview) instead of being
				// forced into raw source (A3).
				viewState.state = withPaneMode(viewState.state, mode);
				await leaf.setViewState(viewState);
				// The new scroll container only exists after the view has
				// re-rendered. Waiting here means the listener rebuild that
				// follows binds to the live element, not to a placeholder.
				await this.waitForRender(leaf, 500);
			} catch (error) {
				console.error('切换跟随窗格模式失败:', error);
			}
		}
	}

	/**
	 * 对账：任一窗格文件与其余不一致时，以偏离者为源同步全部窗格
	 */
	private reconcile(): void {
		if (!this.isActive || !this.mainLeaf || this.isReconciling) return;

		// 获取所有窗口的当前文件
		const mainFile = this.getLeafFile(this.mainLeaf);
		const leftFile = this.leftFollowLeaf ? this.getLeafFile(this.leftFollowLeaf) : null;
		const rightFile = this.rightFollowLeaf ? this.getLeafFile(this.rightFollowLeaf) : null;

		// 确定参考文件（以最后变化的为准）
		let targetFile: TFile | null = null;
		let source: 'main' | 'left' | 'right' | null = null;

		// 检查主窗口是否变化
		if (mainFile && (!leftFile || mainFile.path !== leftFile.path) &&
			(!rightFile || mainFile.path !== rightFile.path)) {
			targetFile = mainFile;
			source = 'main';
		}
		// 检查左窗口是否变化
		else if (leftFile && leftFile.path !== mainFile?.path) {
			targetFile = leftFile;
			source = 'left';
		}
		// 检查右窗口是否变化
		else if (rightFile && rightFile.path !== mainFile?.path) {
			targetFile = rightFile;
			source = 'right';
		}

		// 如果有变化，同步所有窗口
		if (targetFile && source) {
			void this.syncAllToFile(targetFile, source);
		}
	}

	/**
	 * 同步所有窗口到指定文件
	 */
	private async syncAllToFile(file: TFile, source: 'main' | 'left' | 'right'): Promise<void> {
		if (this.isReconciling) return;
		this.isReconciling = true;

		try {
			// 获取源窗口的模式
			let sourceLeaf: WorkspaceLeaf | null = null;
			if (source === 'main') sourceLeaf = this.mainLeaf;
			else if (source === 'left') sourceLeaf = this.leftFollowLeaf;
			else if (source === 'right') sourceLeaf = this.rightFollowLeaf;

			if (!sourceLeaf) return;

			const targetMode = this.getLeafMode(sourceLeaf);

			// 同步其他窗口
			const syncLeaf = async (leaf: WorkspaceLeaf | null) => {
				if (!leaf || leaf === sourceLeaf) return;

				const currentFile = this.getLeafFile(leaf);
				if (!currentFile || currentFile.path !== file.path) {
					await leaf.openFile(file, { state: { mode: targetMode } });
				}
			};

			await syncLeaf(this.mainLeaf);
			await syncLeaf(this.leftFollowLeaf);
			await syncLeaf(this.rightFollowLeaf);
		} finally {
			this.isReconciling = false;
		}

		// 等待加载完成后同步滚动
		window.setTimeout(() => {
			if (this.isActive) {
				this.forceSyncAll();
			}
		}, 300);
	}

	/**
	 * 执行同步 - 改进的长文档支持
	 *
	 * 全部换算走 src/scrollMath.ts 的像素几何，正向与反向严格互逆。
	 * 旧实现用「±0.5 比例」反推主窗格位置，长文档上误差可达数万像素（O-008）。
	 */
	private doSync(source: 'main' | 'left' | 'right', snapFollow: boolean = true): void {
		if (!this.isActive || !this.mainLeaf || this.isResizing) return;

		try {
			this.isSyncing = true;

			const mainContainer = this.getScrollContainer(this.mainLeaf.view);
			const rightContainer = this.rightFollowLeaf
				? this.getScrollContainer(this.rightFollowLeaf.view)
				: null;
			const leftContainer = this.leftFollowLeaf
				? this.getScrollContainer(this.leftFollowLeaf.view)
				: null;

			if (!mainContainer) {
				this.isSyncing = false;
				return;
			}

			const mainMaxScroll = mainContainer.scrollHeight - mainContainer.clientHeight;

			// 获取当前行高（动态计算，适应字号变化）
			const lineHeight = this.estimateLineHeight(mainContainer);
			const overlapOffset = this.settings.overlapLines * lineHeight;

			// 先算出主窗格的目标像素位置。
			// source === 'main' 时直接取当前值；来自跟随窗格时按几何逆运算反推。
			let targetMainScroll: number;
			let targetRightScroll: number | null = null;
			let targetLeftScroll: number | null = null;

			if (source === 'main') {
				targetMainScroll = clampScroll(mainContainer.scrollTop, mainMaxScroll);
			} else if (source === 'left' && leftContainer) {
				targetMainScroll = mainScrollFromLeft(
					leftContainer.scrollTop,
					leftContainer.clientHeight,
					overlapOffset,
					mainMaxScroll
				);
			} else if (source === 'right' && rightContainer) {
				targetMainScroll = mainScrollFromRight(
					rightContainer.scrollTop,
					mainContainer.clientHeight,
					overlapOffset,
					mainMaxScroll
				);
			} else {
				this.isSyncing = false;
				return;
			}

			// 计算跟随窗口的目标位置（与主窗格目标位置严格互逆）
			if (rightContainer) {
				targetRightScroll = rightScrollFromMain(
					targetMainScroll,
					mainContainer.clientHeight,
					overlapOffset,
					rightContainer.scrollHeight - rightContainer.clientHeight
				);
			}

			if (leftContainer) {
				targetLeftScroll = leftScrollFromMain(
					targetMainScroll,
					leftContainer.clientHeight,
					overlapOffset,
					leftContainer.scrollHeight - leftContainer.clientHeight
				);
			}

			// 跟随窗格滚动目标吸附到行边界，避免窗格顶部切出半截首行（B3）
			if (snapFollow) {
				if (rightContainer && targetRightScroll !== null) {
					targetRightScroll = this.snapFollowScrollToLine(rightContainer, targetRightScroll);
				}
				if (leftContainer && targetLeftScroll !== null) {
					targetLeftScroll = this.snapFollowScrollToLine(leftContainer, targetLeftScroll);
				}
			}

			// 边界占位：跟随栏已到文档头/尾时隐藏与主栏重复的正文并显示提示
			const showLeftStart = !!leftContainer && isAtDocumentStart(
				targetMainScroll,
				leftContainer.clientHeight,
				overlapOffset
			);
			this.setEdgePlaceholder(this.leftFollowLeaf, 'start', showLeftStart);

			if (rightContainer) {
				const rightMaxScroll = rightContainer.scrollHeight - rightContainer.clientHeight;
				const rawRightScroll = targetMainScroll + mainContainer.clientHeight - overlapOffset;
				const showRightEnd = isAtDocumentEnd(
					targetMainScroll,
					mainMaxScroll,
					rawRightScroll,
					rightMaxScroll
				);
				this.setEdgePlaceholder(this.rightFollowLeaf, 'end', showRightEnd);
			} else {
				this.setEdgePlaceholder(this.rightFollowLeaf, 'end', false);
			}

			// 应用滚动位置（跳过源窗口）
			const threshold = 3; // 像素阈值

			if (source !== 'main' && Math.abs(mainContainer.scrollTop - targetMainScroll) > threshold) {
				mainContainer.scrollTop = targetMainScroll;
			}

			if (source !== 'left' && leftContainer && targetLeftScroll !== null
				&& Math.abs(leftContainer.scrollTop - targetLeftScroll) > threshold) {
				leftContainer.scrollTop = targetLeftScroll;
			}

			if (source !== 'right' && rightContainer && targetRightScroll !== null
				&& Math.abs(rightContainer.scrollTop - targetRightScroll) > threshold) {
				rightContainer.scrollTop = targetRightScroll;
			}

			const sourceContainer = source === 'left' ? leftContainer
				: source === 'right' ? rightContainer
				: mainContainer;
			const win = (sourceContainer ?? mainContainer).ownerDocument.defaultView ?? window;
			win.setTimeout(() => { this.isSyncing = false; }, 16);
		} catch (error) {
			console.error('同步滚动失败:', error);
			this.isSyncing = false;
		}
	}

	/**
	 * 获取 MarkdownView 的滚动容器
	 */
	private getScrollContainer(view: View): HTMLElement | null {
		try {
			const containerEl = view.containerEl;
			if (!containerEl) return null;

			// 优先使用公开 API getMode()（R-001），非 MarkdownView 回退到状态读取
			let mode: string | undefined;
			if (view instanceof MarkdownView) {
				mode = view.getMode();
			} else {
				try {
					const state = view.getState() as { mode?: string };
					mode = state.mode;
				} catch {
					mode = undefined;
				}
			}

			if (mode === 'preview') {
				const previewView = containerEl.querySelector('.markdown-preview-view');
				if (previewView?.instanceOf(HTMLElement)) return previewView;
			} else {
				const cmScroller = containerEl.querySelector('.cm-scroller');
				if (cmScroller?.instanceOf(HTMLElement)) return cmScroller;
			}

			const viewContent = containerEl.querySelector('.view-content');
			if (viewContent?.instanceOf(HTMLElement)) return viewContent;

			return containerEl;
		} catch {
			return null;
		}
	}

	/**
	 * 估算行高（每次重新计算，适应字号变化）
	 */
	private estimateLineHeight(container: HTMLElement): number {
		try {
			const sampleEl = container.querySelector('p, .cm-line, .markdown-preview-sizer > div');
			if (sampleEl?.instanceOf(HTMLElement)) {
				const win = container.ownerDocument.defaultView ?? window;
				const computedStyle = win.getComputedStyle(sampleEl);
				const lineHeight = parseFloat(computedStyle.lineHeight);
				if (!isNaN(lineHeight) && lineHeight > 0 && lineHeight < 200) {
					return lineHeight;
				}
				const fontSize = parseFloat(computedStyle.fontSize);
				if (!isNaN(fontSize) && fontSize > 0) {
					return fontSize * 1.5;
				}
			}
		} catch {
			// 取样式失败时回退到默认行高
		}
		return 28;
	}

	/**
	 * 把跟随窗格的目标滚动位置吸附到最近的行/块边界。
	 *
	 * 预览视图按段落/列表项的行高拆出行顶边界；源码视图按 `.cm-line` 顶部对齐。
	 * 吸附范围 ±36px（约 1.5 行），落在空白间距时不移动。
	 */
	private snapFollowScrollToLine(container: HTMLElement, target: number): number {
		const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
		if (target <= 0 || target >= maxScroll) return clampScroll(target, maxScroll);
		try {
			const win = container.ownerDocument.defaultView ?? window;
			const containerRect = container.getBoundingClientRect();
			const toContentY = (viewportY: number): number =>
				viewportY - containerRect.top + container.scrollTop;
			const boundaries: number[] = [];
			const lineElements = container.querySelectorAll<HTMLElement>('.cm-line');
			if (lineElements.length > 0) {
				lineElements.forEach((line) => {
					const rect = line.getBoundingClientRect();
					if (rect.height > 0) boundaries.push(toContentY(rect.top));
				});
			} else {
				const blocks = container.querySelectorAll<HTMLElement>(
					'.markdown-preview-sizer p, .markdown-preview-sizer li, ' +
					'.markdown-preview-sizer h1, .markdown-preview-sizer h2, ' +
					'.markdown-preview-sizer h3, .markdown-preview-sizer h4, ' +
					'.markdown-preview-sizer h5, .markdown-preview-sizer h6, ' +
					'.markdown-preview-sizer blockquote'
				);
				blocks.forEach((block) => {
					const rect = block.getBoundingClientRect();
					if (rect.height <= 0) return;
					const top = toContentY(rect.top);
					const bottom = toContentY(rect.bottom);
					if (bottom < target - 80 || top > target + 80) return;
					const style = win.getComputedStyle(block);
					let lineHeight = parseFloat(style.lineHeight);
					if (!Number.isFinite(lineHeight) || lineHeight <= 0) {
						const fontSize = parseFloat(style.fontSize);
						lineHeight = Number.isFinite(fontSize) && fontSize > 0 ? fontSize * 1.5 : 24;
					}
					const lines = Math.max(1, Math.round(rect.height / lineHeight));
					for (let i = 0; i < lines; i += 1) boundaries.push(top + i * lineHeight);
					boundaries.push(bottom);
				});
			}
			return clampScroll(nearestBoundary(target, boundaries, 36), maxScroll);
		} catch {
			return clampScroll(target, maxScroll);
		}
	}

	/**
	 * 翻页：跟随模式下滚动主窗格（其余窗格经同步跟随）；
	 * 未激活时回退为滚动当前活动的 Markdown 视图（O-005）
	 */
	pageScroll(direction: 'up' | 'down'): void {
		let container: HTMLElement | null = null;
		const activeView = this.workspace.getActiveViewOfType(MarkdownView);
		const activeLeaf = activeView?.leaf;

		if (this.isActive && this.mainLeaf) {
			// 翻页以焦点所在列为准：焦点在左/右跟随列时滚该列，
			// 由 doSync 的反向换算带动其余列（B2）。
			if (activeLeaf && activeLeaf === this.leftFollowLeaf && this.leftFollowLeaf) {
				container = this.getScrollContainer(this.leftFollowLeaf.view);
			} else if (activeLeaf && activeLeaf === this.rightFollowLeaf && this.rightFollowLeaf) {
				container = this.getScrollContainer(this.rightFollowLeaf.view);
			} else {
				container = this.getScrollContainer(this.mainLeaf.view);
			}
		}
		if (!container && activeView) {
			container = this.getScrollContainer(activeView);
		}
		if (!container) {
			new Notice(t('noticeNeedFile'));
			return;
		}

		try {
			const mainContainer = container;

			const maxScroll = mainContainer.scrollHeight - mainContainer.clientHeight;
			mainContainer.scrollTop = pageScrollTarget(
				mainContainer.scrollTop,
				mainContainer.clientHeight,
				direction,
				maxScroll
			);
		} catch (error) {
			console.error('翻页失败:', error);
		}
	}

	/**
	 * 检查并清理
	 */
	private checkAndCleanup(): void {
		if (!this.isActive) return;

		if (this.mainLeaf && !this.isLeafValid(this.mainLeaf)) {
			this.stopFollowMode({ silent: true });
			new Notice(t('noticeLeftClosed'));
			return;
		}

		if (this.rightFollowLeaf && !this.isLeafValid(this.rightFollowLeaf)) {
			this.stopFollowMode({ silent: true });
			new Notice(t('noticeRightClosed'));
			return;
		}

		if (this.leftFollowLeaf && !this.isLeafValid(this.leftFollowLeaf)) {
			this.leftFollowLeaf = null;
			this.followerRegistry.left = null;
			this.currentMode = 'dual';
			this.notifyState();
			new Notice(t('noticeTripleDowngraded'));
		}
	}

	/**
	 * 检查 leaf 是否有效
	 */
	private isLeafValid(leaf: WorkspaceLeaf): boolean {
		try {
			if (!leaf.view) return false;
			return leaf.view.containerEl.isConnected;
		} catch {
			return false;
		}
	}

	/**
	 * 获取 leaf 模式（公开 API getMode()，R-001）
	 */
	private getLeafMode(leaf: WorkspaceLeaf): 'preview' | 'source' {
		try {
			const view = leaf.view;
			if (view instanceof MarkdownView) {
				const mode = view.getMode();
				if (mode === 'source' || mode === 'preview') {
					return mode;
				}
			}
		} catch {
			// 状态不可读时按阅读模式处理
		}
		return 'preview';
	}

	/**
	 * 获取 leaf 文件
	 */
	private getLeafFile(leaf: WorkspaceLeaf): TFile | null {
		try {
			const view = leaf.view;
			if (view instanceof MarkdownView) return view.file;
		} catch {
			// 视图不可用时视为无文件
		}
		return null;
	}

	/**
	 * 标记跟随窗口：窗格属性、角色徽标、跟随徽标、标签页角色徽标与边界占位。
	 */
	private markFollowLeaf(leaf: WorkspaceLeaf, position: PaneRole): void {
		try {
			const view = leaf.view;
			if (view instanceof MarkdownView) {
				const contentEl = view.contentEl;
				if (contentEl) {
					contentEl.setAttribute('data-follow-mode', position);
				}
				this.applyPaneRoleLabel(view, position);
				this.clearEdgePlaceholders(view);
				if (position !== 'main') {
					this.ensureEdgePlaceholder(view, position);
				}
			}
			const leafEl = leaf.view.containerEl.closest<HTMLElement>('.workspace-leaf');
			if (leafEl) {
				leafEl.setAttribute('data-follow-mode', position);
				const splitEl = leafEl.closest<HTMLElement>('.workspace-split');
				if (splitEl) splitEl.setAttribute('data-multifolio-split', 'true');
			}
			this.applyTabRoleBadge(leaf, position);
			this.updateActivePaneHighlight();
		} catch {
			// 标记失败不影响同步功能
		}
	}

	/**
	 * 在窗格视图头写入角色徽标与跟随徽标（DOM 节点，不是 CSS 生成文本）：
	 * 走 t() 翻译，带 aria-label，读屏器可读，也能随语言切换刷新（B8）。
	 * 徽标插在 `.view-actions` 之前，长文件名只截断标题，不吞掉徽标。
	 */
	private applyPaneRoleLabel(view: MarkdownView, role: PaneRole): void {
		const headerEl = view.containerEl.querySelector<HTMLElement>('.view-header');
		if (!headerEl) return;
		headerEl.querySelectorAll('.multifolio-pane-meta').forEach((el) => el.remove());
		const metaEl = headerEl.createDiv('multifolio-pane-meta');
		if (role === 'main') {
			// 主窗格显示角色徽标；跟随窗格只显示「跟随主栏」标记，
			// 方向/角色由标签页徽标承担，窄三栏标题不再被两个徽标挤掉。
			const roleText = t(PANE_ROLE_KEYS[role]);
			const roleBadge = metaEl.createSpan({
				cls: 'multifolio-pane-role',
				attr: { 'aria-label': roleText, title: roleText, 'data-role': role },
			});
			const roleIconEl = roleBadge.createSpan('multifolio-pane-role-icon');
			setIcon(roleIconEl, PANE_ROLE_ICONS[role]);
			roleBadge.createSpan({ cls: 'multifolio-pane-role-text', text: roleText });
		} else {
			const followText = t('followBadge');
			const followBadge = metaEl.createSpan({
				cls: 'multifolio-follow-badge',
				attr: { 'aria-label': followText, title: followText, 'data-follow-side': role },
			});
			const followIconEl = followBadge.createSpan('multifolio-follow-badge-icon');
			// 左右跟随窗格用不同方向图标：窄窗格只留图标时也能区分左/右跟随
			setIcon(followIconEl, PANE_ROLE_ICONS[role]);
			followBadge.createSpan({ cls: 'multifolio-follow-badge-text', text: followText });
		}
		const actionsEl = headerEl.querySelector('.view-actions');
		if (actionsEl) {
			headerEl.insertBefore(metaEl, actionsEl);
		} else {
			headerEl.appendChild(metaEl);
		}
	}

	/** 在标签页标题旁插入角色徽标，区分同名标签页。 */
	private applyTabRoleBadge(leaf: WorkspaceLeaf, role: PaneRole): void {
		const tabHeaderEl = (leaf as unknown as { tabHeaderEl?: HTMLElement }).tabHeaderEl;
		if (!tabHeaderEl) return;
		tabHeaderEl.addClass('multifolio-tab-marked');
		tabHeaderEl.querySelectorAll('.multifolio-tab-role').forEach((el) => el.remove());
		const roleText = t(PANE_ROLE_KEYS[role]);
		const badge = tabHeaderEl.createSpan({
			cls: 'multifolio-tab-role',
			text: roleText,
			attr: { 'aria-label': roleText, title: roleText, 'data-role': role },
		});
		const titleEl = tabHeaderEl.querySelector<HTMLElement>('.workspace-tab-header-inner-title');
		if (titleEl?.parentElement) {
			titleEl.parentElement.insertBefore(badge, titleEl.nextSibling);
		}
	}

	/** 移除标签页角色徽标。 */
	private removeTabRoleBadge(leaf: WorkspaceLeaf): void {
		const tabHeaderEl = (leaf as unknown as { tabHeaderEl?: HTMLElement }).tabHeaderEl;
		if (!tabHeaderEl) return;
		tabHeaderEl.removeClass('multifolio-tab-marked');
		tabHeaderEl.removeClass('multifolio-tab-compact');
		tabHeaderEl.querySelectorAll('.multifolio-tab-role').forEach((el) => el.remove());
	}

	/** 把当前活动窗格标成 `.multifolio-pane-active`，其余保持 muted。 */
	private updateActivePaneHighlight(): void {
		if (!this.isActive) return;
		let activeLeaf: WorkspaceLeaf | null = null;
		try {
			activeLeaf = this.workspace.getActiveViewOfType(MarkdownView)?.leaf ?? null;
		} catch {
			activeLeaf = null;
		}
		const leaves: Array<WorkspaceLeaf | null> = [
			this.mainLeaf,
			this.leftFollowLeaf,
			this.rightFollowLeaf
		];
		for (const leaf of leaves) {
			if (!leaf || !this.isLeafValid(leaf)) continue;
			try {
				const leafEl = leaf.view.containerEl.closest<HTMLElement>('.workspace-leaf');
				if (leafEl) {
					leafEl.toggleClass('multifolio-pane-active', leaf === activeLeaf);
					// 窄窗格（如窄三栏 200px）头部空间不足：徽标只留图标，避免半截文字
					const compact = leafEl.getBoundingClientRect().width < COMPACT_HEADER_WIDTH;
					leafEl.toggleClass('multifolio-compact-header', compact);
				}
			} catch {
				// 高亮失败不影响同步
			}
		}
		this.updateSeamMarks();
		this.updateTabCompactModes();
	}

	/** 窄标签页隐藏标题只留角色徽标，避免「note-l… / n..」。 */
	private updateTabCompactModes(): void {
		const leaves = [this.mainLeaf, this.leftFollowLeaf, this.rightFollowLeaf];
		for (const leaf of leaves) {
			if (!leaf) continue;
			try {
				const tabHeaderEl = (leaf as unknown as { tabHeaderEl?: HTMLElement }).tabHeaderEl;
				if (!tabHeaderEl) continue;
				const width = tabHeaderEl.getBoundingClientRect().width;
				tabHeaderEl.toggleClass('multifolio-tab-compact', width > 0 && width < COMPACT_TAB_WIDTH);
			} catch {
				// 标签页压缩失败不影响同步
			}
		}
	}

	/**
	 * 给窗格间的分隔把手加 `.multifolio-seam`，CSS 用强调色画出跟随关系接缝。
	 * 按几何位置匹配（把手右缘贴着某个参与窗格的右缘），不依赖宿主的 DOM 嵌套层级；
	 * 最右侧窗格的外缘把手不标色。
	 */
	private updateSeamMarks(): void {
		const leaves = [this.mainLeaf, this.leftFollowLeaf, this.rightFollowLeaf].filter(
			(leaf): leaf is WorkspaceLeaf => !!leaf && this.isLeafValid(leaf)
		);
		if (leaves.length === 0) return;
		try {
			const doc = leaves[0].view.containerEl.ownerDocument ?? activeDocument;
			doc.querySelectorAll<HTMLElement>('.workspace-leaf-resize-handle.multifolio-seam')
				.forEach((handle) => handle.removeClass('multifolio-seam'));
			const leafRects = leaves
				.map((leaf) => leaf.view.containerEl.closest<HTMLElement>('.workspace-leaf')?.getBoundingClientRect())
				.filter((rect): rect is DOMRect => !!rect && rect.width > 0);
			if (leafRects.length === 0) return;
			const maxRight = Math.max(...leafRects.map((rect) => rect.right));
			doc.querySelectorAll<HTMLElement>('.workspace-leaf-resize-handle').forEach((handle) => {
				const rect = handle.getBoundingClientRect();
				if (rect.width === 0 || rect.height === 0) return;
				// 最右侧窗格的外缘不是接缝，不标色
				if (rect.right >= maxRight - 1) return;
				const matches = leafRects.some((leafRect) =>
					Math.abs(rect.right - leafRect.right) <= 4 ||
					Math.abs(rect.left - leafRect.right) <= 4
				);
				if (matches) handle.addClass('multifolio-seam');
			});
		} catch {
			// 接缝标记失败不影响同步
		}
	}

	/** 清除所有接缝把手标记。 */
	private clearSeamMarks(): void {
		try {
			const doc = this.mainLeaf?.view.containerEl.ownerDocument
				?? this.rightFollowLeaf?.view.containerEl.ownerDocument
				?? this.leftFollowLeaf?.view.containerEl.ownerDocument
				?? activeDocument;
			doc.querySelectorAll<HTMLElement>('.workspace-leaf-resize-handle.multifolio-seam')
				.forEach((handle) => handle.removeClass('multifolio-seam'));
		} catch {
			// 清理失败不影响停止流程
		}
	}

	/**
	 * 在跟随窗格正文区创建边界占位节点（左栏 = 开头，右栏 = 结尾）。
	 * 占位节点在滚动容器之外、`pointer-events: none`，不改变滚动几何。
	 */
	private ensureEdgePlaceholder(view: MarkdownView, role: 'left' | 'right'): void {
		const edge: EdgeSide = role === 'left' ? 'start' : 'end';
		const contentEl = view.contentEl;
		if (!contentEl) return;
		contentEl.addClass('multifolio-edge-host');
		const placeholder = contentEl.createDiv({
			cls: 'multifolio-edge-placeholder',
			attr: { 'data-edge': edge },
		});
		const iconEl = placeholder.createSpan('multifolio-edge-icon');
		setIcon(iconEl, edge === 'start' ? 'arrow-up-to-line' : 'arrow-down-to-line');
		placeholder.createSpan({
			cls: 'multifolio-edge-text',
			text: t(edge === 'start' ? 'edgeAtStart' : 'edgeAtEnd'),
		});
	}

	/** 清理窗格上的边界占位节点与状态类。 */
	private clearEdgePlaceholders(view: MarkdownView): void {
		const contentEl = view.contentEl;
		if (!contentEl) return;
		contentEl.removeClass('multifolio-edge-host');
		contentEl.removeClass('multifolio-edge-at-start');
		contentEl.removeClass('multifolio-edge-at-end');
		contentEl.querySelectorAll('.multifolio-edge-placeholder').forEach((el) => el.remove());
	}

	/** 显示或隐藏边界占位：隐藏重复正文，只留居中的一句提示 + 图标。 */
	private setEdgePlaceholder(leaf: WorkspaceLeaf | null, edge: EdgeSide, show: boolean): void {
		if (!leaf || !this.isLeafValid(leaf)) return;
		const view = leaf.view;
		if (!(view instanceof MarkdownView)) return;
		const contentEl = view.contentEl;
		if (!contentEl) return;
		const stateClass = edge === 'start' ? 'multifolio-edge-at-start' : 'multifolio-edge-at-end';
		contentEl.toggleClass(stateClass, show);
		const placeholder = contentEl.querySelector<HTMLElement>(
			`.multifolio-edge-placeholder[data-edge="${edge}"]`
		);
		placeholder?.toggleClass('is-visible', show);
	}

	/**
	 * 查找已存在的跟随窗口
	 */
	private findFollowLeaf(file: TFile, position: 'left' | 'right'): WorkspaceLeaf | null {
		try {
			const leaves = this.workspace.getLeavesOfType('markdown');
			for (const leaf of leaves) {
				const view = leaf.view;
				if (!(view instanceof MarkdownView)) continue;
				
				const contentEl = view.contentEl;
				const isMarked = contentEl?.getAttribute('data-follow-mode') === position;
				
				if (isMarked && view.file && view.file.path === file.path) {
					return leaf;
				}
			}
		} catch {
			// 查找失败时返回 null，按新建处理
		}
		return null;
	}

	/**
	 * 停止跟随模式（silent：内部转换时抑制「已停止」通知，O-003）
	 */
	stopFollowMode(options?: { silent?: boolean }): void {
		if (!this.isActive) return;
		this.cleanup();
		if (!options?.silent) {
			new Notice(t('noticeStopped'));
		}
	}

	/**
	 * 切换双栏/三栏
	 */
	async switchMode(mode: ViewMode): Promise<void> {
		if (this.isStarting) return;
		if (this.isActive) {
			const currentFile = this.getLeafFile(this.mainLeaf!);
			if (currentFile) {
				this.saveMainScrollState();
				const mainLeaf = this.mainLeaf!;
				this.stopFollowMode({ silent: true });
				await this.startFollowMode(mode, { mainLeaf });
			}
		} else {
			await this.startFollowMode(mode);
		}
	}

	/**
	 * 插件卸载：静默清理。保留窗格标记，便于插件重载后重新识别自有窗格（O-002）
	 */
	destroy(): void {
		this.cleanup({ keepMarks: true });
	}

	/**
	 * 清理资源
	 */
	private cleanup(options?: { keepMarks?: boolean }): void {
		// 记录窗格身份，供下次启动复用/回收（O-002）
		this.followerRegistry = {
			main: this.mainLeaf,
			left: this.leftFollowLeaf,
			right: this.rightFollowLeaf
		};

		this.scrollCleanups.forEach(cleanup => cleanup());
		this.scrollCleanups = [];

		this.eventRemovers.forEach(remove => remove());
		this.eventRemovers = [];

		if (this.reconcileDebounceTimer) {
			window.clearTimeout(this.reconcileDebounceTimer);
			this.reconcileDebounceTimer = null;
		}

		if (this.fallbackInterval) {
			window.clearInterval(this.fallbackInterval);
			this.fallbackInterval = null;
		}

		if (this.resizeObserver) {
			this.resizeObserver.disconnect();
			this.resizeObserver = null;
		}

		if (this.resizeDebounceTimer) {
			window.clearTimeout(this.resizeDebounceTimer);
			this.resizeDebounceTimer = null;
		}

		// 边界占位、活动高亮与接缝色带始终收起（即使保留窗格标记供重载识别）
		this.clearSeamMarks();
		this.setEdgePlaceholder(this.leftFollowLeaf, 'start', false);
		this.setEdgePlaceholder(this.rightFollowLeaf, 'end', false);
		for (const leaf of [this.mainLeaf, this.rightFollowLeaf, this.leftFollowLeaf]) {
			if (!leaf) continue;
			try {
				const leafEl = leaf.view.containerEl.closest<HTMLElement>('.workspace-leaf');
				leafEl?.removeClass('multifolio-pane-active');
				leafEl?.removeClass('multifolio-compact-header');
			} catch {
				// 清理失败不影响停止流程
			}
		}

		if (!options?.keepMarks) {
			if (this.rightFollowLeaf) {
				this.unmarkFollowLeaf(this.rightFollowLeaf);
			}
			if (this.leftFollowLeaf) {
				this.unmarkFollowLeaf(this.leftFollowLeaf);
			}
			if (this.mainLeaf) {
				this.unmarkFollowLeaf(this.mainLeaf);
			}
		}

		this.mainLeaf = null;
		this.rightFollowLeaf = null;
		this.leftFollowLeaf = null;
		this.isActive = false;
		this.isResizing = false;
		this.isReconciling = false;
		this.notifyState();
	}

	/**
	 * 取消标记
	 */
	private unmarkFollowLeaf(leaf: WorkspaceLeaf): void {
		try {
			const view = leaf.view;
			if (view instanceof MarkdownView) {
				const contentEl = view.contentEl;
				if (contentEl) {
					contentEl.removeAttribute('data-follow-mode');
					this.clearEdgePlaceholders(view);
				}
				view.containerEl
					.querySelectorAll('.multifolio-pane-meta, .multifolio-pane-role, .multifolio-follow-badge')
					.forEach((el) => el.remove());
			}
			const leafEl = leaf.view.containerEl.closest<HTMLElement>('.workspace-leaf');
			if (leafEl) {
				leafEl.removeAttribute('data-follow-mode');
				leafEl.removeClass('multifolio-pane-active');
				leafEl.removeClass('multifolio-compact-header');
			}
			this.removeTabRoleBadge(leaf);
		} catch {
			// 清理失败不影响后续使用
		}
	}
}
