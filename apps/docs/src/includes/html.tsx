import { eco } from '@ecopages/core';
import type { HtmlTemplateProps } from '@ecopages/core';
import type { JsxRenderable } from '@ecopages/jsx';
import { colorSchemeBootScript } from '@ecopages/radiant-ui/helpers';
import { Head } from '@/includes/head';
import { DOCS_COLOR_SCHEME_OPTIONS } from '@/lib/color-scheme';

const themeScript = colorSchemeBootScript(DOCS_COLOR_SCHEME_OPTIONS);

const HtmlTemplate = eco.component<HtmlTemplateProps<JsxRenderable>, JsxRenderable>({
	dependencies: {
		components: [Head],
		scripts: [
			{
				content: themeScript,
			},
		],
	},

	render: ({ children, metadata, headContent = '', language = 'en' }) => {
		return (
			<html lang={language}>
				<Head metadata={metadata}>{headContent}</Head>
				{children as 'safe'}
			</html>
		);
	},
});

export default HtmlTemplate;
