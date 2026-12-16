import type { Plugin } from 'vite';
import { toStorySsrModuleId } from '../ssr-module-path';

const STORY_IMPORT_PATTERN = /\.stories(?:\.[cm]?[jt]sx?)?$/;
const STORY_FILE_PATTERN = /\.stories\.[cm]?[jt]sx?$/;

function withoutQuery(id: string): string {
	return id.split('?')[0] ?? id;
}

/**
 * Resolves every story module the server loads to its SSR story id, including one that another module imports, such as
 * a story composed from another file's story.
 *
 * @remarks The SSR middleware marks only the story it renders. An import of a second story file, or the load that
 * collects a static render's styles, would otherwise match the story globs again and reach the server as a Vitest test
 * file.
 */
export function radiantSsrStoryImportsPlugin(): Plugin {
	return {
		name: 'ecopages:radiant-ssr-story-imports',
		enforce: 'pre',
		async resolveId(source, importer, options) {
			if (!options.ssr || !STORY_IMPORT_PATTERN.test(withoutQuery(source))) {
				return null;
			}

			const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
			if (!resolved || resolved.external || !STORY_FILE_PATTERN.test(withoutQuery(resolved.id))) {
				return resolved;
			}

			return { ...resolved, id: toStorySsrModuleId(resolved.id) };
		},
	};
}
