import { eco } from '@ecopages/core';
import { HttpError } from '@ecopages/core/errors';
import type { JsxRenderable } from '@ecopages/jsx';
import { flattenDocsNav } from '@ecopages/docs-kit/components';
import {
	docsLayout,
	docsLayoutCrumbs,
	type DocsLayoutOptions,
	type DocsPageMetadata,
} from '@ecopages/docs-kit/layouts';
import { entries as docsEntries } from 'ecopages:content/docs';
import { entries } from 'ecopages:content/sections';
import { getComponent, getEntryDependencies } from 'ecopages:content/sections/server';
import { docs } from '@/docs.config';
import { HOME_CRUMB, siteLayout } from '@/layouts/site-layout';
import { sectionPagePath, sectionTwinPath } from '@/lib/docs/section-pages';

type SectionPageProps = { slug: string; title: string; description?: string };

const nav = docs.nav(docsEntries);

const layoutOptions: DocsLayoutOptions = {
	...siteLayout,
	nav,
	crumbs: (currentPath) => {
		const entry = entries.find((candidate) => sectionPagePath(candidate) === currentPath);
		if (!entry) return [];
		return [
			HOME_CRUMB,
			{ label: 'Docs', href: flattenDocsNav(nav)[0]!.href },
			{ label: entry.title, href: currentPath! },
		];
	},
};

function findEntry(section: string | string[] | undefined) {
	return entries.find((entry) => entry.slug === section);
}

/** A section landing page, such as `/docs/decorators`, in the docs layout without a place in the sidebar. */
export default eco.page<SectionPageProps, JsxRenderable>({
	layout: {
		component: docsLayout(docs, layoutOptions),
		props: ({ params }) => {
			const entry = findEntry(params?.section);
			return entry ? { currentPath: sectionPagePath(entry), markdownTwin: sectionTwinPath(entry) } : {};
		},
	},
	paths: async () => entries.map((entry) => ({ params: { section: entry.slug } })),
	props: async ({ params }) => {
		const entry = findEntry(params.section);
		if (!entry) throw HttpError.NotFound(`Unknown section page: ${[params.section].flat().join('/')}`);
		return { slug: entry.slug, title: entry.title, description: entry.description };
	},
	metadata: ({ props }): DocsPageMetadata => {
		const url = sectionPagePath(props);
		return {
			title: `Docs | ${props.title}`,
			description: props.description ?? docs.site.description,
			url,
			markdownTwin: sectionTwinPath(props),
			breadcrumbs: docsLayoutCrumbs(layoutOptions, url),
			ogType: 'article',
		};
	},
	dependencies: ({ props }) => getEntryDependencies(props.slug),
	render: async ({ slug }) => {
		const Content = await getComponent(slug);
		return <Content />;
	},
});
