/**
 * 商店物料与文档一致性守卫。
 *
 * - 插件已声明桌面专用（isDesktopOnly: true），README 与各语言文档必须写明。
 * - 插件已改名为 MultiFolio，任何文档不得再让用户搜索旧名。
 * - minAppVersion 升到 1.13.0 后，文档不得再写旧的最低版本要求。
 */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string): string => readFileSync(path, "utf8");

describe("manifest 合规", () => {
	const manifest = JSON.parse(read("manifest.json")) as {
		isDesktopOnly: boolean;
		minAppVersion: string;
	};

	it("声明为桌面专用", () => {
		expect(manifest.isDesktopOnly).toBe(true);
	});

	it("最低 Obsidian 版本为 1.13.0", () => {
		expect(manifest.minAppVersion).toBe("1.13.0");
	});
});

describe("文档不得混入旧插件名", () => {
	const OLD_NAME = "Dual Pane Sync View";

	it("README.md 不含旧名", () => {
		expect(read("README.md")).not.toContain(OLD_NAME);
	});

	it("docs 下除开发日志外不含旧名", () => {
		const offenders: string[] = [];
		const walk = (dir: string): void => {
			for (const entry of readdirSync(dir, { withFileTypes: true })) {
				const path = `${dir}/${entry.name}`;
				if (entry.isDirectory()) {
					walk(path);
				} else if (entry.name.endsWith(".md") && entry.name !== "CHANGELOG_DEV.md") {
					if (read(path).includes(OLD_NAME)) offenders.push(path);
				}
			}
		};
		walk("docs");
		expect(offenders).toEqual([]);
	});

	it("9 个语言文档都写明最低版本 1.13.0 与插件名 MultiFolio", () => {
		for (const lang of ["en", "zh", "zh-TW", "ja", "ko", "fr", "de", "es", "ar"]) {
			const content = read(`docs/i18n/${lang}.md`);
			expect(content, `${lang}.md 缺少 1.13.0`).toContain("1.13.0");
			expect(content, `${lang}.md 缺少 MultiFolio`).toContain("MultiFolio");
		}
	});
});

describe("README 写明桌面专用", () => {
	it("README.md 说明桌面专用及原因", () => {
		const content = read("README.md");
		expect(content).toMatch(/desktop[- ]only/i);
		expect(content).toContain("1.13.0");
	});
});
