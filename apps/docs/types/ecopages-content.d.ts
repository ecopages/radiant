/**
 * Types for the `ecopages:content/docs` and `ecopages:content/sections` virtual modules.
 *
 * @remarks These are ambient declarations, not a tsconfig `paths` mapping: `paths` is also read by the bundler and
 * would shadow the real virtual modules in `ecopages build`. The content processor generates the same types into
 * `node_modules/@types`, but only during a build, so a clean checkout would not typecheck without this file.
 */
declare module 'ecopages:content/docs' {
	import type { ContentEntry } from '@ecopages/content-processor/types';
	import type { DocsFrontmatter } from '@ecopages/docs-kit/config';

	export type Entry = ContentEntry<DocsFrontmatter>;
	export const entries: readonly Entry[];
	export function getEntry(slug: string): Entry;
	export function getEntryBySegments(segments: string[]): Entry;
}

declare module 'ecopages:content/docs/server' {
	import type { EcoComponent, PageDependenciesResult } from '@ecopages/core';

	export function getComponent(slug: string): Promise<EcoComponent<Record<string, unknown>>>;
	export function getEntryDependencies(slug: string): Promise<PageDependenciesResult>;
}

declare module 'ecopages:content/sections' {
	import type { ContentEntry } from '@ecopages/content-processor/types';
	import type { DocsFrontmatter } from '@ecopages/docs-kit/config';

	export type Entry = ContentEntry<DocsFrontmatter>;
	export const entries: readonly Entry[];
	export function getEntry(slug: string): Entry;
	export function getEntryBySegments(segments: string[]): Entry;
}

declare module 'ecopages:content/sections/server' {
	import type { EcoComponent, PageDependenciesResult } from '@ecopages/core';

	export function getComponent(slug: string): Promise<EcoComponent<Record<string, unknown>>>;
	export function getEntryDependencies(slug: string): Promise<PageDependenciesResult>;
}
