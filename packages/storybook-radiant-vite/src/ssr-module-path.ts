/**
 * Convert a Vite module id to the `/src/...` path accepted by `server.ssrLoadModule`.
 */
export function toViteSsrModulePath(moduleId: string, root: string): string {
	const file = (moduleId.split('?')[0] ?? moduleId).replace(/\\/g, '/');
	const normalizedRoot = root.replace(/\\/g, '/').replace(/\/$/, '');

	if (file.startsWith(normalizedRoot)) {
		const relative = file.slice(normalizedRoot.length);
		return relative.startsWith('/') ? relative : `/${relative}`;
	}

	const srcIndex = file.indexOf('/src/');
	if (srcIndex >= 0) {
		return file.slice(srcIndex);
	}

	return file;
}

/**
 * Browser bundles may still carry `import.meta.url` (http://localhost:.../src/...).
 * Normalize to the Vite SSR module path before calling `ssrLoadModule`.
 */
export function normalizeSsrModulePath(ssrModule: string): string {
	if (ssrModule.startsWith('http://') || ssrModule.startsWith('https://')) {
		try {
			return new URL(ssrModule).pathname;
		} catch {
			return ssrModule;
		}
	}

	return ssrModule;
}

/** Query the SSR middleware adds to a CSF story module it loads. */
export const STORY_SSR_MODULE_QUERY = 'radiant-ssr-story';

/**
 * The id the SSR middleware loads a CSF story module by: its Vite SSR path with {@link STORY_SSR_MODULE_QUERY}.
 *
 * @remarks
 * Under `@storybook/addon-vitest`, the `storybookTest()` plugin turns every module whose id matches a story glob into a
 * test file that imports `vitest` (which loads the CommonJS `expect-type`) and the addon's test utils. The SSR runner
 * cannot evaluate those, and a server render needs only the story's args and render, not its tests. The query keeps
 * the id off the story globs, so the server loads the story as authored, while the browser still runs it as a test.
 * The SSR graph holds the story module under this id only, so it is still evaluated once.
 */
export function toStorySsrModuleId(storyModule: string): string {
	const path = normalizeSsrModulePath(storyModule);
	return `${path}${path.includes('?') ? '&' : '?'}${STORY_SSR_MODULE_QUERY}`;
}

/**
 * Co-located Radiant script module candidates for a view module.
 * Order mirrors the repo: `.script.tsx` is most common, then `.script.ts`.
 */
export function scriptModuleCandidatesFromViewModule(viewModule: string): string[] {
	const file = (viewModule.split('?')[0] ?? viewModule).replace(/\\/g, '/');

	if (/\.script\.(?:tsx?|jsx?)$/.test(file)) {
		return [file];
	}

	const base = file.replace(/\.(tsx?|jsx?)$/, '');
	if (!base || base === file) {
		return [file];
	}

	return [`${base}.script.tsx`, `${base}.script.ts`, `${base}.script.jsx`, `${base}.script.js`];
}

/** Best-effort client hint before the server resolves the real script module path. */
export function preferredScriptModuleFromViewModule(viewModule: string): string {
	return scriptModuleCandidatesFromViewModule(viewModule)[0] ?? viewModule;
}
