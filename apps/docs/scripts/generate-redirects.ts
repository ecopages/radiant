import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { MOVED_DOCS_PATHS } from '../src/lib/docs/moved-docs-paths';

const appRoot = join(import.meta.dirname, '..');
const publicRoot = join(appRoot, 'src/public');

/** The content the redirects point at: docs page slugs (`<section>/<page>`) and section landing page slugs. */
export type DocsContentSlugs = {
	docs: readonly string[];
	sections: readonly string[];
};

/** The slugs of the `.mdx` files under `directory`, as paths relative to it without the extension. */
export async function listContentSlugs(directory: string): Promise<string[]> {
	const entries = await readdir(directory, { recursive: true, withFileTypes: true });
	return entries
		.filter((entry) => entry.isFile() && entry.name.endsWith('.mdx'))
		.map((entry) => relative(directory, join(entry.parentPath, entry.name)).replace(/\.mdx$/, ''))
		.sort();
}

/** Reads the slugs of the docs collection and of the section landing pages. */
export async function readDocsContentSlugs(contentRoot = join(appRoot, 'src/content')): Promise<DocsContentSlugs> {
	return {
		docs: await listContentSlugs(join(contentRoot, 'docs')),
		sections: await listContentSlugs(join(contentRoot, 'sections')),
	};
}

/**
 * The Markdown exports the site served before its pages had Markdown twins, as old path to the twin that replaced
 * it: `/docs-llm/<section>/<page>.md`, and the older `/llms-content/<slug>.txt`, which kept the slug a page had
 * before it moved (from `movedPaths`). A section landing page was exported as `<section>/index`.
 */
export function legacyMarkdownPaths(
	content: DocsContentSlugs,
	movedPaths: Readonly<Record<string, string>> = MOVED_DOCS_PATHS,
): [from: string, to: string][] {
	const oldPathByPath = new Map(Object.entries(movedPaths).map(([from, to]) => [to, from]));
	const exports = [
		...content.docs.map((slug) => ({ exportSlug: slug, twin: `/docs/${slug}.md`, path: `/docs/${slug}` })),
		...content.sections.map((slug) => ({
			exportSlug: `${slug}/index`,
			twin: `/docs/${slug}.md`,
			path: `/docs/${slug}`,
		})),
	];
	return exports.flatMap(({ exportSlug, twin, path }): [string, string][] => {
		const legacySlug = (oldPathByPath.get(path) ?? path).slice('/docs/'.length);
		return [
			[`/docs-llm/${exportSlug}.md`, twin],
			[`/llms-content/${legacySlug}.txt`, twin],
		];
	});
}

/**
 * Renders Cloudflare Pages `_redirects` rules: one permanent redirect per moved docs page, and one per legacy Markdown
 * export.
 *
 * @remarks
 * Each moved page gets a second rule with a trailing slash, because Pages matches the request path as written and
 * old links exist in both forms. A file export has one form.
 */
export function renderRedirects(
	content: DocsContentSlugs,
	movedPaths: Readonly<Record<string, string>> = MOVED_DOCS_PATHS,
): string {
	const lines = [
		...Object.entries(movedPaths).flatMap(([from, to]) => [`${from} ${to} 301`, `${from}/ ${to} 301`]),
		...legacyMarkdownPaths(content, movedPaths).map(([from, to]) => `${from} ${to} 301`),
	];
	return `${lines.join('\n')}\n`;
}

/** Writes `_redirects` into the public directory, which the build copies to the deploy root. */
export async function generateRedirects(outputRoot = publicRoot): Promise<void> {
	await mkdir(outputRoot, { recursive: true });
	await writeFile(join(outputRoot, '_redirects'), renderRedirects(await readDocsContentSlugs()), 'utf8');
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
	await generateRedirects();
	console.log(`[redirects] Generated ${join(publicRoot, '_redirects')}`);
}
