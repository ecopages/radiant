import { eco, type ErrorPageTemplateProps } from '@ecopages/core';
import type { JsxRenderable } from '@ecopages/jsx';
import { docsLayout } from '@ecopages/docs-kit/layouts';
import { entries } from 'ecopages:content/components';
import { Error500View } from '@/components/error-500-view';
import { docs } from '@/docs.config';
import { siteLayout } from '@/layouts/site-layout';

/**
 * @remarks
 * Not the kit's `docsErrorPage()`: this one shows the error detail with a button that copies it.
 */
export default eco.page<ErrorPageTemplateProps, JsxRenderable>({
	layout: docsLayout(docs, { ...siteLayout, nav: docs.nav(entries) }),
	dependencies: {
		stylesheets: ['./500.css'],
		scripts: ['./500.script.ts'],
	},
	metadata: () => ({
		title: 'Something went wrong | Radiant UI',
		description: 'Radiant UI could not render the requested page.',
	}),
	render: ({ message, stack }) => {
		const detail = stack ?? message ?? 'The page could not be rendered. Please try again.';

		return <Error500View detail={detail} />;
	},
});
