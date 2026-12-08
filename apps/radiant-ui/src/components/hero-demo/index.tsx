import { readFileSync } from 'node:fs';
import path from 'node:path';
import { eco } from '@ecopages/core';
import { unsafeHtml, type JsxRenderable } from '@ecopages/jsx';
import { RuiButton } from '@ecopages/radiant-ui/button';
import { RuiField } from '@ecopages/radiant-ui/field';
import { RuiLabel } from '@ecopages/radiant-ui/label';
import { RuiSelect } from '@ecopages/radiant-ui/select';
import { RuiTab, RuiTabList, RuiTabPanel, RuiTabPanels, RuiTabs } from '@ecopages/radiant-ui/tabs';
import { CopyIcons } from '@/components/code-tabs/code-tabs.script';
import { defaultDocsThemeSelection, docsThemeColorOptions } from '@/lib/docs-theme-preview';
import { highlightToHtml } from '@/lib/pierre-highlight';
import { SettingsCard } from './settings-card';
import './hero-demo.script';

/**
 * @remarks Read from the app root, not from this module: the docs build bundles this file, and `import.meta.dirname`
 * then points into the build output. The Code tab shows this file verbatim, so it cannot drift from the live preview.
 */
const SETTINGS_CARD_SOURCE = readFileSync(
	path.join(process.cwd(), 'src/components/hero-demo/settings-card.tsx'),
	'utf8',
).trim();

const SETTINGS_CARD_HTML = `<figure data-rehype-pretty-code-figure class="home-code-block">${highlightToHtml(SETTINGS_CARD_SOURCE, 'tsx')}</figure>`;

const THEME_OPTIONS = docsThemeColorOptions.map(({ value, label }) => ({ value, label }));

/**
 * Homepage hero demo: a live settings card under a Preview tab, its source file beside it, and a theme select that
 * re-themes the docs the same way the theme lab does.
 */
export const HeroDemo = eco.component<{}, JsxRenderable>({
	dependencies: {
		scripts: ['./hero-demo.script.tsx'],
		stylesheets: ['./hero-demo.css'],
	},
	render: () => (
		<radiant-hero-demo class="hero-demo">
			<RuiTabs variant="boxed" value="preview">
				<RuiTabList aria-label="Demo" class="hero-demo__tabs">
					<RuiTab id="preview" selected>
						Preview
					</RuiTab>
					<RuiTab id="code">settings-card.tsx</RuiTab>
				</RuiTabList>
				<RuiTabPanels>
					<RuiTabPanel id="preview" selected class="hero-demo__preview">
						<RuiField class="hero-demo__toolbar">
							<RuiLabel class="hero-demo__theme-label">Theme</RuiLabel>
							<RuiSelect
								class="hero-demo__theme"
								data-hero-theme=""
								value={defaultDocsThemeSelection.colors}
								options={THEME_OPTIONS}
							/>
						</RuiField>
						<div class="hero-demo__stage">
							<SettingsCard />
						</div>
					</RuiTabPanel>
					<RuiTabPanel id="code" class="hero-demo__code">
						<div class="hero-demo__code-body">
							{unsafeHtml(SETTINGS_CARD_HTML)}
							<RuiButton
								size="sm"
								variant="ghost"
								class="hero-demo__copy"
								aria-label="Copy settings-card.tsx"
								data-copy-button=""
							>
								<CopyIcons />
							</RuiButton>
						</div>
					</RuiTabPanel>
				</RuiTabPanels>
			</RuiTabs>
			<p class="hero-demo__status" data-hero-status="" role="status" />
		</radiant-hero-demo>
	),
});
