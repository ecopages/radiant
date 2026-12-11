import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { MOVED_DOCS_PATHS } from '../src/lib/docs/moved-docs-paths';
import { generateRedirects, legacyMarkdownPaths, readDocsContentSlugs, renderRedirects } from './generate-redirects';

/** The Site Paths the content serves: `/docs/<section>/<page>` and `/docs/<section>`. */
async function listDocsPaths(): Promise<Set<string>> {
	const { docs, sections } = await readDocsContentSlugs();
	return new Set([...docs, ...sections].map((slug) => `/docs/${slug}`));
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

	test('every docs page sits in a section folder, and section landing pages at the section URL', async () => {
		const { docs, sections } = await readDocsContentSlugs();
		expect(docs.filter((slug) => slug.split('/').length !== 2)).toEqual([]);
		expect(sections).toEqual(['context', 'decorators']);
	});
});

describe('legacyMarkdownPaths', () => {
	test('sends each old export to the Markdown twin, under the slug the page had before it moved', () => {
		expect(
			legacyMarkdownPaths(
				{ docs: ['signals/signals-overview'], sections: ['decorators'] },
				{
					'/docs/packages/signals-overview': '/docs/signals/signals-overview',
					'/docs/decorators/index': '/docs/decorators',
				},
			),
		).toEqual([
			['/docs-llm/signals/signals-overview.md', '/docs/signals/signals-overview.md'],
			['/llms-content/packages/signals-overview.txt', '/docs/signals/signals-overview.md'],
			['/docs-llm/decorators/index.md', '/docs/decorators.md'],
			['/llms-content/decorators/index.txt', '/docs/decorators.md'],
		]);
	});
});

describe('renderRedirects', () => {
	test('writes a permanent rule for each old path with and without a trailing slash, then the old exports', () => {
		expect(renderRedirects({ docs: ['section/old'], sections: [] }, { '/docs/old': '/docs/section/old' })).toBe(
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
			const { docs, sections } = await readDocsContentSlugs();
			const lines = (await readFile(join(outputRoot, '_redirects'), 'utf8')).trim().split('\n');
			expect(lines).toHaveLength(Object.keys(MOVED_DOCS_PATHS).length * 2 + (docs.length + sections.length) * 2);
		} finally {
			await rm(outputRoot, { recursive: true, force: true });
		}
	});
});
