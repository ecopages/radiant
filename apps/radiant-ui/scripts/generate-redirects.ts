import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { MOVED_DOCS_PATHS } from '../src/lib/docs/moved-docs-paths';

const appRoot = join(import.meta.dirname, '..');
const publicRoot = join(appRoot, 'src/public');

/** The page slugs (`<section>/<page>`) of the `.mdx` files under `contentRoot`, sorted. */
export async function readDocsSlugs(contentRoot = join(appRoot, 'src/content/components')): Promise<string[]> {
	const entries = await readdir(contentRoot, { recursive: true, withFileTypes: true });
	return entries
		.filter((entry) => entry.isFile() && entry.name.endsWith('.mdx'))
		.map((entry) => relative(contentRoot, join(entry.parentPath, entry.name)).replace(/\.mdx$/, ''))
		.sort();
}

/**
 * The Markdown exports the site served before its pages had Markdown twins, as old path to the twin that replaced
 * it: `/docs-llm/<section>/<page>.md`, and the older `/llms-content/<slug>.txt`, which kept the slug a page had
 * before it moved (from `movedPaths`).
 */
export function legacyMarkdownPaths(
	slugs: readonly string[],
	movedPaths: Readonly<Record<string, string>> = MOVED_DOCS_PATHS,
): [from: string, to: string][] {
	const oldPathByPath = new Map(Object.entries(movedPaths).map(([from, to]) => [to, from]));
	return slugs.flatMap((slug): [string, string][] => {
		const path = `/docs/${slug}`;
		const legacySlug = (oldPathByPath.get(path) ?? path).slice('/docs/'.length);
		return [
			[`/docs-llm/${slug}.md`, `${path}.md`],
			[`/llms-content/${legacySlug}.txt`, `${path}.md`],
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
	slugs: readonly string[],
	movedPaths: Readonly<Record<string, string>> = MOVED_DOCS_PATHS,
): string {
	const lines = [
		...Object.entries(movedPaths).flatMap(([from, to]) => [`${from} ${to} 301`, `${from}/ ${to} 301`]),
		...legacyMarkdownPaths(slugs, movedPaths).map(([from, to]) => `${from} ${to} 301`),
	];
	return `${lines.join('\n')}\n`;
}

/** Writes `_redirects` into the public directory, which the build copies to the deploy root. */
export async function generateRedirects(outputRoot = publicRoot): Promise<void> {
	await mkdir(outputRoot, { recursive: true });
	await writeFile(join(outputRoot, '_redirects'), renderRedirects(await readDocsSlugs()), 'utf8');
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
	await generateRedirects();
	console.log(`[redirects] Generated ${join(publicRoot, '_redirects')}`);
}
