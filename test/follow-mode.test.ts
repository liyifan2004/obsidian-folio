/**
 * 跟随窗格视图状态改写的守卫（A3）。
 *
 * 主窗格切换阅读/编辑模式时，跟随窗格只同步 `mode`。
 * `source` 决定源码模式里是「实时预览」还是「原始源码」，它属于窗格本身，
 * 不能被同步逻辑覆盖 —— 旧实现写死 `source: mode === 'source'`，
 * 把实时预览的跟随窗格强改成满屏 Markdown 源码。
 */
import { describe, expect, it } from "vitest";
import { withPaneMode } from "../src/followMode";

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
