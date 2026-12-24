/** Types for the `ecopages:content/blocks` virtual modules, for the same reason as those of the components. */
declare module 'ecopages:content/blocks' {
	import type { ContentEntry } from '@ecopages/content-processor/types';
	import type { DocsFrontmatter } from '@ecopages/docs-kit/config';

	export const entries: readonly ContentEntry<DocsFrontmatter>[];
}

declare module 'ecopages:content/blocks/server' {
	import type { EcoComponent, PageDependenciesResult } from '@ecopages/core';

	export function getComponent(slug: string): Promise<EcoComponent<Record<string, unknown>>>;
	export function getEntryDependencies(slug: string): Promise<PageDependenciesResult>;
}
