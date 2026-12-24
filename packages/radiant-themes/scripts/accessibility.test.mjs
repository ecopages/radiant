import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import postcss from 'postcss';
import { chromium } from 'playwright';
import test from 'node:test';

const packageRoot = path.resolve(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
const uiRoot = path.resolve(packageRoot, '../radiant-ui');
const inputCssPath = path.join(uiRoot, 'dist/components/ui/input/input.css');
const tailwindCssPath = path.join(uiRoot, 'dist/styles/tailwind.css');
const optionalThemes = [
	'github',
	'cloudflare',
	'vscode',
	'vercel',
	'material',
	'high-contrast',
	'windows95',
	'macos-classic',
	'macos',
	'zed',
];
/** Themes whose radios mark the checked state with a black dot in a bevelled well instead of a primary border. */
const classicControlThemes = new Set(['windows95', 'macos-classic']);
const listboxCssPath = path.join(uiRoot, 'dist/components/ui/listbox/listbox.css');
const tabsCssPath = path.join(uiRoot, 'dist/components/ui/tabs/tabs.css');
const switchCssPath = path.join(uiRoot, 'dist/components/ui/switch/switch.css');
const disclosureCssPath = path.join(uiRoot, 'dist/components/ui/disclosure/disclosure.css');
const detailsCssPath = path.join(uiRoot, 'dist/components/ui/details/details.css');
const treegridCssPath = path.join(uiRoot, 'dist/components/ui/treegrid/treegrid.css');
const contrastPairs = [
	['on-background', 'background'],
	['on-surface', 'surface'],
	...['lowest', 'low', '', 'high', 'highest'].map((suffix) => [
		`on-surface-container${suffix ? `-${suffix}` : ''}`,
		`surface-container${suffix ? `-${suffix}` : ''}`,
	]),
	...['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'].flatMap((role) => [
		[`on-${role}`, role],
		[`on-${role}-container`, `${role}-container`],
	]),
];

async function inlineImports(file, seen = new Set()) {
	if (seen.has(file)) return '';
	seen.add(file);
	const root = postcss.parse(await readFile(file, 'utf8'), { from: file });
	const imports = [];
	root.walkAtRules('import', (rule) => {
		const specifier = rule.params.match(/^['"]([^'"]+)['"]$/)?.[1];
		assert.ok(specifier, `expected a CSS import in ${file}`);
		const imported = specifier.startsWith('.')
			? path.resolve(path.dirname(file), specifier)
			: require.resolve(specifier, { paths: [file, packageRoot, uiRoot] });
		imports.push([rule, imported]);
	});
	for (const [rule, imported] of imports) {
		rule.replaceWith(postcss.parse(await inlineImports(imported, seen)));
	}
	return root.toString();
}

/** Disables transitions so measurements taken right after a mode switch read settled styles. */
const settledStylesCss = '*, *::before, *::after { transition: none !important; }';

async function readThemeCss(theme) {
	if (theme === 'rui-default') {
		return `${await inlineImports(path.join(uiRoot, 'src/styles/themes/default.css'))}\n${settledStylesCss}`;
	}

	return `${await readFile(path.join(packageRoot, `dist/compiled/themes/${theme}.css`), 'utf8')}\n${settledStylesCss}`;
}

async function measureContrast(page, css, mode, pairs) {
	await page.setContent(`<style>${css}</style><div id="probe">Text</div>`);
	return page.evaluate(
		({ mode, pairs }) => {
			document.documentElement.classList.toggle('dark', mode === 'dark');
			const probe = document.querySelector('#probe');
			const luminance = (color) => {
				const canvas = document.createElement('canvas');
				canvas.width = 1;
				canvas.height = 1;
				const context = canvas.getContext('2d');
				context.fillStyle = color;
				context.fillRect(0, 0, 1, 1);
				const [red, green, blue] = Array.from(
					context.getImageData(0, 0, 1, 1).data.slice(0, 3),
					(value) => value / 255,
				);
				const linear = (value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
				const [r, g, b] = [red, green, blue].map(linear);
				return 0.2126 * r + 0.7152 * g + 0.0722 * b;
			};

			return pairs.map(([foregroundRole, backgroundRole]) => {
				probe.style.color = `var(--${foregroundRole})`;
				probe.style.backgroundColor = `var(--${backgroundRole})`;
				const styles = getComputedStyle(probe);
				const foreground = luminance(styles.color);
				const background = luminance(styles.backgroundColor);
				return {
					foregroundRole,
					backgroundRole,
					ratio: Number(
						((Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05)).toFixed(
							2,
						),
					),
				};
			});
		},
		{ mode, pairs },
	);
}

/**
 * Contrast of a control's visible border and directional shadow edges against its own background.
 *
 * @remarks Classic themes draw bevels with inset shadows instead of borders, so shadow offsets identify the boundary
 * sides they reinforce.
 */
async function measureBorderContrast(page, css, mode) {
	const inputCss = await readFile(inputCssPath, 'utf8');
	await page.setContent(`<style>${css}\n${inputCss}</style><input id="probe" class="rui-input" value="Control">`);
	return page.evaluate((mode) => {
		document.documentElement.classList.toggle('dark', mode === 'dark');
		const styles = getComputedStyle(document.querySelector('#probe'));
		const canvas = document.createElement('canvas');
		canvas.width = 1;
		canvas.height = 1;
		const context = canvas.getContext('2d');
		const luminance = (color, background) => {
			context.fillStyle = background;
			context.fillRect(0, 0, 1, 1);
			context.fillStyle = color;
			context.fillRect(0, 0, 1, 1);
			const [red, green, blue] = Array.from(
				context.getImageData(0, 0, 1, 1).data.slice(0, 3),
				(value) => value / 255,
			);
			const linear = (value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
			return [red, green, blue]
				.map(linear)
				.reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
		};
		const background = luminance(styles.backgroundColor, 'white');
		const hasVisibleColor = (color) => {
			context.clearRect(0, 0, 1, 1);
			context.fillStyle = color;
			context.fillRect(0, 0, 1, 1);
			return context.getImageData(0, 0, 1, 1).data[3] > 0;
		};
		const visibleBorders = [
			[styles.borderTopColor, styles.borderTopStyle, styles.borderTopWidth],
			[styles.borderRightColor, styles.borderRightStyle, styles.borderRightWidth],
			[styles.borderBottomColor, styles.borderBottomStyle, styles.borderBottomWidth],
			[styles.borderLeftColor, styles.borderLeftStyle, styles.borderLeftWidth],
		].filter(([color, style, width]) => style !== 'none' && Number.parseFloat(width) > 0 && hasVisibleColor(color));
		const shadowLayers = [];
		let parenthesisDepth = 0;
		let layerStart = 0;
		for (let index = 0; index < styles.boxShadow.length; index += 1) {
			const character = styles.boxShadow[index];
			if (character === '(') parenthesisDepth += 1;
			if (character === ')') parenthesisDepth -= 1;
			if (character === ',' && parenthesisDepth === 0) {
				shadowLayers.push(styles.boxShadow.slice(layerStart, index).trim());
				layerStart = index + 1;
			}
		}
		if (layerStart < styles.boxShadow.length) shadowLayers.push(styles.boxShadow.slice(layerStart).trim());
		const visibleShadows = shadowLayers
			.map((shadow) => {
				const offsets = shadow.match(/(-?(?:\d+\.?\d*|\.\d+))px\s+(-?(?:\d+\.?\d*|\.\d+))px/);
				const color = shadow.match(/(?:rgba?|oklch|oklab|color)\([^)]*\)/)?.[0];
				if (!offsets || !color || !hasVisibleColor(color)) return null;
				return {
					inset: /\binset\b/.test(shadow),
					x: Number.parseFloat(offsets[1]),
					y: Number.parseFloat(offsets[2]),
					color,
				};
			})
			.filter(Boolean);
		const borderRatios = visibleBorders.map(([color]) => {
			const border = luminance(color, styles.backgroundColor);
			return (Math.max(background, border) + 0.05) / (Math.min(background, border) + 0.05);
		});
		const contrastingShadowSides = new Set();
		const shadowRatios = visibleShadows.map((shadow) => {
			const border = luminance(shadow.color, styles.backgroundColor);
			const ratio = (Math.max(background, border) + 0.05) / (Math.min(background, border) + 0.05);
			if (ratio >= 3) {
				if (shadow.x === 0 && shadow.y === 0) {
					for (const side of ['top', 'right', 'bottom', 'left']) contrastingShadowSides.add(side);
				} else {
					if (shadow.x !== 0) {
						contrastingShadowSides.add(
							shadow.inset ? (shadow.x > 0 ? 'left' : 'right') : shadow.x > 0 ? 'right' : 'left',
						);
					}
					if (shadow.y !== 0) {
						contrastingShadowSides.add(
							shadow.inset ? (shadow.y > 0 ? 'top' : 'bottom') : shadow.y > 0 ? 'bottom' : 'top',
						);
					}
				}
			}
			return ratio;
		});
		return {
			visibleBorderSides: visibleBorders.length,
			borderRatios: borderRatios.map((ratio) => Number(ratio.toFixed(2))),
			contrastingShadowSides: [...contrastingShadowSides],
			ratio: Number(Math.max(0, ...borderRatios, ...shadowRatios).toFixed(2)),
		};
	}, mode);
}

function hasVisibleContrastingBoundary(result) {
	return (
		(result.visibleBorderSides === 4 && result.borderRatios.every((ratio) => ratio >= 3)) ||
		result.contrastingShadowSides.length >= 2
	);
}

async function measureRenderedTextContrast(page, { css, mode, markup, selectors }) {
	await page.setContent(`<style>${css}</style>${markup}`);
	return page.evaluate(
		({ mode, selectors }) => {
			document.documentElement.classList.toggle('dark', mode === 'dark');
			const canvas = document.createElement('canvas');
			canvas.width = 1;
			canvas.height = 1;
			const context = canvas.getContext('2d');
			const getLuminance = () => {
				const [red, green, blue] = Array.from(
					context.getImageData(0, 0, 1, 1).data.slice(0, 3),
					(value) => value / 255,
				);
				const linear = (value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
				const [r, g, b] = [red, green, blue].map(linear);
				return 0.2126 * r + 0.7152 * g + 0.0722 * b;
			};

			return selectors.map((selector) => {
				const element = document.querySelector(selector);
				const ancestors = [];
				for (let node = element; node && node !== document.documentElement; node = node.parentElement) {
					ancestors.push(node);
				}
				context.clearRect(0, 0, 1, 1);
				for (const ancestor of ancestors.reverse()) {
					context.fillStyle = getComputedStyle(ancestor).backgroundColor;
					context.fillRect(0, 0, 1, 1);
				}
				const background = getLuminance();
				context.fillStyle = getComputedStyle(element).color;
				context.fillRect(0, 0, 1, 1);
				const foreground = getLuminance();
				return {
					selector,
					ratio: Number(
						((Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05)).toFixed(
							2,
						),
					),
				};
			});
		},
		{ mode, selectors },
	);
}

async function measureHoveredButtonContrast(page, { css, mode, variant }) {
	await page.setContent(`<style>${css}</style><button class="rui-button ${variant}">Action</button>`);
	await page.evaluate((mode) => document.documentElement.classList.toggle('dark', mode === 'dark'), mode);
	const button = page.locator('button');
	await button.hover();
	return button.evaluate((element) => {
		const { color, backgroundColor } = getComputedStyle(element);
		const canvas = document.createElement('canvas');
		canvas.width = 1;
		canvas.height = 1;
		const context = canvas.getContext('2d');
		const luminance = (value) => {
			context.fillStyle = value;
			context.fillRect(0, 0, 1, 1);
			const [red, green, blue] = Array.from(
				context.getImageData(0, 0, 1, 1).data.slice(0, 3),
				(channel) => channel / 255,
			);
			const linear = (channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
			const [r, g, b] = [red, green, blue].map(linear);
			return 0.2126 * r + 0.7152 * g + 0.0722 * b;
		};
		const foreground = luminance(color);
		const background = luminance(backgroundColor);
		return Number(
			((Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05)).toFixed(2),
		);
	});
}

test('Radiant Default text and semantic pairs meet WCAG AA in light and dark modes', async () => {
	const browser = await chromium.launch({ headless: true });
	try {
		const page = await browser.newPage();
		const css = await readThemeCss('rui-default');
		for (const mode of ['light', 'dark']) {
			const results = await measureContrast(page, css, mode, contrastPairs);
			const failures = results.filter((result) => result.ratio < 4.5);
			assert.deepEqual(
				failures,
				[],
				`${mode} pairs below AA: ${failures.map((result) => `${result.foregroundRole}/${result.backgroundRole} ${result.ratio}:1`).join(', ')}`,
			);

			const link = await measureContrast(page, css, mode, [['link', 'background']]);
			assert.ok(link[0].ratio >= 4.5, `${mode} links have ${link[0].ratio}:1 contrast`);
			const focus = await measureContrast(page, css, mode, [['focus-ring', 'background']]);
			assert.ok(focus[0].ratio >= 3, `${mode} focus ring has ${focus[0].ratio}:1 contrast`);
			const border = await measureBorderContrast(page, css, mode);
			assert.ok(
				hasVisibleContrastingBoundary(border),
				`${mode} control has a visible boundary on all border sides or at least two contrasting shadow edges (${border.ratio}:1 strongest)`,
			);
		}
	} finally {
		await browser.close();
	}
});

test('High Contrast text and semantic pairs meet WCAG AAA in light and dark modes', async () => {
	const browser = await chromium.launch({ headless: true });
	try {
		const page = await browser.newPage();
		const css = `${await readThemeCss('rui-default')}\n${await readThemeCss('high-contrast')}`;
		for (const mode of ['light', 'dark']) {
			const results = await measureContrast(page, css, mode, contrastPairs);
			const failures = results.filter((result) => result.ratio < 7);
			assert.deepEqual(
				failures,
				[],
				`${mode} pairs below AAA: ${failures.map((result) => `${result.foregroundRole}/${result.backgroundRole} ${result.ratio}:1`).join(', ')}`,
			);

			const link = await measureContrast(page, css, mode, [['link', 'background']]);
			assert.ok(link[0].ratio >= 7, `${mode} links have ${link[0].ratio}:1 contrast`);
			const focus = await measureContrast(page, css, mode, [['focus-ring', 'background']]);
			assert.ok(focus[0].ratio >= 3, `${mode} focus ring has ${focus[0].ratio}:1 contrast`);
		}
	} finally {
		await browser.close();
	}
});

test('optional themes retain AA text and visible focus in both modes', async () => {
	const browser = await chromium.launch({ headless: true });
	try {
		const page = await browser.newPage();
		for (const theme of optionalThemes) {
			const css = await readThemeCss(theme);
			for (const mode of ['light', 'dark']) {
				const results = await measureContrast(page, css, mode, contrastPairs);
				const failures = results.filter((result) => result.ratio < 4.5);
				assert.deepEqual(
					failures,
					[],
					`${theme} ${mode} pairs below AA: ${failures.map((result) => `${result.foregroundRole}/${result.backgroundRole} ${result.ratio}:1`).join(', ')}`,
				);

				const link = await measureContrast(page, css, mode, [['link', 'background']]);
				assert.ok(link[0].ratio >= 4.5, `${theme} ${mode} links have ${link[0].ratio}:1 contrast`);
				const focus = await measureContrast(page, css, mode, [['focus-ring', 'background']]);
				assert.ok(focus[0].ratio >= 3, `${theme} ${mode} focus ring has ${focus[0].ratio}:1 contrast`);
				const border = await measureBorderContrast(page, css, mode);
				assert.ok(
					hasVisibleContrastingBoundary(border),
					`${theme} ${mode} control has a visible boundary on all border sides or at least two contrasting shadow edges (${border.ratio}:1 strongest)`,
				);
			}
		}
	} finally {
		await browser.close();
	}
});

test('classic dialog chrome keeps title, close control, and action text readable', async () => {
	const browser = await chromium.launch({ headless: true });
	try {
		const page = await browser.newPage();
		const markup = `
			<div class="rui-dialog__surface">
				<button class="rui-dialog__close">×</button>
				<div class="rui-dialog__title">Edit profile</div>
				<button class="rui-button">Open dialog</button>
				<button class="rui-button rui-button--filled">Save</button>
				<button class="rui-button rui-button--destructive">Delete</button>
			</div>
		`;
		const selectors = [
			'.rui-dialog__title',
			'.rui-dialog__close',
			'.rui-button',
			'.rui-button--filled',
			'.rui-button--destructive',
		];
		for (const theme of ['windows95', 'macos-classic']) {
			const css = await readThemeCss(theme);
			for (const mode of ['light', 'dark']) {
				const results = await measureRenderedTextContrast(page, { css, mode, markup, selectors });
				const failures = results.filter((result) => result.ratio < 4.5);
				assert.deepEqual(
					failures,
					[],
					`${theme} ${mode} dialog text below AA: ${failures.map((result) => `${result.selector} ${result.ratio}:1`).join(', ')}`,
				);
				const chrome = await page.locator('.rui-dialog__close').evaluate((button) => {
					const style = getComputedStyle(button);
					return {
						backgroundColor: style.backgroundColor,
						borderStyle: style.borderTopStyle,
						boxShadow: style.boxShadow,
						zIndex: style.zIndex,
					};
				});
				assert.ok(
					chrome.borderStyle === 'outset' || chrome.boxShadow.includes('inset'),
					`${theme} ${mode} close control has raised chrome`,
				);
				assert.notEqual(
					chrome.backgroundColor,
					'rgba(0, 0, 0, 0)',
					`${theme} ${mode} close control has a face`,
				);
				assert.equal(chrome.zIndex, '1', `${theme} ${mode} close control sits above its title bar`);
				for (const variant of ['rui-button--filled', 'rui-button--destructive']) {
					const hoverContrast = await measureHoveredButtonContrast(page, { css, mode, variant });
					assert.ok(
						hoverContrast >= 4.5,
						`${theme} ${mode} ${variant} hover text has ${hoverContrast}:1 contrast`,
					);
				}
				if (theme === 'macos-classic') {
					const titlebarStripe = await measureContrast(page, css, mode, [
						['on-surface', 'macos-classic-titlebar-stripe'],
					]);
					assert.ok(
						titlebarStripe[0].ratio >= 4.5,
						`${mode} Mac OS Classic title text has ${titlebarStripe[0].ratio}:1 contrast on its brightest stripe`,
					);
				}
			}
		}
	} finally {
		await browser.close();
	}
});

test('shared focus styles yield to a theme component focus treatment', async () => {
	const browser = await chromium.launch({ headless: true });
	try {
		const page = await browser.newPage();
		const css = await readThemeCss('windows95');
		await page.setContent(`<style>${css}</style><button class="rui-button">Continue</button>`);
		await page.keyboard.press('Tab');
		const outlineStyle = await page
			.locator('.rui-button')
			.evaluate((button) => getComputedStyle(button).outlineStyle);
		assert.equal(outlineStyle, 'dotted');
	} finally {
		await browser.close();
	}
});

test('composite controls draw one frame in every theme', async () => {
	const componentCss = await readFile(path.join(uiRoot, 'dist/styles/styles.css'), 'utf8');
	const browser = await chromium.launch({ headless: true });
	try {
		const page = await browser.newPage();
		for (const theme of ['rui-default', ...optionalThemes]) {
			await page.setContent(
				`<style>${componentCss}\n${await readThemeCss(theme)}</style>
				<input class="rui-input" id="plain">
				<rui-date-input id="host"><div class="rui-date-input"><div class="rui-date-input__segments"><span class="rui-date-input__segment" id="segment">08</span></div></div></rui-date-input>
				<div class="rui-combobox__control"><input class="rui-combobox__input" id="combobox"></div>
				<div class="rui-number-field__group"><input class="rui-number-field__input" id="number"></div>
				<div class="rui-input-group"><input class="rui-input" id="group-input"></div>`,
			);
			await page.evaluate((theme) => (document.documentElement.dataset.ruiTheme = theme), theme);
			const frames = await page.evaluate(() => {
				const style = (id) => getComputedStyle(document.getElementById(id));
				const framed = (id) => ({
					border: style(id).borderTopWidth,
					background: style(id).backgroundColor,
					shadow: style(id).boxShadow,
				});
				return {
					segment: framed('segment'),
					combobox: framed('combobox'),
					number: framed('number'),
					groupInput: framed('group-input'),
					hostBorder: style('host').borderTopColor,
					hostWidth: style('host').borderTopWidth,
					plainBorder: style('plain').borderTopColor,
				};
			});
			for (const part of ['segment', 'combobox', 'number', 'groupInput']) {
				assert.equal(frames[part].border, '0px', `${theme} ${part} has no frame of its own`);
				assert.equal(frames[part].background, 'rgba(0, 0, 0, 0)', `${theme} ${part} has no fill of its own`);
				const visibleShadow = frames[part].shadow
					.replaceAll('rgba(0, 0, 0, 0) 0px 0px 0px 0px', '')
					.replaceAll('none', '')
					.replaceAll(',', '')
					.trim();
				assert.equal(visibleShadow, '', `${theme} ${part} has no shadow of its own (${frames[part].shadow})`);
			}
			assert.notEqual(frames.hostWidth, '0px', `${theme} standalone date input has a frame`);
			assert.equal(frames.hostBorder, frames.plainBorder, `${theme} date input matches the plain input border`);
		}
	} finally {
		await browser.close();
	}
});

test('component states keep their border color over theme control styling', async () => {
	const componentCss = await readFile(path.join(uiRoot, 'dist/styles/styles.css'), 'utf8');
	const browser = await chromium.launch({ headless: true });
	try {
		const page = await browser.newPage();
		for (const theme of ['rui-default', ...optionalThemes]) {
			await page.setContent(
				`<style>${componentCss}\n${await readThemeCss(theme)}</style>
				<input class="rui-input" aria-invalid="true">
				<textarea class="rui-textarea" aria-invalid="true"></textarea>
				<label><input class="rui-radio__input" type="radio" checked><span class="rui-radio__control"></span></label>
				<i id="error" style="color: var(--error)"></i><i id="primary" style="color: var(--primary)"></i>`,
			);
			await page.evaluate((theme) => (document.documentElement.dataset.ruiTheme = theme), theme);
			const colors = await page.evaluate(() => {
				const border = (selector) => getComputedStyle(document.querySelector(selector)).borderTopColor;
				const color = (selector) => getComputedStyle(document.querySelector(selector)).color;
				return {
					input: border('.rui-input'),
					textarea: border('.rui-textarea'),
					radio: border('.rui-radio__control'),
					error: color('#error'),
					primary: color('#primary'),
				};
			});
			assert.equal(colors.input, colors.error, `${theme} invalid input shows the error border`);
			assert.equal(colors.textarea, colors.error, `${theme} invalid textarea shows the error border`);
			if (!classicControlThemes.has(theme)) {
				assert.equal(colors.radio, colors.primary, `${theme} checked radio shows the primary border`);
			}
		}
	} finally {
		await browser.close();
	}
});

test('themes that outline badges draw the status variants as outlines in their status color', async () => {
	const componentCss = await readFile(path.join(uiRoot, 'dist/styles/styles.css'), 'utf8');
	const statuses = ['info', 'success', 'warning'];
	const browser = await chromium.launch({ headless: true });
	try {
		const page = await browser.newPage();
		let outlinedThemes = 0;
		for (const theme of ['rui-default', ...optionalThemes]) {
			await page.setContent(
				`<style>${componentCss}\n${await readThemeCss(theme)}</style>
				<span class="rui-badge rui-badge--filled" id="filled">Filled</span>
				${statuses
					.map(
						(status) =>
							`<span class="rui-badge rui-badge--${status}" id="${status}">${status}</span><i id="${status}-role" style="color: var(--${status})"></i>`,
					)
					.join('')}`,
			);
			await page.evaluate((theme) => (document.documentElement.dataset.ruiTheme = theme), theme);
			for (const mode of ['light', 'dark']) {
				const badges = await page.evaluate(
					({ mode, statuses }) => {
						document.documentElement.classList.toggle('dark', mode === 'dark');
						const style = (id) => getComputedStyle(document.getElementById(id));
						const read = (id) => ({
							background: style(id).backgroundColor,
							border: style(id).borderTopColor,
							borderWidth: style(id).borderTopWidth,
							color: style(id).color,
						});
						return {
							filled: read('filled'),
							...Object.fromEntries(
								statuses.map((status) => [
									status,
									{ ...read(status), role: style(`${status}-role`).color },
								]),
							),
						};
					},
					{ mode, statuses },
				);
				const outlined = badges.filled.background === 'rgba(0, 0, 0, 0)' && badges.filled.borderWidth !== '0px';
				if (!outlined) continue;
				outlinedThemes += 1;
				for (const status of statuses) {
					const badge = badges[status];
					assert.equal(badge.background, 'rgba(0, 0, 0, 0)', `${theme} ${mode} ${status} badge has no fill`);
					assert.notEqual(badge.borderWidth, '0px', `${theme} ${mode} ${status} badge has an outline`);
					assert.equal(badge.border, badge.role, `${theme} ${mode} ${status} badge border uses --${status}`);
					assert.equal(badge.color, badge.role, `${theme} ${mode} ${status} badge text uses --${status}`);
				}
			}
		}
		assert.ok(outlinedThemes > 0, 'expected at least one theme that outlines badges');
	} finally {
		await browser.close();
	}
});

test('every theme defines each semantic color role in light and dark', async () => {
	const semanticCss = await readFile(path.join(uiRoot, 'src/styles/tokens/semantic.css'), 'utf8');
	const roles = [
		...new Set(Array.from(semanticCss.matchAll(/--color-[\w-]+:\s*var\(--([\w-]+)\)/g), ([, role]) => role)),
	];
	assert.ok(roles.length > 0, 'expected semantic color roles');
	const browser = await chromium.launch({ headless: true });
	try {
		const page = await browser.newPage();
		for (const theme of ['rui-default', ...optionalThemes]) {
			await page.setContent(`<style>${await readThemeCss(theme)}</style>`);
			for (const mode of ['light', 'dark']) {
				const missing = await page.evaluate(
					({ mode, roles }) => {
						document.documentElement.classList.toggle('dark', mode === 'dark');
						const styles = getComputedStyle(document.documentElement);
						return roles.filter((role) => styles.getPropertyValue(`--${role}`).trim() === '');
					},
					{ mode, roles },
				);
				assert.deepEqual(missing, [], `${theme} ${mode} leaves semantic roles undefined`);
			}
		}
	} finally {
		await browser.close();
	}
});

test('shared styles respect contrast, reduced motion, and Windows forced colors', async () => {
	const browser = await chromium.launch({ headless: true });
	try {
		const increasedContrast = await browser.newPage();
		await increasedContrast.emulateMedia({ contrast: 'more' });
		for (const theme of ['rui-default', ...optionalThemes]) {
			const css = await readThemeCss(theme);
			await increasedContrast.setContent(`<style>${css}</style><button>Continue</button>`);
			for (const dark of [false, true]) {
				const contrastPreferences = await increasedContrast.evaluate(
					({ theme, dark }) => {
						document.documentElement.dataset.ruiTheme = theme;
						document.documentElement.classList.toggle('dark', dark);
						return {
							requested: matchMedia('(prefers-contrast: more)').matches,
							borderAlpha: getComputedStyle(document.documentElement)
								.getPropertyValue('--rui-border-alpha')
								.trim(),
							focusWidth: getComputedStyle(document.documentElement)
								.getPropertyValue('--focus-ring-width')
								.trim(),
							controlBorder: getComputedStyle(document.documentElement)
								.getPropertyValue('--rui-control-border-color')
								.trim(),
							onBackground: getComputedStyle(document.documentElement)
								.getPropertyValue('--on-background')
								.trim(),
						};
					},
					{ theme, dark },
				);
				const mode = dark ? 'dark' : 'light';
				assert.equal(contrastPreferences.requested, true);
				assert.equal(contrastPreferences.borderAlpha, '100%', `${theme} ${mode} increases border contrast`);
				assert.equal(contrastPreferences.focusWidth, '3px', `${theme} ${mode} increases focus-ring width`);
				assert.equal(
					contrastPreferences.controlBorder,
					contrastPreferences.onBackground,
					`${theme} ${mode} strengthens control borders`,
				);
			}
			if (theme === 'rui-default') {
				const border = await measureContrast(increasedContrast, css, 'light', [['border', 'background']]);
				assert.ok(border[0].ratio >= 3, `increased contrast border has ${border[0].ratio}:1 contrast`);
			}
		}
		await increasedContrast.close();

		const css = await readThemeCss('rui-default');
		const reducedMotion = await browser.newPage({ reducedMotion: 'reduce' });
		await reducedMotion.setContent(`<style>${css}</style><button>Continue</button>`);
		const duration = await reducedMotion.evaluate(() =>
			getComputedStyle(document.documentElement).getPropertyValue('--duration-normal').trim(),
		);
		assert.equal(duration, '0ms');
		await reducedMotion.close();

		const forcedColors = await browser.newPage({ forcedColors: 'active' });
		await forcedColors.setContent(`<style>${css}</style><button>Continue</button>`);
		await forcedColors.keyboard.press('Tab');
		const focus = await forcedColors.evaluate(() => {
			const button = document.querySelector('button');
			const style = getComputedStyle(button);
			return {
				forced: matchMedia('(forced-colors: active)').matches,
				outlineStyle: style.outlineStyle,
				outlineWidth: style.outlineWidth,
				outlineOffset: style.outlineOffset,
			};
		});
		assert.equal(focus.forced, true);
		assert.equal(focus.outlineStyle, 'solid');
		assert.equal(focus.outlineWidth, '3px');
		assert.equal(focus.outlineOffset, '2px');
	} finally {
		await browser.close();
	}
});

test('increased contrast strengthens semantic borders across all themes', async () => {
	const browser = await chromium.launch({ headless: true });
	try {
		const standardContrast = await browser.newPage();
		const increasedContrast = await browser.newPage();
		await increasedContrast.emulateMedia({ contrast: 'more' });
		for (const theme of ['rui-default', ...optionalThemes]) {
			const css = await readThemeCss(theme);
			for (const mode of ['light', 'dark']) {
				const standard = await measureBorderContrast(standardContrast, css, mode);
				const increased = await measureBorderContrast(increasedContrast, css, mode);
				assert.ok(
					hasVisibleContrastingBoundary(increased),
					`${theme} ${mode} increased-contrast control has a visible boundary on all border sides or at least two contrasting shadow edges (${increased.ratio}:1 strongest)`,
				);
				if (theme !== 'high-contrast') {
					assert.ok(
						increased.ratio > standard.ratio || (standard.ratio >= 7 && increased.ratio >= standard.ratio),
						`${theme} ${mode} increased-contrast border improves on ${standard.ratio}:1 normal contrast`,
					);
				}
			}
		}
	} finally {
		await browser.close();
	}
});

test('classic boxed tabs scroll horizontally without widening the page', async () => {
	const browser = await chromium.launch({ headless: true });
	try {
		const page = await browser.newPage({ viewport: { width: 375, height: 760 } });
		const tabsCss = await readFile(tabsCssPath, 'utf8');
		const tailwindCss = await readFile(tailwindCssPath, 'utf8');
		const markup = `
			<main>
				<rui-tabs variant="boxed">
					<div class="rui-tabs__list" role="tablist">
						${Array.from({ length: 8 }, (_, index) => `<button class="rui-tabs__tab" role="tab" aria-selected="${index === 0}">Window ${index + 1}</button>`).join('')}
					</div>
					<div class="rui-tabs__panel" role="tabpanel">Classic tab page.</div>
				</rui-tabs>
			</main>
		`;
		for (const theme of ['windows95', 'macos-classic']) {
			const css = await readThemeCss(theme);
			await page.setContent(`<style>${tailwindCss}\n${css}\n${tabsCss}</style>${markup}`);
			const layout = await page.evaluate(() => {
				const list = document.querySelector('.rui-tabs__list');
				return {
					listClientWidth: list.clientWidth,
					listScrollWidth: list.scrollWidth,
					overflowX: getComputedStyle(list).overflowX,
					tabsClientWidth: list.closest('rui-tabs').clientWidth,
					tabsScrollWidth: list.closest('rui-tabs').scrollWidth,
					pageScrollWidth: document.documentElement.scrollWidth,
				};
			});
			assert.equal(layout.overflowX, 'auto', `${theme} keeps the tab row horizontally scrollable`);
			assert.ok(
				layout.listScrollWidth > layout.listClientWidth,
				`${theme} tab labels exceed the narrow viewport`,
			);
			assert.ok(
				layout.pageScrollWidth <= 375,
				`${theme} tab overflow stays inside the page: ${JSON.stringify(layout)}`,
			);
		}
	} finally {
		await browser.close();
	}
});

test('Vercel keeps selected listbox contrast when its theme CSS loads last', async () => {
	const browser = await chromium.launch({ headless: true });
	try {
		const page = await browser.newPage();
		const tailwindCss = await readFile(tailwindCssPath, 'utf8');
		const listboxCss = await readFile(listboxCssPath, 'utf8');
		const css = await readThemeCss('vercel');
		for (const mode of ['light', 'dark']) {
			await page.setContent(`
				<style>${tailwindCss}\n${listboxCss}\n${css}</style>
				<div class="rui-listbox" role="listbox" aria-label="Vercel theme">
					<div class="rui-listbox__option" role="option" aria-selected="true">Selected option</div>
				</div>
			`);
			await page.evaluate((selectedMode) => {
				document.documentElement.classList.toggle('dark', selectedMode === 'dark');
			}, mode);
			await page.locator('.rui-listbox__option').hover();
			const contrast = await page.locator('.rui-listbox__option').evaluate((element) => {
				const style = getComputedStyle(element);
				const canvas = document.createElement('canvas');
				canvas.width = 1;
				canvas.height = 1;
				const context = canvas.getContext('2d');
				const luminance = (color) => {
					context.fillStyle = color;
					context.fillRect(0, 0, 1, 1);
					const [red, green, blue] = Array.from(
						context.getImageData(0, 0, 1, 1).data.slice(0, 3),
						(value) => value / 255,
					);
					const linear = (value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
					const [r, g, b] = [red, green, blue].map(linear);
					return 0.2126 * r + 0.7152 * g + 0.0722 * b;
				};
				const foreground = luminance(style.color);
				const background = luminance(style.backgroundColor);
				return Number(
					((Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05)).toFixed(2),
				);
			});
			assert.ok(contrast >= 4.5, `Vercel ${mode} selected option hover has ${contrast}:1 contrast`);
		}
	} finally {
		await browser.close();
	}
});

test('a palette switches its colors on color-scheme, whatever marks dark mode', async () => {
	const css = await readThemeCss('github');
	const browser = await chromium.launch({ headless: true });
	try {
		const page = await browser.newPage({ colorScheme: 'light' });
		await page.setContent(`<style>${css}</style><div id="outer"><div id="inner"></div></div>`);
		const resolve = ({ className = '', style = '', nested = '' }) =>
			page.evaluate(
				({ className, style, nested }) => {
					const root = document.documentElement;
					root.className = className;
					root.style.cssText = style;
					const inner = document.querySelector('#inner');
					inner.style.cssText = nested;
					const target = nested ? inner : document.querySelector('#outer');
					target.style.cssText +=
						';color: var(--primary); background-color: var(--surface); border-color: var(--border);';
					const resolved = getComputedStyle(target);
					return [resolved.color, resolved.backgroundColor, resolved.borderColor].join(' | ');
				},
				{ className, style, nested },
			);

		const light = await resolve({ style: 'color-scheme: light' });
		const dark = await resolve({ style: 'color-scheme: dark' });
		assert.notEqual(light, dark, 'the palette has distinct light and dark values');
		assert.equal(await resolve({ className: 'dark' }), dark, '.dark selects the dark values');
		assert.equal(await resolve({ className: 'dark', nested: 'color-scheme: light' }), light);
		assert.equal(await resolve({ style: 'color-scheme: dark' }), dark, 'color-scheme alone selects dark');
		assert.equal(await resolve({}), light, 'no marker follows a light system');

		await page.emulateMedia({ colorScheme: 'dark' });
		assert.equal(await resolve({}), dark, 'no marker follows a dark system');
		assert.equal(await resolve({ className: 'light' }), light, '.light pins the light values on a dark system');
	} finally {
		await browser.close();
	}
});

/** The gap, in pixels, a theme leaves before an unchecked thumb and after a checked one, along the inline axis. */
const switchThumbGaps = { github: [0, 0], material: [6, 2], macos: [1, 1] };

test('a switch thumb moves to the inline end in both directions under themes that place it', async () => {
	const browser = await chromium.launch({ headless: true });
	try {
		const page = await browser.newPage();
		const switchCss = await readFile(switchCssPath, 'utf8');
		for (const [theme, [uncheckedGap, checkedGap]] of Object.entries(switchThumbGaps)) {
			const css = await readThemeCss(theme);
			const switchMarkup = (checked) => `
				<label class="rui-switch">
					<input class="rui-switch__input" type="checkbox" role="switch" ${checked ? 'checked' : ''}>
					<span class="rui-switch__track"><span class="rui-switch__thumb"></span></span>
				</label>
			`;
			await page.setContent(`
				<style>${css}\n${switchCss}</style>
				${['ltr', 'rtl'].map((dir) => `<div dir="${dir}">${switchMarkup(false)}${switchMarkup(true)}</div>`).join('')}
			`);
			const gaps = await page.evaluate(() =>
				Array.from(document.querySelectorAll('.rui-switch__track'), (track) => {
					const box = track.getBoundingClientRect();
					const thumb = track.querySelector('.rui-switch__thumb').getBoundingClientRect();
					const paddingLeft = box.left + track.clientLeft;
					const paddingRight = paddingLeft + track.clientWidth;
					return {
						left: Math.round(thumb.left - paddingLeft),
						right: Math.round(paddingRight - thumb.right),
					};
				}),
			);
			assert.deepEqual(
				gaps,
				[
					{ left: uncheckedGap, right: gaps[0].right },
					{ left: gaps[1].left, right: checkedGap },
					{ left: gaps[0].right, right: uncheckedGap },
					{ left: checkedGap, right: gaps[1].left },
				],
				`${theme} places the thumb from the inline start when unchecked and the inline end when checked`,
			);
		}
	} finally {
		await browser.close();
	}
});

test('Mac OS Classic disclosure triangles turn down from the inline end in both directions', async () => {
	const browser = await chromium.launch({ headless: true });
	try {
		const page = await browser.newPage();
		const css = await readThemeCss('macos-classic');
		const componentCss = (
			await Promise.all(
				[disclosureCssPath, detailsCssPath, treegridCssPath].map((file) => readFile(file, 'utf8')),
			)
		).join('\n');
		const markup = (dir) => `
			<div dir="${dir}">
				<button class="rui-disclosure__trigger" aria-expanded="true">
					<span class="rui-disclosure__icon rui-disclosure__icon--chevron"></span>
				</button>
				<details class="rui-disclosure rui-disclosure--native" open>
					<summary class="rui-disclosure__trigger">
						<span class="rui-disclosure__icon rui-disclosure__icon--chevron"></span>
					</summary>
				</details>
				<div class="rui-treegrid__row" aria-expanded="true"><div class="rui-treegrid__cell">Folder</div></div>
			</div>
		`;
		await page.setContent(`<style>${css}\n${componentCss}</style>${markup('ltr')}${markup('rtl')}`);
		const turns = await page.evaluate(() =>
			Array.from(document.querySelectorAll('[dir]'), (section) => {
				const sine = (transform) => Math.round(new DOMMatrix(transform).b);
				return {
					disclosure: sine(
						getComputedStyle(section.querySelector('.rui-disclosure__icon--chevron')).transform,
					),
					native: sine(
						getComputedStyle(section.querySelector('details .rui-disclosure__icon--chevron')).transform,
					),
					treegrid: sine(
						getComputedStyle(section.querySelector('.rui-treegrid__cell'), '::before').transform,
					),
				};
			}),
		);
		assert.deepEqual(turns, [
			{ disclosure: 1, native: 1, treegrid: 1 },
			{ disclosure: -1, native: -1, treegrid: -1 },
		]);
	} finally {
		await browser.close();
	}
});
