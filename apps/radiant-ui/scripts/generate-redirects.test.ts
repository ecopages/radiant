import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { MOVED_DOCS_PATHS } from '../src/lib/docs/moved-docs-paths';
import { generateRedirects, legacyMarkdownPaths, readDocsSlugs, renderRedirects } from './generate-redirects';

async function listDocsPaths(): Promise<Set<string>> {
	return new Set((await readDocsSlugs()).map((slug) => `/docs/${slug}`));
}

describe('moved docs paths', () => {
	test('every old path redirects to an existing page', async () => {
		const pages = await listDocsPaths();
		const missing = Object.entries(MOVED_DOCS_PATHS).filter(([, to]) => !pages.has(to));
		expect(missing).toEqual([]);
	});

	test('no old path is still a page', async () => {
		const pages = await listDocsPaths();
		expect(Object.keys(MOVED_DOCS_PATHS).filter((from) => pages.has(from))).toEqual([]);
	});

	test('every page sits in a section folder', async () => {
		const slugs = await readDocsSlugs();
		expect(slugs.filter((slug) => slug.split('/').length !== 2)).toEqual([]);
	});
});

describe('legacyMarkdownPaths', () => {
	test('sends each old export to the Markdown twin, under the slug the page had before it moved', () => {
		expect(
			legacyMarkdownPaths(['feedback/alert', 'controllers/copy'], { '/docs/alert': '/docs/feedback/alert' }),
		).toEqual([
			['/docs-llm/feedback/alert.md', '/docs/feedback/alert.md'],
			['/llms-content/alert.txt', '/docs/feedback/alert.md'],
			['/docs-llm/controllers/copy.md', '/docs/controllers/copy.md'],
			['/llms-content/controllers/copy.txt', '/docs/controllers/copy.md'],
		]);
	});
});

describe('renderRedirects', () => {
	test('writes a permanent rule for each old path with and without a trailing slash, then the old exports', () => {
		expect(renderRedirects(['section/old'], { '/docs/old': '/docs/section/old' })).toBe(
			[
				'/docs/old /docs/section/old 301',
				'/docs/old/ /docs/section/old 301',
				'/docs-llm/section/old.md /docs/section/old.md 301',
				'/llms-content/old.txt /docs/section/old.md 301',
				'',
			].join('\n'),
		);
	});

	test('generateRedirects writes _redirects into the output directory', async () => {
		const outputRoot = await mkdtemp(join(tmpdir(), 'docs-redirects-'));
		try {
			await generateRedirects(outputRoot);
			const slugs = await readDocsSlugs();
			const lines = (await readFile(join(outputRoot, '_redirects'), 'utf8')).trim().split('\n');
			expect(lines).toHaveLength(Object.keys(MOVED_DOCS_PATHS).length * 2 + slugs.length * 2);
		} finally {
			await rm(outputRoot, { recursive: true, force: true });
		}
	});
});
