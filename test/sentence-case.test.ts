/**
 * 英文 UI 文案 sentence-case 守卫。
 *
 * ## 这个文件在防什么
 *
 * 所有 UI 文案都走 `t('key')` 间接引用，eslint 的 `obsidianmd/ui/sentence-case`
 * 只检查字面量参数 —— 写成 `t('cmdToggle')` 就查不出值里的 Title Case。
 * 2026-12-31 审查实测：把值写成 "Toggle Dual Pane Mode" 时 lint 全绿。
 *
 * 所以这里直接扫英文翻译值：除第一个词、品牌名（MultiFolio / Obsidian）
 * 与全大写缩写外，单词不得以大写字母开头。
 */
import { describe, expect, it } from "vitest";
import { getTranslationKeys, setLanguage, t } from "../src/types";

const ALLOWED_CAPITALIZED = new Set(["MultiFolio", "Obsidian"]);

/** 按非字母数字切词（保留连字符词内的结构不参与判定）。 */
function words(text: string): string[] {
	return text
		.split(/[\s()[\],/+→:—…-]+/)
		.filter((w) => w.length > 0);
}

function titleCaseWords(value: string): string[] {
	const bad: string[] = [];
	let sentenceStart = true;
	for (const token of words(value)) {
		if (sentenceStart) {
			sentenceStart = false;
		} else if (
			!ALLOWED_CAPITALIZED.has(token) &&
			token !== token.toUpperCase() && // 全大写缩写
			/^[A-Z]/.test(token)
		) {
			bad.push(token);
		}
		if (/[.!?]$/.test(token)) sentenceStart = true;
	}
	return bad;
}

describe("英文 UI 文案 sentence case", () => {
	it("翻译值里除句首 / 品牌 / 缩写外没有大写开头的单词", () => {
		setLanguage("en");
		const offenders: string[] = [];
		for (const key of getTranslationKeys("en")) {
			const value = t(key);
			const bad = titleCaseWords(value);
			if (bad.length > 0) {
				offenders.push(`${key}: "${value}" → ${bad.join(", ")}`);
			}
		}
		expect(offenders).toEqual([]);
	});
});
