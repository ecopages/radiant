import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

/** Optional skins such as `sidebar.docs.css` — not bundled in `styles.css`. */
export function isOptionalComponentSkin(componentName: string, filename: string): boolean {
	return filename !== `${componentName}.css` && filename.startsWith(`${componentName}.`) && filename.endsWith('.css');
}

export function listComponentCssFiles(componentDir: string): string[] {
	return readdirSync(componentDir)
		.filter((entry) => entry.endsWith('.css'))
		.sort((left, right) => {
			const primary = path.basename(componentDir);
			if (left === `${primary}.css`) return -1;
			if (right === `${primary}.css`) return 1;
			return left.localeCompare(right);
		});
}

export function componentCssDistPath(componentName: string, filename: string): string {
	return `./dist/components/ui/${componentName}/${filename}`;
}

/** Package export key for a component stylesheet. */
export function componentCssExportKey(componentName: string, filename: string): string {
	if (filename === `${componentName}.css`) {
		return `./${componentName}/styles.css`;
	}

	if (isOptionalComponentSkin(componentName, filename)) {
		const variant = filename.slice(componentName.length + 1, -'.css'.length);
		return `./${componentName}/${variant}.css`;
	}

	return `./${componentName}/${filename}`;
}

/** A module of a component and the sibling `.tsx` modules it imports or exports from, or `''` without one. */
function readWithSiblings(modulePath: string): string {
	if (!existsSync(modulePath)) {
		return '';
	}
	const componentDir = path.dirname(modulePath);
	const view = readFileSync(modulePath, 'utf8');
	const parts = [...view.matchAll(/from\s+'\.\/([\w-]+)'/g)]
		.map(([, name]) => path.join(componentDir, `${name}.tsx`))
		.filter((partPath) => existsSync(partPath));
	return [view, ...new Set(parts.map((partPath) => readFileSync(partPath, 'utf8')))].join('\n');
}

/** The source of a component's view, `<name>.tsx`, or `''` without one. */
export function readViewSource(componentDir: string): string {
	return readWithSiblings(path.join(componentDir, `${path.basename(componentDir)}.tsx`));
}

/**
 * The source of all that a component draws: its view, its `*.script.tsx` files, and the shared `.tsx` modules those
 * import, without the comments.
 */
export function readDrawnSource(componentDir: string): string {
	const scripts = readdirSync(componentDir)
		.filter((entry) => entry.endsWith('.script.tsx'))
		.map((entry) => readFileSync(path.join(componentDir, entry), 'utf8'))
		.join('\n');
	const shared = [...scripts.matchAll(/from\s+'\.\.\/shared\/([\w-]+)'/g)]
		.map(([, name]) => path.join(componentDir, '..', 'shared', `${name}.tsx`))
		.filter((modulePath) => existsSync(modulePath));
	const sources = [readViewSource(componentDir), scripts, ...[...new Set(shared)].map(readWithSiblings)];
	return sources.join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
}

/** The source of the parts a component exports from `view.ts`, those without a custom element, or `''` without any. */
export function readPlainViewSource(componentDir: string): string {
	return readWithSiblings(path.join(componentDir, 'view.ts'));
}
