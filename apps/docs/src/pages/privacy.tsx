import { eco } from '@ecopages/core';
import { RADIANT_ISSUES } from '@/lib/docs/site-meta';
import { trustPage } from '@/components/trust-page/trust-page';

export default eco.page(
	trustPage({
		name: 'privacy',
		title: 'Privacy',
		description: 'What radiant.ecopages.app, the Radiant documentation site, collects about you.',
		body: () => (
			<>
				<h1>Privacy</h1>
				<p>
					This page describes what radiant.ecopages.app, the Radiant documentation site, collects about you.
					It has no accounts, forms or advertising.
				</p>
				<p>
					The site measures page views with a self-hosted Umami analytics instance, loaded from
					analytics.andeeplus.com. It records the address and title of the pages you visit, your referrer,
					browser, operating system, language, screen size and country. Umami does not set cookies and does
					not follow you across other sites. The analytics only runs on radiant.ecopages.app.
				</p>
				<p>
					Your colour-scheme choice, and the pages you recently opened from search, are saved in your
					browser's local storage and never sent to us. Search runs in your browser, so your queries are not
					transmitted. The site is delivered through Cloudflare, which processes request data such as your IP
					address to serve and protect the site under its own privacy policy. We do not receive that data in a
					form that identifies you.
				</p>
				<p>
					The weather app example asks api.open-meteo.com, a third-party service, for a forecast as soon as
					you open its page. That service then receives request data such as your IP address.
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
