import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const componentsDirectory = join(import.meta.dirname, '..');

const PHYSICAL_PROPERTY =
	/^(?:left|right|(?:margin|padding|scroll-margin|scroll-padding)-(?:left|right)|border-(?:left|right)(?:-(?:width|style|color))?|border-(?:top|bottom)-(?:left|right)-radius)$/;
const PHYSICAL_VALUE_PROPERTY = /^(?:text-align|float|clear)$/;
const PHYSICAL_VALUE = /^(?:left|right)\b/;
const PHYSICAL_UTILITY =
	/^-?(?:left|right|[mp][lr]|scroll-[mp][lr]|border-[lr]|rounded-(?:[lr]|tl|tr|bl|br))(?:-|$)|^(?:text|float|clear)-(?:left|right)$/;

function isPhysicalDeclaration(property: string, value: string): boolean {
	return PHYSICAL_PROPERTY.test(property) || (PHYSICAL_VALUE_PROPERTY.test(property) && PHYSICAL_VALUE.test(value));
}

/**
 * The physical inline declarations and Tailwind utilities in a stylesheet, as `property: value` or the utility name.
 *
 * @remarks A physical inline property does not mirror in a right-to-left layout, so component CSS uses the logical
 * one (`margin-inline-start`, `inset-inline-end`, `ms-`, `end-`, `text-start`). Custom properties are not read, so a
 * physical value kept for a computed transform origin passes. Comments are stripped first. A utility is read after
 * its variants and without a leading or trailing `!`; an arbitrary property such as `[padding-left:1rem]` is read as
 * the declaration it emits.
 */
function physicalInlineUsage(css: string): string[] {
	const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
	const found: string[] = [];
	for (const [, property, value] of source.matchAll(/(?:^|[{;}])\s*([a-z-]+)\s*:\s*([^;{}]+)/g)) {
		const trimmed = value.trim();
		if (isPhysicalDeclaration(property, trimmed)) found.push(`${property}: ${trimmed}`);
	}
	for (const [, utilities] of source.matchAll(/@apply\s+([^;]+);/g)) {
		for (const token of utilities.split(/\s+/)) {
			const arbitrary = token.match(/(?:^|:)!?\[([a-z-]+):(.*)\]!?$/);
			if (arbitrary) {
				if (isPhysicalDeclaration(arbitrary[1], arbitrary[2])) found.push(token);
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

function componentStylesheets(directory: string): string[] {
	return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) return componentStylesheets(path);
		return entry.name.endsWith('.css') ? [path] : [];
	});
}

describe('component stylesheets in a right-to-left layout', () => {
	it('use logical inline properties only', () => {
		const offenders = componentStylesheets(componentsDirectory).flatMap((path) =>
			physicalInlineUsage(readFileSync(path, 'utf8')).map(
				(usage) => `${relative(componentsDirectory, path)}: ${usage}`,
			),
		);

		expect(offenders).toEqual([]);
	});

	it('fails on a fixture with margin-left, a physical utility or a physical text alignment', () => {
		const fixture = `
			.rui-fixture {
				margin-left: var(--space-1);
				@apply pr-2 md:border-l rounded-tr-control left-[-13px];
				text-align: right;
			}
		`;

		expect(physicalInlineUsage(fixture)).toEqual([
			'margin-left: var(--space-1)',
			'text-align: right',
			'pr-2',
			'md:border-l',
			'rounded-tr-control',
			'left-[-13px]',
		]);
	});

	it('reads an important utility and an arbitrary property', () => {
		const fixture = `.rui-fixture { @apply text-left! !pl-2 [padding-left:theme(spacing[2.5])] md:[text-align:right] [padding-inline:1rem]; }`;

		expect(physicalInlineUsage(fixture)).toEqual([
			'text-left!',
			'!pl-2',
			'[padding-left:theme(spacing[2.5])]',
			'md:[text-align:right]',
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
				@apply ms-2 pe-3 border-s rounded-e-control start-1/2 px-2 inset-x-0 text-start translate-x-0 rounded-lg place-items-center;
			}
		`;

		expect(physicalInlineUsage(fixture)).toEqual([]);
	});
});
