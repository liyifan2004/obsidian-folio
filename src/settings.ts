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
				type: 'group',
				// **分组标题不能含插件名。**
				// 官方规则 `settings-tab/no-problematic-settings-headings` 禁止
				// 标题里出现插件名 / settings / options / general。
				// 同 fleet 的 obsidian-media-speed-enhancer 1.0.42 就是因为
				// 「设置标题重复插件名」被商店审查打回、插件从目录列表下架。
				//
				// 这里原先用的是 `t('ribbonTooltip')`（"MultiFolio: 多栏工作区"）——
				// 那是 Ribbon 图标的 tooltip，**含插件名**，用在设置分组标题上是错的。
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
						name: t('settingHotkeysDesc'),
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
	 * The command list (read-only reference for the hotkeys section).
	 *
	 * Renders into `setting.controlEl` with the row collapsed to a single
	 * column, so the list spans the full width of the settings pane.
	 */
	private renderCommands(setting: Setting): void {
		const commands: CommandInfo[] = [
			{ name: t('cmdToggle'), icon: 'columns' },
			{ name: t('cmdToggleTriple'), icon: 'layout-grid' },
			{ name: t('cmdStop'), icon: 'square' },
			{ name: t('cmdPageUp'), icon: 'arrow-up' },
			{ name: t('cmdPageDown'), icon: 'arrow-down' },
			{ name: t('cmdDoublePageUp'), icon: 'chevrons-up' },
			{ name: t('cmdDoublePageDown'), icon: 'chevrons-down' }
		];

		setting.setClass('multifolio-section');
		const commandsContainer = setting.controlEl.createDiv('multifolio-commands');
		for (const cmd of commands) {
			const cmdEl = commandsContainer.createDiv('multifolio-command');
			const iconEl = cmdEl.createSpan('multifolio-command-icon');
			setIcon(iconEl, cmd.icon);
			cmdEl.createSpan({ cls: 'multifolio-command-name', text: cmd.name });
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
		for (const feature of features) {
			const itemEl = setting.controlEl.createDiv('multifolio-feature');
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
		linksContainer.createEl('a', {
			href: 'https://github.com/liyifan2004/obsidian-folio',
			cls: 'multifolio-link',
			text: t('docs'),
			attr: { target: '_blank', rel: 'noopener' }
		});
		linksContainer.createEl('a', {
			href: 'https://github.com/liyifan2004/obsidian-folio/issues',
			cls: 'multifolio-link',
			text: t('feedback'),
			attr: { target: '_blank', rel: 'noopener' }
		});
	}
}
