import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { CONTACT_EMAIL, RADIANT_GITHUB } from '../src/lib/docs/site-meta';

const client = join(import.meta.dirname, '..', 'dist', 'client');

const read = (file: string): string => readFileSync(join(client, file), 'utf8');

function jsonLdBlocks(html: string): Record<string, unknown>[] {
	return [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(
		(match) => JSON.parse(match[1]!) as Record<string, unknown>,
	);
}

function visibleText(html: string): string {
	const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
	return main
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

/**
 * Checks the files of a built site, so it reads `dist/client`.
 *
 * @remarks
 * CI builds the docs app before it runs this package's tests, so a missing build fails the suite there. Locally,
 * run `pnpm build` first: without a build the suite is skipped.
 */
describe.skipIf(!process.env.CI && !existsSync(join(client, 'index.html')))('built site', () => {
	describe.each(['about', 'contact', 'privacy'])('/%s/', (name) => {
		const html = () => read(`${name}/index.html`);

		test('is a page with a heading and more than 500 characters of prose', () => {
			expect(html()).toMatch(/<h1[^>]*>/);
			expect(visibleText(html()).length).toBeGreaterThan(500);
		});

		test('is canonical at its own URL', () => {
			expect(html()).toContain(`<link rel="canonical" href="https://radiant-ui.ecopages.app/${name}/"`);
		});

		test('is in the sitemap', () => {
			expect(read('sitemap.xml')).toContain(`https://radiant-ui.ecopages.app/${name}/`);
		});
	});

	test('the homepage describes the Organization, with its email and repository, and no address or telephone', () => {
		const organization = jsonLdBlocks(read('index.html')).find((block) => block['@type'] === 'Organization');
		expect(organization).toEqual({
			'@context': 'https://schema.org',
			'@type': 'Organization',
			name: 'Radiant UI',
			url: 'https://radiant-ui.ecopages.app/',
			logo: 'https://radiant-ui.ecopages.app/favicon/apple-touch-icon.png',
			email: CONTACT_EMAIL,
			sameAs: [RADIANT_GITHUB],
		});
	});

	test('every page links the trust pages in its footer and the privacy policy in its head', () => {
		for (const file of ['index.html', 'docs/getting-started/introduction/index.html', 'about/index.html']) {
			const html = read(file);
			expect(html).toContain('rel="privacy-policy"');
			for (const name of ['about', 'contact', 'privacy']) {
				expect(html).toContain(`href="/${name}/"`);
			}
		}
	});

	test('the analytics tag leaves out the query string, which carries the theme and colour-scheme choices', () => {
		const tag = read('index.html').match(/<script[^>]*data-website-id[^>]*>/)?.[0];
		expect(tag).toContain('data-exclude-search="true"');
	});
});
