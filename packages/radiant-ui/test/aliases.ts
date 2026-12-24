import path from 'node:path';

const packageRoot = path.join(import.meta.dirname, '..');

/**
 * Vite aliases shared by this package's `vite.config.ts` and `apps/storybook`.
 *
 * @remarks
 * Two configs need these because `storybook dev` never loads this package's `vite.config.ts`. Mirrored as `paths` in `tsconfig.app.json` — that copy is
 * unavoidable, this one is not.
 *
 * `@sb` must not be `@storybook`: a Vite string alias rewrites any matching prefix with no
 * fallback, so it would swallow the real scope, including Storybook's own internal
 * `@storybook/global` import.
 */
export const radiantUiAliases: Record<string, string> = {
	'@': path.join(packageRoot, 'src'),
	'@sb': path.join(packageRoot, 'test'),
};
