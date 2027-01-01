import {
	App,
	PluginSettingTab,
	setIcon,
	type Setting,
	type SettingDefinitionItem,
} from 'obsidian';
import DualPaneSyncPlugin from '../main';
import {
	t,
	setLanguage,
	resolveLanguage,
	getAvailableLanguages,
	getLanguageName,
	LanguageSetting
} from './types';

interface CommandInfo {
	id: string;
	name: string;
	icon: string;
}

interface FeatureInfo {
	icon: string;
	title: string;
	desc: string;
}

/**
 * `overlapLines` 的取值范围。
 *
 * 声明式设置定义与设置说明共用这一来源，避免约束散落在多处。
 */
export const OVERLAP_LINES_LIMITS = {
	min: 0,
	max: 10,
	step: 1,
} as const;

/**
 * Settings tab rendered from {@link getSettingDefinitions} (Obsidian 1.13+).
 *
 * The plugin's minAppVersion is 1.13.0, so the declarative API is the only
 * rendering path: Obsidian renders the groups and indexes them in settings
 * search, and binds control values through {@link getControlValue} /
 * {@link setControlValue}.
 */
export class DualPaneSettingTab extends PluginSettingTab {
	plugin: DualPaneSyncPlugin;

	constructor(app: App, plugin: DualPaneSyncPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{
				// **第一个分区不加标题**：状态与上手入口是持续信息，不是设置项。
				type: 'group',
				items: [
					{
						name: t('settingStatus'),
						desc: this.statusDescription(),
						searchable: false,
						render: (setting: Setting) => {
							setting.infoEl.empty();
							this.renderStatus(setting);
						},
					},
					{
						name: t('settingHowToStart'),
						desc: t('settingHowToStartDesc'),
						searchable: false,
					},
				],
			},
			{
				type: 'group',
				// **分组标题不能含插件名。**
				// 官方规则 `settings-tab/no-problematic-settings-headings` 禁止
				// 标题里出现插件名 / settings / options / general。
				// 同 fleet 的 obsidian-media-speed-enhancer 1.0.42 就是因为
				// 「设置标题重复插件名」被商店审查打回、插件从目录列表下架。
				//
				// 官方 eslint 规则只检查**字面量**参数，查不出 `t('...')` 这种
				// 间接引用，所以 lint 全绿也不代表没问题。
				heading: t('settingsGeneral'),
				items: [
					{
						name: t('settingOverlap'),
						desc: t('settingOverlapDesc'),
						control: {
							key: 'overlapLines',
							type: 'slider',
							min: OVERLAP_LINES_LIMITS.min,
							max: OVERLAP_LINES_LIMITS.max,
							step: OVERLAP_LINES_LIMITS.step,
						},
					},
				],
			},
			{
				type: 'group',
				heading: t('settingsAppearance'),
				items: [
					{
						name: t('settingLanguage'),
						desc: t('settingLanguageDesc'),
						control: {
							key: 'language',
							type: 'dropdown',
							options: this.languageOptions(),
						},
					},
				],
			},
			{
				type: 'group',
				heading: t('settingHotkeys'),
				items: [
					{
						name: t('settingHotkeys'),
						desc: t('settingHotkeysDesc'),
						searchable: false,
						render: (setting: Setting) => {
							// 自定义块要占满整行，所以清掉默认的名称与描述 ——
							// 标题由 `group.heading` 提供（Obsidian 自己渲染成 <h3>），
							// 说明文字画进正文区。
							setting.infoEl.empty();
							setting.controlEl.createEl("p", {
								text: t('settingHotkeysDesc'),
								cls: "multifolio-section-desc",
							});
							this.renderCommands(setting);
						},
					},
				],
			},
			{
				type: 'group',
				heading: t('docs'),
				items: [
					{
						name: t('featureSync'),
						desc: t('featureSyncDesc'),
						searchable: false,
						render: (setting: Setting) => {
							setting.infoEl.empty();
							this.renderFeatures(setting);
						},
					},
				],
			},
			{
				type: 'group',
				heading: t('support'),
				cls: 'multifolio-settings-last-group',
				items: [
					{
						name: t('support'),
						desc: t('feedback'),
						searchable: false,
						render: (setting: Setting) => {
							setting.infoEl.empty();
							this.renderLinks(setting);
						},
					},
				],
			},
		];
	}

	/** 只读状态块：状态点（lucide 图标）+ 当前模式 / 绑定文件。 */
	private renderStatus(setting: Setting): void {
		const follow = this.plugin.followMode;
		const active = !!follow && follow.isFollowing();
		setting.setClass('multifolio-section');
		const statusEl = setting.controlEl.createDiv('multifolio-status');
		statusEl.createDiv({ cls: 'multifolio-status-label', text: t('settingStatus') });
		const valueEl = statusEl.createDiv('multifolio-status-value');
		const iconEl = valueEl.createSpan({
			cls: active ? 'multifolio-status-icon is-active' : 'multifolio-status-icon',
		});
		setIcon(iconEl, active ? 'circle-dot' : 'circle');
		valueEl.createSpan({ cls: 'multifolio-status-text', text: this.statusDescription() });
	}

	/** 当前跟随状态的只读说明（第一分区）。 */
	private statusDescription(): string {
		const follow = this.plugin.followMode;
		if (!follow || !follow.isFollowing()) return t('statusInactive');
		const modeText = follow.getCurrentMode() === 'triple' ? t('statusTriple') : t('statusDual');
		const fileName = follow.getBoundFileName();
		return fileName ? `${modeText} · ${fileName}` : modeText;
	}

	/** Storage binding for declarative controls: read from `plugin.settings`. */
	override getControlValue(key: string): unknown {
		return (this.plugin.settings as unknown as Record<string, unknown>)[key];
	}

	/** Storage binding for declarative controls: write + persist. */
	override async setControlValue(key: string, value: unknown): Promise<void> {
		const settings = this.plugin.settings as unknown as Record<string, unknown>;
		settings[key] = value;

		// Switching the language takes effect immediately — otherwise the
		// dropdown label and the rest of the UI stay in the old language
		// until a reload. `update()` re-renders from the definitions so the
		// freshly translated labels are shown.
		if (key === 'language') {
			setLanguage(resolveLanguage(value as LanguageSetting));
			this.update();
		}

		await this.plugin.saveSettings();
	}

	/** Dropdown options for the language setting: "auto" + every known locale. */
	private languageOptions(): Record<string, string> {
		const options: Record<string, string> = {
			'auto': t('settingLanguageAuto'),
		};
		for (const lang of getAvailableLanguages()) {
			options[lang] = getLanguageName(lang);
		}
		return options;
	}

	// ---------- shared custom sections ----------

	/**
	 * The command list: each row is a real button that jumps to Obsidian
	 * settings → hotkeys with that command filtered (via the settings window's
	 * `openTabById('hotkeys').setQuery(commandId)`). Rows are rendered into
	 * `setting.controlEl`, collapsed to a single column by `.multifolio-section`.
	 */
	private renderCommands(setting: Setting): void {
		const commands: CommandInfo[] = [
			{ id: 'toggle-dual-pane', name: t('cmdToggle'), icon: 'columns' },
			{ id: 'toggle-triple-pane', name: t('cmdToggleTriple'), icon: 'layout-grid' },
			{ id: 'stop-follow-mode', name: t('cmdStop'), icon: 'square' },
			{ id: 'page-up', name: t('cmdPageUp'), icon: 'arrow-up' },
			{ id: 'page-down', name: t('cmdPageDown'), icon: 'arrow-down' },
			{ id: 'double-page-up', name: t('cmdDoublePageUp'), icon: 'chevrons-up' },
			{ id: 'double-page-down', name: t('cmdDoublePageDown'), icon: 'chevrons-down' }
		];

		setting.setClass('multifolio-section');
		const commandsContainer = setting.controlEl.createDiv('multifolio-commands');
		for (const cmd of commands) {
			const commandId = `multifolio:${cmd.id}`;
			const button = commandsContainer.createEl('button', {
				cls: 'multifolio-command',
				attr: {
					type: 'button',
					'aria-label': `${cmd.name} · ${t('settingHotkeys')}`,
					'data-command-id': commandId,
				},
			});
			const iconEl = button.createSpan('multifolio-command-icon');
			setIcon(iconEl, cmd.icon);
			button.createSpan({ cls: 'multifolio-command-name', text: cmd.name });
			const hintEl = button.createSpan('multifolio-command-hint');
			setIcon(hintEl, 'chevron-right');
			button.addEventListener('click', () => this.openHotkeySettings(commandId));
		}
	}

	/**
	 * Jump to Obsidian's hotkeys settings tab and filter for one command.
	 *
	 * `app.setting` is the settings window's runtime API (not in the public
	 * typings): `open()` opens the window and `openTabById('hotkeys')`
	 * returns the tab whose `setQuery(commandId)` fills the filter input.
	 * Every step is guarded so a host change only degrades to opening the
	 * settings window instead of throwing.
	 */
	private openHotkeySettings(commandId: string): void {
		const setting = (this.app as unknown as {
			setting?: {
				open?: () => void;
				openTabById?: (id: string) => unknown;
			};
		}).setting;
		if (!setting) return;
		setting.open?.();
		const tab = setting.openTabById?.('hotkeys');
		const setQuery = (tab as { setQuery?: (query: string) => void } | null | undefined)?.setQuery;
		if (typeof setQuery === 'function') {
			setQuery.call(tab, commandId);
		}
	}

	/** The feature summary cards. */
	private renderFeatures(setting: Setting): void {
		const features: FeatureInfo[] = [
			{
				icon: 'columns',
				title: t('menuDualMode'),
				desc: t('featureSyncDesc')
			},
			{
				icon: 'layout-grid',
				title: t('menuTripleMode'),
				desc: t('featureTripleDesc')
			},
			{
				icon: 'arrow-down-up',
				title: t('featureSync'),
				desc: t('featurePageUpDesc') + ' / ' + t('featurePageDownDesc')
			}
		];

		setting.setClass('multifolio-section');
		const featuresContainer = setting.controlEl.createDiv('multifolio-features');
		for (const feature of features) {
			const itemEl = featuresContainer.createDiv('multifolio-feature');
			const titleEl = itemEl.createDiv('multifolio-feature-title');
			const iconEl = titleEl.createSpan('multifolio-feature-icon');
			setIcon(iconEl, feature.icon);
			titleEl.createSpan({ cls: 'multifolio-feature-name', text: feature.title });
			itemEl.createDiv({ cls: 'multifolio-feature-desc', text: feature.desc });
		}
	}

	/** The support links. */
	private renderLinks(setting: Setting): void {
		setting.setClass('multifolio-section');
		const linksContainer = setting.controlEl.createDiv('multifolio-links');
		const links: Array<{ href: string; label: string }> = [
			{ href: 'https://github.com/liyifan2004/obsidian-folio', label: t('docs') },
			{ href: 'https://github.com/liyifan2004/obsidian-folio/issues', label: t('feedback') },
		];
		for (const link of links) {
			const linkEl = linksContainer.createEl('a', {
				href: link.href,
				cls: 'multifolio-link',
				text: link.label,
				attr: { target: '_blank', rel: 'noopener' }
			});
			const iconEl = linkEl.createSpan('multifolio-link-icon');
			setIcon(iconEl, 'external-link');
		}
	}
}
