import { eco } from '@ecopages/core';
import { docs } from '@/docs.config';
import { RADIANT_GITHUB } from '@/lib/docs/site-meta';
import { trustPage } from '@/components/trust-page/trust-page';

export default eco.page(
	trustPage({
		name: 'about',
		title: 'About',
		description:
			'About Radiant UI: accessible UI components for the web, built on Radiant custom elements and maintained in the open.',
		body: () => (
			<>
				<h1>About Radiant UI</h1>
				<p>
					Radiant UI is a set of accessible UI components for the web, built on Radiant custom elements.
					Components render as HTML you can read, work without a framework, and style through CSS, so they fit
					pages built with Ecopages or any other stack.
				</p>
				<p>
					It is open source under the MIT licence, created and maintained by Andrea Zanenghi, and developed in
					public in the <a href={RADIANT_GITHUB}>Radiant repository</a> in the Ecopages organization on
					GitHub. The components are published to npm as <code>@ecopages/radiant-ui</code>.
				</p>
				<p>
					This site is the Radiant UI documentation and component reference. It is built with Ecopages and its
					docs kit, and each documentation page is also available as Markdown through{' '}
					<a href={docs.urls.href(docs.urls.llmsTxt())}>/llms.txt</a>. Radiant UI is a software project:
					nothing on this site is for sale.
				</p>
			</>
		),
	}),
);
