/**
 * 声明式设置页的可见内容守卫。
 *
 * ## 这个文件在防什么
 *
 * 命令列表、功能说明、支持链接是 `render` 自定义块，内容画在嵌套容器里。
 * 把 `renderCommands()` 的 for 循环整个删掉 —— 命令列表全没 ——
 * 配置与约束断言仍然全部通过。
 *
 * mock 记录每个元素直接创建的可见内容，`collectVisibleContent()` /
 * `collectVisibleContentWithClass()` 跨容器边界收集「用户能看到的文字」。
 */
import { describe, expect, it, beforeEach } from "vitest";
import { DualPaneSettingTab } from "../src/settings";
import {
	Setting,
	collectVisibleContent,
	collectVisibleContentWithClass,
	createContainerEl,
	type Plugin,
} from "./mocks/obsidian";
import { DEFAULT_SETTINGS, setLanguage } from "../src/types";

function makeTab(): DualPaneSettingTab {
	const plugin = {
		settings: { ...DEFAULT_SETTINGS },
		saveSettings: async () => {
			/* noop */
		},
	} as unknown as Plugin;
	const tab = new DualPaneSettingTab(
		{} as unknown as ConstructorParameters<typeof DualPaneSettingTab>[0],
		plugin as unknown as ConstructorParameters<typeof DualPaneSettingTab>[1],
	);
	tab.containerEl = createContainerEl();
	return tab;
}

/**
 * 跑每一项的 render，收集产出的可见内容。
 *
 * 分组标题（`group.heading`）由 Obsidian 自己渲染成 `<h3>`，不在 Setting 行里；
 * 标题一致性由 `test/settings-headings.test.ts` 负责。
 */
function visibleContent(withClass = false): string[] {
	const tab = makeTab();
	const items = (tab.getSettingDefinitions() as unknown as {
		items?: {
			name?: string;
			desc?: string;
			control?: { key?: string };
			render?: (setting: unknown) => void;
		}[];
	}[]).flatMap((d) => d.items ?? []);

	const collect = withClass ? collectVisibleContentWithClass : collectVisibleContent;
	const out: string[] = [];
	for (const item of items) {
		// 用 mock 的 Setting 桩当宿主 —— 它自带 controlEl / setName / setDesc，
		// 正是 render 回调需要的形状。
		const host = new Setting(createContainerEl());
		// 真实 Obsidian 会用定义里的 name / desc 填好这一行，
		// 然后才调 render（或挂 control 控件）。
		if (item.name) host.setName(item.name);
		if (item.desc) host.setDesc(item.desc);
		if (item.render) {
			item.render(host);
		}
		// 信息列（行名 + 行描述）与控制列（正文）都要收 ——
		// 用户看到的是整行，不是其中一半。
		out.push(...collect(host.infoEl));
		out.push(...collect(host.controlEl));
	}
	return out;
}

describe("设置页可见内容", () => {
	beforeEach(() => {
		setLanguage("en");
	});

	it("画出了 7 个命令名（不是空列表）", () => {
		const commandNames = visibleContent(true)
			.filter((c) => c.includes("multifolio-command-name"));
		expect(commandNames.length, "命令列表的内容没有被画出来").toBe(7);
		expect(commandNames).toContain("span|multifolio-command-name|Toggle dual pane mode");
	});

	it("画出了 3 张功能说明卡片（标题 + 描述）", () => {
		const content = visibleContent(true);
		expect(content.filter((c) => c.includes("multifolio-feature-name")).length).toBe(3);
		expect(content.filter((c) => c.includes("multifolio-feature-desc")).length).toBe(3);
	});

	it("画出了快捷键说明段落", () => {
		const content = visibleContent(true);
		expect(content.some((c) => c.includes("multifolio-section-desc"))).toBe(true);
	});

	it("画出了两个支持链接", () => {
		const content = visibleContent(true).filter((c) => c.startsWith("a|"));
		expect(content).toContain("a|multifolio-link|Documentation");
		expect(content).toContain("a|multifolio-link|Feedback");
	});

	it("所有可见文案都是当前语言的翻译（没有空字符串占位）", () => {
		const content = visibleContent();
		expect(content.length).toBeGreaterThan(0);
		for (const entry of content) {
			expect(entry.split("|").slice(1).join("|").trim().length).toBeGreaterThan(0);
		}
	});
});
