import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const packagesDirectory = join(import.meta.dirname, '../../../..');

/** The stylesheet roots the guard reads: radiant-ui's components and the optional themes that restyle them. */
const stylesheetRoots = [
	join(packagesDirectory, 'radiant-ui/src/components'),
	join(packagesDirectory, 'radiant-themes/src'),
];

const PHYSICAL_PROPERTY =
	/^(?:left|right|(?:margin|padding|scroll-margin|scroll-padding)-(?:left|right)|border-(?:left|right)(?:-(?:width|style|color))?|border-(?:top|bottom)-(?:left|right)-radius)$/;
const PHYSICAL_VALUE_PROPERTY = /^(?:text-align|float|clear)$/;
const PHYSICAL_VALUE = /^(?:left|right)\b/;
/**
 * The spacing shorthands whose four-value form sets the right and left sides.
 *
 * @remarks Border colours and widths are left out: a classic bevel lit from the top left keeps its light and dark
 * edges physical, as its inset `box-shadow` does.
 */
const SPACING_SHORTHAND = /^(?:margin|padding|scroll-margin|scroll-padding|inset)$/;
const PHYSICAL_UTILITY =
	/^-?(?:left|right|[mp][lr]|scroll-[mp][lr]|border-[lr]|rounded-(?:[lr]|tl|tr|bl|br))(?:-|$)|^(?:text|float|clear)-(?:left|right)$/;

/**
 * A rule for a part of a horizontal WebKit scrollbar, such as `::-webkit-scrollbar-thumb:horizontal`.
 *
 * @remarks Chromium lays out a horizontal scrollbar physically in a right-to-left element: its buttons stay at the
 * right end and only the thumb's position mirrors, so the borders that bevel those parts stay physical. A vertical
 * scrollbar moves to the left side, so its rules are read.
 */
const HORIZONTAL_SCROLLBAR_RULE = /[^{};]*::-webkit-scrollbar[^{};]*:horizontal[^{};]*\{[^{}]*\}/g;

/** The space-separated values of a declaration, keeping a function such as `calc(1px - var(--gap))` whole. */
function topLevelValues(value: string): string[] {
	const values: string[] = [];
	let depth = 0;
	let current = '';
	for (const character of value) {
		if (character === '(') depth += 1;
		if (character === ')') depth -= 1;
		if (depth === 0 && /\s/.test(character)) {
			if (current) values.push(current);
			current = '';
		} else {
			current += character;
		}
	}
	if (current) values.push(current);
	return values;
}

/** Whether a spacing shorthand such as `padding: 0 2rem 0 0.25rem` gives the right and left sides different values. */
function isAsymmetricInlineShorthand(property: string, value: string): boolean {
	if (!SPACING_SHORTHAND.test(property)) return false;
	const values = topLevelValues(value.replace(/\s*!important$/, ''));
	return values.length === 4 && values[1] !== values[3];
}

function isPhysicalDeclaration(property: string, value: string): boolean {
	return (
		PHYSICAL_PROPERTY.test(property) ||
		(PHYSICAL_VALUE_PROPERTY.test(property) && PHYSICAL_VALUE.test(value)) ||
		isAsymmetricInlineShorthand(property, value)
	);
}

/**
 * The physical inline declarations and Tailwind utilities in a stylesheet, as `property: value` or the utility name.
 *
 * @remarks A physical inline property does not mirror in a right-to-left layout, so component CSS uses the logical
 * one (`margin-inline-start`, `inset-inline-end`, `ms-`, `end-`, `text-start`). Custom properties are not read, so a
 * physical value kept for a computed transform origin passes. A four-value spacing shorthand with different right
 * and left values counts, since it is `padding-right` and `padding-left` in one declaration. Comments and the rules of a
 * horizontal scrollbar (`HORIZONTAL_SCROLLBAR_RULE`) are stripped first. A utility is read after its variants and
 * without a leading or trailing `!`; an arbitrary property such as `[padding-left:1rem]` is read as the declaration
 * it emits.
 */
function physicalInlineUsage(css: string): string[] {
	const source = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(HORIZONTAL_SCROLLBAR_RULE, '');
	const found: string[] = [];
	for (const [, property, value] of source.matchAll(/(?:^|[{;}])\s*([a-z-]+)\s*:\s*([^;{}]+)/g)) {
		const trimmed = value.trim();
		if (isPhysicalDeclaration(property, trimmed)) found.push(`${property}: ${trimmed}`);
	}
	for (const [, utilities] of source.matchAll(/@apply\s+([^;]+);/g)) {
		for (const token of utilities.split(/\s+/)) {
			const arbitrary = token.match(/(?:^|:)!?\[([a-z-]+):(.*)\]!?$/);
			if (arbitrary) {
				if (isPhysicalDeclaration(arbitrary[1], arbitrary[2].replaceAll('_', ' '))) found.push(token);
				continue;
			}
			const utility = token
				.replace(/\[[^\]]*\]/g, '[]')
				.split(':')
				.at(-1)!
				.replace(/^!|!$/g, '');
			if (PHYSICAL_UTILITY.test(utility)) found.push(token);
		}
	}
	return found;
}

function stylesheets(directory: string): string[] {
	return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) return stylesheets(path);
		return entry.name.endsWith('.css') ? [path] : [];
	});
}

describe('component and theme stylesheets in a right-to-left layout', () => {
	it.each(stylesheetRoots.map((root) => [relative(packagesDirectory, root), root]))(
		'use logical inline properties only under %s',
		(_, root) => {
			const offenders = stylesheets(root).flatMap((path) =>
				physicalInlineUsage(readFileSync(path, 'utf8')).map(
					(usage) => `${relative(packagesDirectory, path)}: ${usage}`,
				),
			);

			expect(offenders).toEqual([]);
		},
	);

	it('fails on a fixture with margin-left, a physical utility, a physical text alignment or an uneven shorthand', () => {
		const fixture = `
			.rui-fixture {
				margin-left: var(--space-1);
				@apply pr-2 md:border-l rounded-tr-control left-[-13px];
				text-align: right;
				padding: 0.1875rem 2rem 0.1875rem calc(1px + var(--space-1));
				margin: 0 1px 0 2px !important;
			}
		`;

		expect(physicalInlineUsage(fixture)).toEqual([
			'margin-left: var(--space-1)',
			'text-align: right',
			'padding: 0.1875rem 2rem 0.1875rem calc(1px + var(--space-1))',
			'margin: 0 1px 0 2px !important',
			'pr-2',
			'md:border-l',
			'rounded-tr-control',
			'left-[-13px]',
		]);
	});

	it('reads an important utility and an arbitrary property', () => {
		const fixture = `.rui-fixture { @apply text-left! !pl-2 [padding-left:theme(spacing[2.5])] md:[text-align:right] [padding-inline:1rem] [padding:0_2rem_0_1rem] [margin:0_1rem]; }`;

		expect(physicalInlineUsage(fixture)).toEqual([
			'text-left!',
			'!pl-2',
			'[padding-left:theme(spacing[2.5])]',
			'md:[text-align:right]',
			'[padding:0_2rem_0_1rem]',
		]);
	});

	it('reads a declaration that follows a nested rule', () => {
		const fixture = `
			.rui-fixture {
				&::before {
					color: red;
				}
				padding-right: 4px;
			}
		`;

		expect(physicalInlineUsage(fixture)).toEqual(['padding-right: 4px']);
	});

	it('passes logical properties, symmetric utilities and custom properties', () => {
		const fixture = `
			.rui-fixture:hover {
				margin-inline-start: var(--space-1);
				inset-inline-end: 0;
				--floating-ox: left;
				transition: inset-inline-start 150ms;
				margin: calc(3px - var(--space-1)) var(--space-2) 0 var(--space-2);
				padding: 0 1rem 2px;
				border-color: white gray gray white;
				@apply ms-2 pe-3 border-s rounded-e-control start-1/2 px-2 inset-x-0 text-start translate-x-0 rounded-lg place-items-center;
			}
		`;

		expect(physicalInlineUsage(fixture)).toEqual([]);
	});

	it('skips the parts of a horizontal scrollbar and reads a vertical one', () => {
		const fixture = `
			:root::-webkit-scrollbar-button:end:horizontal,
			:root *::-webkit-scrollbar-button:end:horizontal {
				border-right: 1px solid black;
			}
			:root *::-webkit-scrollbar-thumb:vertical {
				border-left: 1px solid black;
			}
		`;

		expect(physicalInlineUsage(fixture)).toEqual(['border-left: 1px solid black']);
	});
});
