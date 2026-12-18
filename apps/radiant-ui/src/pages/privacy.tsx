import { eco } from '@ecopages/core';
import { RADIANT_ISSUES } from '@/lib/docs/site-meta';
import { trustPage } from '@/components/trust-page/trust-page';

export default eco.page(
	trustPage({
		name: 'privacy',
		title: 'Privacy',
		description: 'What radiant-ui.ecopages.app, the Radiant UI documentation site, collects about you.',
		body: () => (
			<>
				<h1>Privacy</h1>
				<p>
					This page describes what radiant-ui.ecopages.app, the Radiant UI documentation site, collects about
					you. It has no accounts, forms or advertising.
				</p>
				<p>
					The site measures page views with a self-hosted Umami analytics instance, loaded from
					analytics.andeeplus.com. It records the address and title of the pages you visit, your referrer,
					browser, operating system, language, screen size and country. Umami does not set cookies and does
					not follow you across other sites. The analytics only runs on radiant-ui.ecopages.app.
				</p>
				<p>
					Your colour-scheme choice, the docs theme, fonts and adjustments you pick on the Themes page, the
					themes you save there with the names you give them, the authoring pattern you pick on the recipe
					pages, the settings you change in some component examples, and the pages you recently opened from
					search are saved in your browser's local storage and never sent to us. Search runs in your browser,
					so your queries are not transmitted. The site is delivered through Cloudflare, which processes
					request data such as your IP address to serve and protect the site under its own privacy policy. We
					do not receive that data in a form that identifies you.
				</p>
				<p>
					If you pick a font on the Themes page, the pages you open after that load it from cdn.jsdelivr.net,
					a third-party service, which then receives request data such as your IP address.
				</p>
				<p>
					To ask about or request removal of data, open an issue at{' '}
					<a href={RADIANT_ISSUES}>github.com/ecopages/radiant/issues</a>. Issues are public, so leave
					personal details out of it.
				</p>
			</>
		),
	}),
);
