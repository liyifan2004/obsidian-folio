/**
 * 跟随窗格视图状态改写的守卫（A3）。
 *
 * 主窗格切换阅读/编辑模式时，跟随窗格只同步 `mode`。
 * `source` 决定源码模式里是「实时预览」还是「原始源码」，它属于窗格本身，
 * 不能被同步逻辑覆盖 —— 旧实现写死 `source: mode === 'source'`，
 * 把实时预览的跟随窗格强改成满屏 Markdown 源码。
 */
import { beforeEach, describe, expect, it } from "vitest";
import type { Workspace, WorkspaceLeaf } from "obsidian";
import { DualPaneFollowMode, withPaneMode } from "../src/followMode";
import { DEFAULT_SETTINGS, setLanguage } from "../src/types";
import { __notices } from "./mocks/obsidian";

describe("withPaneMode", () => {
	it("只改 mode，保留实时预览的 source: false", () => {
		const state = { file: "note.md", mode: "preview", source: false };
		expect(withPaneMode(state, "source")).toEqual({
			file: "note.md",
			mode: "source",
			source: false,
		});
	});

	it("保留原始源码的 source: true", () => {
		const state = { file: "note.md", mode: "preview", source: true };
		expect(withPaneMode(state, "source")).toEqual({
			file: "note.md",
			mode: "source",
			source: true,
		});
	});

	it("没有 source 字段时不凭空写入（默认实时预览）", () => {
		const result = withPaneMode({ file: "note.md", mode: "preview" }, "source");
		expect(result).toEqual({ file: "note.md", mode: "source" });
		expect("source" in result).toBe(false);
	});

	it("切回 preview 时保留 source 原值", () => {
		const state = { file: "note.md", mode: "source", source: true };
		expect(withPaneMode(state, "preview")).toEqual({
			file: "note.md",
			mode: "preview",
			source: true,
		});
	});

	it("不修改传入的 state 对象", () => {
		const state = { file: "note.md", mode: "preview", source: false };
		withPaneMode(state, "source");
		expect(state).toEqual({ file: "note.md", mode: "preview", source: false });
	});

	it("state 为 undefined 时仍返回只带 mode 的新对象", () => {
		expect(withPaneMode(undefined, "preview")).toEqual({ mode: "preview" });
	});
});

describe("三栏关闭左列降级（B3）", () => {
	beforeEach(() => {
		__notices.length = 0;
		setLanguage("en");
	});

	const leaf = (connected: boolean): WorkspaceLeaf =>
		({ view: { containerEl: { isConnected: connected } } }) as unknown as WorkspaceLeaf;

	function tripleFollowMode(): {
		follow: DualPaneFollowMode;
		state: { isActive: boolean; currentMode: string; mainLeaf: unknown; rightFollowLeaf: unknown; leftFollowLeaf: unknown; checkAndCleanup(): void };
		changes: Array<[boolean, string]>;
	} {
		const changes: Array<[boolean, string]> = [];
		const follow = new DualPaneFollowMode(
			{} as unknown as Workspace,
			{ ...DEFAULT_SETTINGS },
			(active, mode) => changes.push([active, mode]),
		);
		const state = follow as unknown as {
			isActive: boolean;
			currentMode: string;
			mainLeaf: unknown;
			rightFollowLeaf: unknown;
			leftFollowLeaf: unknown;
			checkAndCleanup(): void;
		};
		state.isActive = true;
		state.currentMode = "triple";
		state.mainLeaf = leaf(true);
		state.rightFollowLeaf = leaf(true);
		state.leftFollowLeaf = leaf(false);
		return { follow, state, changes };
	}

	it("降级为 dual，并通知宿主更新激活态", () => {
		const { state, changes } = tripleFollowMode();
		state.checkAndCleanup();

		expect(state.currentMode).toBe("dual");
		expect(state.leftFollowLeaf).toBeNull();
		expect(changes[changes.length - 1]).toEqual([true, "dual"]);
	});

	it("弹出可本地化的降级提示（英文 / 中文）", () => {
		tripleFollowMode().state.checkAndCleanup();
		expect(__notices.at(-1)?.message).toBe("Left pane closed, switched to dual pane mode");

		setLanguage("zh");
		tripleFollowMode().state.checkAndCleanup();
		expect(__notices.at(-1)?.message).toBe("左侧窗格已关闭，已切换为双栏模式");
	});
});
