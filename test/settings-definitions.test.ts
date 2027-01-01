import { describe, expect, it } from "vitest";
import { DualPaneSettingTab, OVERLAP_LINES_LIMITS } from "../src/settings";
import { createContainerEl, type Plugin } from "./mocks/obsidian";
import { DEFAULT_SETTINGS, getAvailableLanguages, setLanguage } from "../src/types";

/**
 * 声明式设置定义的守卫。
 *
 * 本插件 minAppVersion = 1.13.0，设置页只有一条渲染路径：
 * `getSettingDefinitions()` + `getControlValue()` / `setControlValue()`。
 * 这里锁定：
 *   1. 定义存在，且把两个可绑定设置项声明为 control（可被搜索索引）；
 *   2. 自定义区块用 `render` 而不是 control（它们是说明，不是设置项）；
 *   3. 控件约束来自共享常量，语言下拉覆盖全部语言；
 *   4. 改设置会落盘，语言切换会调用 update() 重绘。
 */

/**
 * 最小可用的插件桩：设置页只用到 plugin.settings 与 plugin.saveSettings()。
 *
 * `saveSettings` 必须**计数**。它以前是个空实现，于是「改了设置但没落盘」
 * 这类缺陷对任何断言都隐形 —— 写进 `plugin.settings` 就算通过，
 * 而真正决定用户重启后还在不在的是 `saveSettings()` 有没有被调用。
 */
type CountingPlugin = Plugin & {
	settings: typeof DEFAULT_SETTINGS;
	saveSettings: () => Promise<void>;
	saveCount: number;
};

function makePlugin(): CountingPlugin {
	const plugin = {
		settings: { ...DEFAULT_SETTINGS },
		saveCount: 0,
		saveSettings: async () => {
			plugin.saveCount++;
		},
	};
	return plugin as unknown as CountingPlugin;
}

function makeTab(plugin: CountingPlugin = makePlugin()): DualPaneSettingTab {
	// The mock's `App`/`Plugin` are structural stand-ins, not the real
	// classes, so cast through `unknown` at the boundary.
	const tab = new DualPaneSettingTab(
		{} as unknown as ConstructorParameters<typeof DualPaneSettingTab>[0],
		plugin as unknown as ConstructorParameters<typeof DualPaneSettingTab>[1],
	);
	tab.containerEl = createContainerEl();
	return tab;
}

/** 定义项是联合类型，这里只取判定所需的公共字段。 */
type AnyItem = {
	name?: string;
	desc?: string;
	control?: {
		key?: string;
		type?: string;
		min?: number;
		max?: number;
		step?: number;
		options?: Record<string, string>;
	};
	render?: unknown;
	searchable?: boolean;
	items?: AnyItem[];
};

function allItems(): AnyItem[] {
	const defs = makeTab().getSettingDefinitions() as unknown as AnyItem[];
	return defs.flatMap((d) => d.items ?? []);
}

describe("声明式设置定义", () => {
	it("返回非空数组", () => {
		const defs = makeTab().getSettingDefinitions() as unknown as AnyItem[];
		expect(Array.isArray(defs)).toBe(true);
		expect(defs.length).toBeGreaterThan(0);
	});

	it("两个可绑定设置项声明为 control，才能进设置搜索索引", () => {
		const controls = allItems().filter((i) => i.control);
		const keys = controls.map((c) => c.control?.key).sort();

		expect(keys).toEqual(["language", "overlapLines"]);
	});

	it("overlapLines 声明为 slider，语言声明为 dropdown", () => {
		const items = allItems();
		const overlap = items.find((i) => i.control?.key === "overlapLines");
		const language = items.find((i) => i.control?.key === "language");

		expect(overlap?.control?.type).toBe("slider");
		expect(language?.control?.type).toBe("dropdown");
	});

	it("滑块约束等于共享常量（不是在各处各写一遍）", () => {
		const overlap = allItems().find((i) => i.control?.key === "overlapLines");
		expect({
			min: overlap?.control?.min,
			max: overlap?.control?.max,
			step: overlap?.control?.step,
		}).toEqual({
			min: OVERLAP_LINES_LIMITS.min,
			max: OVERLAP_LINES_LIMITS.max,
			step: OVERLAP_LINES_LIMITS.step,
		});
	});

	it("语言下拉包含 auto 与全部可用语言", () => {
		const language = allItems().find((i) => i.control?.key === "language");
		const options = Object.keys(language?.control?.options ?? {});

		expect(options).toContain("auto");
		for (const lang of getAvailableLanguages()) {
			expect(options).toContain(lang);
		}
	});

	it("自定义区块用 render 而非 control（它们是说明，不是设置项）", () => {
		const rendered = allItems().filter((i) => typeof i.render === "function");

		// 状态块 / 命令列表 / 功能说明 / 支持链接 四个自定义区块
		expect(rendered.length).toBe(4);
		for (const r of rendered) {
			expect(r.control).toBeUndefined();
			// 说明性内容不该出现在设置搜索结果里
			expect(r.searchable).toBe(false);
		}
	});

	it("每个定义项都有可读的名字（搜索索引依赖它）", () => {
		const defs = makeTab().getSettingDefinitions() as unknown as AnyItem[];
		for (const d of defs) {
			for (const item of d.items ?? []) {
				expect(item.name, "定义项缺少 name").toBeTruthy();
			}
		}
	});
});

describe("控件读写绑定", () => {
	it("getControlValue 从 plugin.settings 读", () => {
		const tab = makeTab();
		expect(tab.getControlValue("overlapLines")).toBe(DEFAULT_SETTINGS.overlapLines);
		expect(tab.getControlValue("language")).toBe(DEFAULT_SETTINGS.language);
	});

	it("setControlValue 写入 plugin.settings", async () => {
		const tab = makeTab();
		await tab.setControlValue("overlapLines", 7);
		expect(tab.getControlValue("overlapLines")).toBe(7);
	});

	// 这两条断言的对象是**用户重启后还能不能保住设置**，
	// 不是「某个中间结构的记录」。
	it("setControlValue 落盘（改完设置重启后还在）", async () => {
		const plugin = makePlugin();
		const tab = makeTab(plugin);

		await tab.setControlValue("overlapLines", 7);

		expect(plugin.settings.overlapLines).toBe(7);
		expect(plugin.saveCount, "改设置后没有调用 saveSettings —— 用户的设置不会落盘").toBe(1);
	});

	it("setControlValue 落盘（语言切换同样要落盘）", async () => {
		const plugin = makePlugin();
		const tab = makeTab(plugin);

		await tab.setControlValue("language", "ja");
		setLanguage("en");

		expect(plugin.settings.language).toBe("ja");
		expect(plugin.saveCount, "语言切换后没有调用 saveSettings").toBe(1);
	});
});

describe("语言切换后的刷新", () => {
	it("调用 update() 重绘声明式设置页", async () => {
		const tab = makeTab();

		let updateCalls = 0;
		tab.update = () => {
			updateCalls++;
		};

		await tab.setControlValue("language", "ja");
		setLanguage("en");

		expect(updateCalls).toBe(1);
	});
});

describe("只读状态与上手入口", () => {
	type Group = { heading?: string; items?: Array<{ name?: string; desc?: string }> };

	function firstGroupWithFollow(followMode: unknown): Group {
		const plugin = makePlugin() as unknown as Record<string, unknown>;
		plugin.followMode = followMode;
		const defs = makeTab(plugin as unknown as CountingPlugin)
			.getSettingDefinitions() as unknown as Group[];
		return defs[0] ?? {};
	}

	it("第一个分区不加标题，含当前状态与怎么开始", () => {
		setLanguage("en");
		const group = firstGroupWithFollow(undefined);
		expect(group.heading ?? "").toBe("");
		const names = (group.items ?? []).map((i) => i.name);
		expect(names).toEqual(["Current status", "How to start"]);
	});

	it("未激活时状态显示 Not active", () => {
		setLanguage("en");
		const group = firstGroupWithFollow({
			isFollowing: () => false,
			getCurrentMode: () => "dual",
			getBoundFileName: () => null,
		});
		expect(group.items?.[0]?.desc).toBe("Not active");
	});

	it("三栏激活时状态显示模式与绑定文件名", () => {
		setLanguage("en");
		const group = firstGroupWithFollow({
			isFollowing: () => true,
			getCurrentMode: () => "triple",
			getBoundFileName: () => "note-long",
		});
		expect(group.items?.[0]?.desc).toBe("Triple pane · note-long");
		setLanguage("en");
	});
});
