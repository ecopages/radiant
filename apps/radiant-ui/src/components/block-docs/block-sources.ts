import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { highlightToHtml } from '@ecopages/docs-kit/highlight';
import manifest from '@ecopages/radiant-blocks/style-dependencies' with { type: 'json' };
import type { RadiantCodeTabItem } from '@/components/code-tabs/code-tabs.script';

/**
 * @remarks
 * Resolved from the app root, not from this module: the docs build bundles this file, and `import.meta.dirname` then
 * points into the build output instead of `src`.
 */
const EXAMPLES_DIRECTORY = path.join(process.cwd(), 'src/content/blocks');

const exampleFiles = new Map(
	readdirSync(EXAMPLES_DIRECTORY, { recursive: true, encoding: 'utf8' })
		.filter((file) => /\.[\w-]+\.tsx$/.test(file))
		.map((file) => [path.basename(file, '.tsx'), path.join(EXAMPLES_DIRECTORY, file)]),
);

function codeTab(label: string, source: string, language: string): RadiantCodeTabItem {
	const html = highlightToHtml(source, language);
	return { id: label, label, html: `<figure data-rehype-pretty-code-figure>${html}</figure>`, content: source };
}

/** The file of an example, `blocks/<section>/<block>.<example>.tsx`, as a code tab. */
export function exampleTab(block: string, example: string): RadiantCodeTabItem {
	const source = readFileSync(exampleFiles.get(`${block}.${example}`)!, 'utf8').trimEnd();
	return codeTab(`${block}.tsx`, source, 'tsx');
}

/** The stylesheet imports of a block, in cascade order, as a code tab. */
export function stylesTab(block: string): RadiantCodeTabItem {
	const styles = (manifest.blocks as Record<string, { styles: string[] }>)[block]!.styles;
	return codeTab('styles.css', styles.map((file) => `@import '${file}';`).join('\n'), 'css');
}
