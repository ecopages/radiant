import { afterAll, describe, expect, it } from 'vitest';
import { applyDesignTokens, THEME_PACKS } from '@sb/apply-design-tokens';
import './tailwind.css';
import '../components/ui/calendar/calendar.css';
import '../components/ui/checkbox/checkbox.css';
import '../components/ui/date-field/date-field.css';
import '../components/ui/date-input/date-input.css';
import '../components/ui/listbox/listbox.css';
import '../components/ui/pagination/pagination.css';
import '../components/ui/radio-group/radio-group.css';
import '../components/ui/toc/toc.css';

const MUTED_TEXT = [
	['toc link', '<nav class="rui-toc"><a class="rui-toc__link" data-probe>Intro</a></nav>'],
	['pagination page position', '<span class="rui-pagination__status-label" data-probe>1 / 9</span>'],
	[
		'calendar day of a neighbouring month',
		'<div class="rui-calendar"><button class="rui-calendar__day" data-outside="true" data-probe>30</button></div>',
	],
	[
		'date segment placeholder of a date input',
		'<rui-date-input><div class="rui-date-input"><span class="rui-date-input__segment rui-date-input__segment--placeholder" data-probe>dd</span></div></rui-date-input>',
	],
	[
		'date segment placeholder of a date field',
		'<div class="rui-date-field__group"><rui-date-input data-date-field-input><div class="rui-date-input"><span class="rui-date-input__segment rui-date-input__segment--placeholder" data-probe>dd</span></div></rui-date-input></div>',
	],
	[
		'radio description',
		'<label class="rui-radio"><span class="rui-radio__description" data-probe>Text</span></label>',
	],
	[
		'checkbox description',
		'<label class="rui-checkbox"><span class="rui-checkbox__description" data-probe>Text</span></label>',
	],
	...['', 'data-active="true"', 'aria-selected="true"'].map(
		(state) =>
			[
				`listbox option description ${state}`,
				`<div class="rui-listbox"><div class="rui-listbox__option" role="option" ${state}><span class="rui-listbox__option-description" data-probe>Text</span></div></div>`,
			] as const,
	),
] as const;

const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;

/** WCAG relative luminance of the pixel on the canvas, which resolves any CSS colour syntax to sRGB. */
function luminance(): number {
	const [r, g, b] = Array.from(context.getImageData(0, 0, 1, 1).data).map((channel) => {
		const value = channel / 255;
		return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function paint(color: string, alpha = 1): void {
	context.globalAlpha = alpha;
	context.fillStyle = color;
	context.fillRect(0, 0, 1, 1);
}

/**
 * The contrast of the text of `probe` against what is behind it: the page background and every background between,
 * with the `opacity` of the text's ancestors applied to the text.
 */
function contrast(probe: HTMLElement): number {
	const chain: HTMLElement[] = [];
	for (let node: HTMLElement | null = probe; node; node = node.parentElement) chain.unshift(node);
	paint(getComputedStyle(document.body).backgroundColor);
	let opacity = 1;
	for (const node of chain) {
		const style = getComputedStyle(node);
		opacity *= Number(style.opacity);
		paint(style.backgroundColor, opacity);
	}
	const behind = luminance();
	paint(getComputedStyle(probe).color, opacity);
	const text = luminance();
	return (Math.max(text, behind) + 0.05) / (Math.min(text, behind) + 0.05);
}

afterAll(() => {
	document.body.innerHTML = '';
	applyDesignTokens({});
});

describe.each(THEME_PACKS)('muted text of the %s theme', (ruiTheme) => {
	it.each(['light', 'dark'])('meets 4.5:1 on the default background in %s mode', (ruiColorMode) => {
		applyDesignTokens({ ruiTheme, ruiColorMode });
		const ratios = MUTED_TEXT.map(([name, markup]) => {
			document.body.innerHTML = markup;
			return [name, Math.floor(contrast(document.querySelector<HTMLElement>('[data-probe]')!) * 100) / 100];
		});

		expect(ratios.filter(([, ratio]) => (ratio as number) < 4.5)).toEqual([]);
	});
});

it('paints the description of a selected option as its label, disabled or not', () => {
	applyDesignTokens({});
	document.body.innerHTML = ['false', 'true']
		.map(
			(disabled) =>
				`<div class="rui-listbox__option" role="option" aria-selected="true" aria-disabled="${disabled}"><span class="rui-listbox__option-description">Text</span></div>`,
		)
		.join('');

	for (const description of document.querySelectorAll('.rui-listbox__option-description')) {
		expect(getComputedStyle(description).color).toBe(getComputedStyle(description.parentElement!).color);
	}
});
