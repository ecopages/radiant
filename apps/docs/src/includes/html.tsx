import { eco } from '@ecopages/core';
import type { JsxRenderable } from '@ecopages/jsx';
import { DocsHtml, docsColorSchemeBootScript } from '@ecopages/docs-kit/layouts';
import { docs } from '@/docs.config';

export default eco.html<JsxRenderable>({
	dependencies: {
		stylesheets: ['../styles/tailwind.css'],
		scripts: [
			{ content: docsColorSchemeBootScript(docs) },
			{ src: '@ecopages/docs-kit/elements', ssr: true },
			{ src: '@ecopages/radiant-ui/chip', ssr: true },
			'@ecopages/docs-kit/client',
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
						data-website-id="2c402f4d-5352-47ad-a330-dd816462e556"
						data-domains="radiant.ecopages.app"
					></script>
					{headContent}
				</>
			}
		/>
	),
});
