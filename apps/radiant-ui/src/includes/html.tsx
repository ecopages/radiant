import { eco } from '@ecopages/core';
import type { JsxRenderable } from '@ecopages/jsx';
import { DocsHtml, docsColorSchemeBootScript } from '@ecopages/docs-kit/layouts';
import { docs } from '@/docs.config';
import { docsThemeStylesheets } from '@/lib/docs-theme-stylesheets';
import { createDocsThemeBootScript } from '@/lib/docs-theme-preview';

/**
 * @remarks
 * The site's boot script wraps the kit's `docsColorSchemeBootScript(docs)`: it applies the colour scheme, then the
 * docs theme, its tuning and fonts. The analytics tag leaves the query string out of the URLs it reports, because the
 * site writes the visitor's colour scheme, theme and fonts there and the privacy page says those are never sent.
 */
export default eco.html<JsxRenderable>({
	dependencies: {
		stylesheets: ['../styles/tailwind.css'],
		scripts: [
			{ content: createDocsThemeBootScript(docsThemeStylesheets, docsColorSchemeBootScript(docs)) },
			{ src: '@ecopages/docs-kit/elements', ssr: true },
			{ src: '@ecopages/radiant-ui/chip', ssr: true },
			'@ecopages/docs-kit/client',
			'./site.script.ts',
		],
	},
	render: ({ headContent, ...props }) => (
		<DocsHtml
			docs={docs}
			{...props}
			headContent={
				<>
					<script
						defer
						src="https://analytics.andeeplus.com/script.js"
						data-website-id="ee53322c-a4e9-41ad-a401-03d8be4cbb67"
						data-domains="radiant-ui.ecopages.app"
						data-exclude-search="true"
					></script>
					{headContent}
				</>
			}
		/>
	),
});
