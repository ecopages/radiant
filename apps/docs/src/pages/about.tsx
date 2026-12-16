import { eco } from '@ecopages/core';
import { docs } from '@/docs.config';
import { RADIANT_GITHUB } from '@/lib/docs/site-meta';
import { trustPage } from '@/components/trust-page/trust-page';

export default eco.page(
	trustPage({
		name: 'about',
		title: 'About',
		description:
			'About Radiant: a light-DOM custom-element platform built around visible browser primitives, maintained in the open.',
		body: () => (
			<>
				<h1>About Radiant</h1>
				<p>
					Radiant is a light-DOM custom-element platform built around visible browser primitives. You write
					real custom elements with real DOM events, attributes and authored children, render them with{' '}
					<code>@ecopages/jsx</code> in TSX, and manage state with <code>@ecopages/signals</code>, a
					renderer-agnostic reactivity layer.
				</p>
				<p>
					Radiant is open source under the MIT licence, created and maintained by Andrea Zanenghi, and
					developed in public in the <a href={RADIANT_GITHUB}>Radiant repository</a> in the Ecopages
					organization on GitHub. Packages are published to npm under the <code>@ecopages</code> scope.
				</p>
				<p>
					This site is the Radiant documentation. It is built with Ecopages and its docs kit, and each
					documentation page is also available as Markdown through{' '}
					<a href={docs.urls.href(docs.urls.llmsTxt())}>/llms.txt</a>. Radiant is a software project: nothing
					on this site is for sale.
				</p>
			</>
		),
	}),
);
