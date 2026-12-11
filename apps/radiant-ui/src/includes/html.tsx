import { eco } from '@ecopages/core';
import type { JsxRenderable } from '@ecopages/jsx';
import { DocsHtml } from '@ecopages/docs-kit/layouts';
import { docs } from '@/docs.config';
import { docsThemeStylesheets } from '@/lib/docs-theme-stylesheets';
import { createDocsThemeBootScript } from '@/lib/docs-theme-preview';

/**
 * @remarks
 * The site's boot script replaces the kit's `DOCS_COLOR_SCHEME_BOOT_SCRIPT`: it applies the same color scheme, with
 * the kit's options, and also the docs theme, its tuning and fonts.
 */
export default eco.html<JsxRenderable>({
	dependencies: {
		stylesheets: ['../styles/tailwind.css'],
		scripts: [
			{ content: createDocsThemeBootScript(docsThemeStylesheets) },
			{ src: '@ecopages/docs-kit/elements', ssr: true },
			{ src: '@ecopages/radiant-ui/chip', ssr: true },
			'@ecopages/docs-kit/client',
			'./site.script.ts',
		],
	},
	render: (props) => <DocsHtml docs={docs} {...props} />,
});
