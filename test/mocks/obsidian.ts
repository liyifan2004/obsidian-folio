/**
 * Obsidian API 的最小桩模块。
 *
 * 只在测试里使用（通过 vitest.config.mts 的 alias 把 "obsidian" 指到这里）。
 * 只实现被测代码真正用到的那部分 API，行为尽量贴近真实 Obsidian。
 * 类形状与真实声明保持结构兼容，这样测试代码也能通过 tsc。
 */

import type { Vault } from "obsidian";

export class TAbstractFile {
	vault: Vault = undefined as unknown as Vault;
	path = "";
	name = "";
	parent: TFolder | null = null;
}

export class TFile extends TAbstractFile {
	basename = "";
	extension = "";
	stat = { ctime: 0, mtime: 0, size: 0 };
}

export class TFolder extends TAbstractFile {
	children: TAbstractFile[] = [];

	isRoot(): boolean {
		return this.path === "";
	}
}

/** 与 Obsidian 一致：统一分隔符、去掉首尾斜杠 */
export function normalizePath(input: string): string {
	return String(input ?? "")
		.replace(/\\/g, "/")
		.replace(/\/{2,}/g, "/")
		.replace(/^\/+|\/+$/g, "");
}

// ---------------------------------------------------------------- i18n 桩

/**
 * Obsidian 界面语言。src/types.ts 通过 getLanguage() 检测界面语言，
 * 测试里默认 "zh-cn"，需要其他语言用 __setLanguage() 临时切换。
 */
let mockLanguage = "zh-cn";

export function __setLanguage(language: string): void {
	mockLanguage = language;
}

export function __getLanguage(): string {
	return mockLanguage;
}

export function getLanguage(): string {
	return mockLanguage;
}

/**
 * Runtime feature probe (Obsidian 1.13+). The stub reports the version the
 * test asks for; `__setApiVersion()` flips it so tests can exercise both
 * the declarative and the imperative rendering path.
 */
let mockApiVersion = "1.13.0";

export function __setApiVersion(version: string): void {
	mockApiVersion = version;
}

export function requireApiVersion(version: string): boolean {
	const parse = (v: string): number[] =>
		v.split(".").map((n) => parseInt(n, 10) || 0);
	const [a, b, c] = parse(mockApiVersion);
	const [x, y, z] = parse(version);
	if (a !== x) return a > x;
	if (b !== y) return b > y;
	return c >= z;
}

// ---------------------------------------------------------------- 类型桩

export class App {
	vault!: unknown;
	fileManager!: unknown;
	workspace!: unknown;
	metadataCache!: unknown;
}

export class Plugin {
	app!: App;
	manifest!: unknown;

	constructor(app?: App) {
		if (app) this.app = app;
	}

	addRibbonIcon(): HTMLElement {
		return undefined as unknown as HTMLElement;
	}

	addStatusBarItem(): HTMLElement {
		return undefined as unknown as HTMLElement;
	}

	addCommand(): void {
		/* noop */
	}

	addSettingTab(): void {
		/* noop */
	}

	registerEvent(): void {
		/* noop */
	}

	async loadData(): Promise<unknown> {
		return null;
	}

	async saveData(): Promise<void> {
		/* noop */
	}
}

export class PluginSettingTab {
	containerEl: HTMLElement = undefined as unknown as HTMLElement;

	constructor(public app: App, public plugin: Plugin) {}

	display(): void {
		/* noop */
	}

	/**
	 * Declarative settings API (Obsidian 1.13+). The real implementation
	 * re-renders from the definitions; the stub records the call so tests can
	 * assert that the refresh path picks the right one.
	 */
	update(): void {
		/* noop */
	}
}

/**
 * Minimal DOM stand-in for the settings pane.
 *
 * The imperative renderer calls `containerEl.empty()` and then Obsidian's
 * `createDiv` / `createEl` / `createSpan` helpers. The stub only needs to
 * satisfy those calls so the render path can be exercised without a browser.
 */
export function createContainerEl(): HTMLElement {
	const make = (tag: string): HTMLElement => {
		const el = {
			tagName: tag,
			children: [] as HTMLElement[],
			classes: new Set<string>(),
			textContent: "",
			style: {},
			/**
			 * 这个元素**直接**创建出来的可见内容（tag / 文本 / 类名）。
			 *
			 * 为什么要单独记一份，而不是只靠 `textContent`：
			 * `textContent` 是元素自己的文字，孩子上的文字不在里面；
			 * 而设置页的正文画在**嵌套**容器里（`controlEl` → `p` → 文字），
			 * 要断言「用户能看到的文字」就得跨容器边界收集。
			 *
			 * 反证（2026-11-15 实测）：把 `renderCommands()` 的 for 循环整个删掉
			 * —— 命令列表的内容全没 —— 原来 64 个测试**全部通过**。
			 * 因为命令名是通过 `createDiv({text})` 画进嵌套容器的，
			 * 没有任何断言看得到它。
			 */
			__visible: [] as Array<{ tag: string; text: string; cls: string }>,
			appendChild(child: HTMLElement) {
				el.children.push(child);
				return child;
			},
			addClass(...cls: string[]) {
				for (const c of cls) el.classes.add(c);
			},
			removeClass(...cls: string[]) {
				for (const c of cls) el.classes.delete(c);
			},
			toggleClass(cls: string, on: boolean) {
				if (on) el.classes.add(cls);
				else el.classes.delete(cls);
			},
			hasClass(cls: string) {
				return el.classes.has(cls);
			},
			setText(text: string) {
				el.textContent = text;
			},
			empty() {
				el.children.length = 0;
				// 清空也意味着「这些文字不再被用户看到」——
				// 真实 DOM 里 empty() 会移除子节点，它们的文字随之消失。
				el.__visible.length = 0;
			},
			setCssProps(_props: Record<string, string>) {
				/* noop */
			},
			setAttribute(_name: string, _value: string) {
				/* noop */
			},
			removeAttribute(_name: string) {
				/* noop */
			},
			addEventListener(_type: string, _listener: unknown, _options?: unknown) {
				/* noop */
			},
			removeEventListener(_type: string, _listener: unknown, _options?: unknown) {
				/* noop */
			},
			createDiv(options?: { cls?: string; text?: string }): HTMLElement {
				const child = make("div");
				if (options?.cls) child.addClass(options.cls);
				if (options?.text) child.setText(options.text);
				el.appendChild(child);
				el.__visible.push({
					tag: "div",
					text: options?.text ?? "",
					cls: options?.cls ?? "",
				});
				return child;
			},
			createSpan(options?: { cls?: string; text?: string }): HTMLElement {
				const child = make("span");
				if (options?.cls) child.addClass(options.cls);
				if (options?.text) child.setText(options.text);
				el.appendChild(child);
				el.__visible.push({
					tag: "span",
					text: options?.text ?? "",
					cls: options?.cls ?? "",
				});
				return child;
			},
			createEl(tag: string, options?: { cls?: string; text?: string }): HTMLElement {
				const child = make(tag);
				if (options?.cls) child.addClass(options.cls);
				if (options?.text) child.setText(options.text);
				el.appendChild(child);
				el.__visible.push({
					tag,
					text: options?.text ?? "",
					cls: options?.cls ?? "",
				});
				return child;
			},
		};
		return el as unknown as HTMLElement;
	};
	return make("div");
}

/**
 * 跨容器边界收集「用户能看到的文字」。
 *
 * 从 `el` 出发递归走 `children`，把每个元素**直接**创建的可见内容
 * 收成 `"<tag>|<text>"` 的列表。
 *
 * 类名不收 —— 类名是样式，不是用户能读到的信息。
 * 空文本不收 —— 用户看不到空元素。
 *
 * 这个函数是从 obsidian-jev-inbox-router 搬过来的（同 fleet 的机械复用，
 * 不是重新设计）。JEV 那边先加的，理由也一样：
 * 断言的对象必须是**用户能感知的东西**，而不是「某个中间结构的记录」。
 */
export function collectVisibleContent(el: HTMLElement): string[] {
	const out: string[] = [];
	const walk = (node: HTMLElement) => {
		const visible = (node as unknown as {
			__visible?: Array<{ tag: string; text: string; cls: string }>;
		}).__visible;
		for (const v of visible ?? []) {
			if (v.text) out.push(`${v.tag}|${v.text}`);
		}
		const children = (node as unknown as { children?: unknown[] }).children ?? [];
		for (const child of children) walk(child as HTMLElement);
	};
	walk(el);
	return out;
}

/**
 * 与 {@link collectVisibleContent} 相同，但额外带上类名。
 *
 * 「这条文字是命令名还是功能标题」只有类名能区分 ——
 * 两者都是 `span`，光看 tag 分不出来。
 * 格式：`"<tag>|<cls>|<text>"`。
 */
export function collectVisibleContentWithClass(el: HTMLElement): string[] {
	const out: string[] = [];
	const walk = (node: HTMLElement) => {
		const visible = (node as unknown as {
			__visible?: Array<{ tag: string; text: string; cls: string }>;
		}).__visible;
		for (const v of visible ?? []) {
			if (v.text) out.push(`${v.tag}|${v.cls}|${v.text}`);
		}
		const children = (node as unknown as { children?: unknown[] }).children ?? [];
		for (const child of children) walk(child as HTMLElement);
	};
	walk(el);
	return out;
}

/**
 * 记录所有被创建出来的 Setting 行。
 *
 * 「分组标题」在两条路径里的载体不同：
 *   - 命令式：`setHeading()` 产生的一行；
 *   - 声明式：`group.heading` 字段。
 *
 * 所以要断言「两条路径的标题一致」，桩必须把标题行记下来。
 */
export const __createdSettings: Array<{
	name?: string;
	heading: boolean;
	desc?: string;
}> = [];

/**
 * 控件的**约束与回调**记录。
 *
 * 之前 `addSlider()` / `addDropdown()` 都是空实现，于是两件事对所有断言隐形：
 *
 *   1. 用户改了设置有没有落盘（`saveSettings()` 有没有被调用）；
 *   2. 声明式路径与命令式路径的**约束是否一致**
 *      （滑块 min/max/step、下拉选项集合）。
 *
 * 第 2 条尤其重要：两条路径各自硬编码同一组约束，
 * 改了一处另一处不会跟着变，用户就能写出非法值。
 * 反证（2026-11-15 实测）：把声明式滑块的 max 从 10 改成 99，
 * 原来 64 个测试**全部通过**。
 */
export const __createdControls: Array<{
	kind: 'slider' | 'dropdown';
	name?: string;
	/** 滑块的 min / max / step。 */
	min?: number;
	max?: number;
	step?: number;
	/** 下拉的选项集合（value 的数组）。 */
	options?: string[];
	/** 触发一次用户改动。 */
	change: (value: unknown) => Promise<void> | void;
}> = [];

export class Setting {
	/** The control column — where custom render blocks put their content. */
	controlEl: HTMLElement = createContainerEl();
	/**
	 * The info column — 名字与描述的容器。
	 *
	 * 真实 Obsidian 的结构是 `settingEl > (infoEl, controlEl)`，
	 * 且 `infoEl > (nameEl, descEl)`。名字画在信息列，内容画在控制列。
	 */
	infoEl: HTMLElement = createContainerEl();
	name?: string;
	desc?: string;
	heading = false;

	constructor(el: unknown) {
		__createdSettings.push(this);
		// 真实 Obsidian 里，这一行会挂在传入的父容器上。
		// 桩以前忽略了这个参数，于是 `controlEl` 与父容器没有任何关系 ——
		// 从父容器收集可见内容就什么都收不到。
		const parent = el as { children?: unknown[]; appendChild?: (c: unknown) => unknown } | undefined;
		if (parent && typeof parent.appendChild === "function") {
			parent.appendChild(this.infoEl);
			parent.appendChild(this.controlEl);
		}
	}

	setName(name?: string): this {
		this.name = name;
		// 名字在真实 Obsidian 里是信息列里的 `div.setting-item-name` ——
		// 用户看得见的文字。记进可见内容，「标题文案变了」才查得出来。
		if (name) {
			this.infoEl.createDiv({ cls: "setting-item-name", text: name });
		}
		return this;
	}

	setDesc(desc?: string): this {
		this.desc = desc;
		if (desc) {
			this.infoEl.createDiv({ cls: "setting-item-description", text: desc });
		}
		return this;
	}

	setHeading(): this {
		this.heading = true;
		return this;
	}

	setTooltip(): this {
		return this;
	}

	/** Used by the custom sections to span the full row width. */
	setClass(_cls: string): this {
		return this;
	}

	addButton(): this {
		return this;
	}

	addToggle(): this {
		return this;
	}

	addText(): this {
		return this;
	}

	addTextArea(): this {
		return this;
	}

	addDropdown(cb?: (d: unknown) => void): this {
		const record: (typeof __createdControls)[number] = {
			kind: 'dropdown',
			name: this.name,
			options: [],
			change: () => {},
		};
		__createdControls.push(record);

		const dropdown = {
			addOption(value: string) {
				record.options!.push(value);
				return this;
			},
			setValue() {
				return this;
			},
			onChange(handler: (value: string) => Promise<void> | void) {
				record.change = (value: unknown) => handler(value as string);
				return this;
			},
		};
		cb?.(dropdown);
		return this;
	}

	addSlider(cb?: (s: unknown) => void): this {
		const record: (typeof __createdControls)[number] = {
			kind: 'slider',
			name: this.name,
			change: () => {},
		};
		__createdControls.push(record);

		const slider = {
			setLimits(min: number, max: number, step: number) {
				record.min = min;
				record.max = max;
				record.step = step;
				return this;
			},
			setValue() {
				return this;
			},
			onChange(handler: (value: number) => Promise<void> | void) {
				record.change = (value: unknown) => handler(value as number);
				return this;
			},
		};
		cb?.(slider);
		return this;
	}

	addExtraButton(): this {
		return this;
	}
}

/** 记录所有被创建出来的 Notice（测试断言提示文案用）。 */
export const __notices: Notice[] = [];

export class Notice {
	constructor(
		public message: string | DocumentFragment,
		public timeout?: number
	) {
		__notices.push(this);
	}

	setMessage(message: string | DocumentFragment): this {
		this.message = message;
		return this;
	}

	hide(): void {
		/* noop */
	}
}

export class MenuItem {
	setTitle(_title: string): this {
		return this;
	}

	setIcon(_icon: string): this {
		return this;
	}

	setSection(_section: string): this {
		return this;
	}

	setDisabled(_disabled: boolean): this {
		return this;
	}

	onClick(_callback: (evt: MouseEvent | KeyboardEvent) => unknown): this {
		return this;
	}
}

export class Menu {
	addItem(_callback?: (item: MenuItem) => void): this {
		return this;
	}

	addSeparator(): this {
		return this;
	}

	showAtMouseEvent(_evt: MouseEvent): this {
		return this;
	}

	showAtPosition(_position: { x: number; y: number }): this {
		return this;
	}

	hide(): void {
		/* noop */
	}
}

/** 与真实 Obsidian 一致：给元素挂一个 Lucide 图标。桩里什么都不做。 */
export function setIcon(_el: HTMLElement, _iconId: string): void {
	/* noop */
}

export class MarkdownView {
	file: TFile | null = null;
}

export const Platform = { isDesktopApp: true, isMobileApp: false };
