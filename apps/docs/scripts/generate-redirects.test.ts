import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { describe, expect, test } from 'vitest';
import { MOVED_DOCS_PATHS } from '../src/lib/docs/moved-docs-paths';
import { generateRedirects, renderRedirects } from './generate-redirects';

/** The pages a redirect can point at: docs page slugs (`<section>/<page>`) and section landing page slugs. */
type DocsContentSlugs = {
	docs: readonly string[];
	sections: readonly string[];
};

/** The slugs of the `.mdx` files under `directory`, as paths relative to it without the extension. */
async function listContentSlugs(directory: string): Promise<string[]> {
	const entries = await readdir(directory, { recursive: true, withFileTypes: true });
	return entries
		.filter((entry) => entry.isFile() && entry.name.endsWith('.mdx'))
		.map((entry) => relative(directory, join(entry.parentPath, entry.name)).replace(/\.mdx$/, ''))
		.sort();
}

/** Reads the slugs of the docs collection and of the section landing pages. */
async function readDocsContentSlugs(
	contentRoot = join(import.meta.dirname, '..', 'src/content'),
): Promise<DocsContentSlugs> {
	return {
		docs: await listContentSlugs(join(contentRoot, 'docs')),
		sections: await listContentSlugs(join(contentRoot, 'sections')),
	};
}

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

describe('renderRedirects', () => {
	test('writes a permanent rule for each old path with and without a trailing slash', () => {
		expect(renderRedirects({ '/docs/old': '/docs/section/old' })).toBe(
			'/docs/old /docs/section/old 301\n/docs/old/ /docs/section/old 301\n',
		);
	});

	test('generateRedirects writes _redirects into the output directory', async () => {
		const outputRoot = await mkdtemp(join(tmpdir(), 'docs-redirects-'));
		try {
			await generateRedirects(outputRoot);
			const lines = (await readFile(join(outputRoot, '_redirects'), 'utf8')).trim().split('\n');
			expect(lines).toHaveLength(Object.keys(MOVED_DOCS_PATHS).length * 2);
		} finally {
			await rm(outputRoot, { recursive: true, force: true });
		}
	});
});
