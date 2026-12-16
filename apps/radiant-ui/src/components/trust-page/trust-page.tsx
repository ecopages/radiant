import type { JsxRenderable } from '@ecopages/jsx';
import { docsBaseLayout, type DocsPageMetadata } from '@ecopages/docs-kit/layouts';
import { docs } from '@/docs.config';
import { siteLayout } from '@/layouts/site-layout';

export type TrustPageOptions = {
	/** The `docs.site.trust` link the page answers, which gives its Site Path. */
	name: 'about' | 'contact' | 'privacy';
	/** The page's `<title>` before the site name. */
	title: string;
	description: string;
	body: () => JsxRenderable;
};

/**
 * The Page options of a trust page: prose in the site's base layout, with its own canonical URL.
 *
 * @remarks
 * It returns options rather than a Page, as the kit's `docsPage()` does: the build finds a Page by a literal
 * `eco.page(...)` call in its route file, so each route file makes that call with these options.
 */
export function trustPage({ name, title, description, body }: TrustPageOptions) {
	return {
		layout: docsBaseLayout(docs, siteLayout),
		metadata: (): DocsPageMetadata => ({
			title: `${title} | ${docs.site.title}`,
			description,
			url: docs.site.trust?.[name],
		}),
		render: () => <article class="prose trust-page">{body()}</article>,
	};
}
