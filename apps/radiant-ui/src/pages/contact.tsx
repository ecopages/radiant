import { eco } from '@ecopages/core';
import { CONTACT_EMAIL, RADIANT_ISSUES } from '@/lib/docs/site-meta';
import { trustPage } from '@/components/trust-page/trust-page';

export default eco.page(
	trustPage({
		name: 'contact',
		title: 'Contact',
		description:
			'How to reach the Radiant UI maintainer: GitHub issues for bugs and documentation errors, email for the rest.',
		body: () => (
			<>
				<h1>Contact</h1>
				<p>Radiant UI has no support desk; the work happens on GitHub.</p>
				<ul>
					<li>
						<strong>Bugs and feature requests:</strong> open an issue at{' '}
						<a href={RADIANT_ISSUES}>github.com/ecopages/radiant/issues</a> with the package version, your
						browser or runtime and a minimal reproduction.
					</li>
					<li>
						<strong>Documentation errors:</strong> open an issue or send a pull request against the page you
						are reading.
					</li>
					<li>
						<strong>Security reports:</strong> do not open a public issue. Email{' '}
						<a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> with the affected package and version
						and the steps to reproduce.
					</li>
					<li>
						<strong>Anything else:</strong> email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
						This is a small open-source project, so replies can take a few days.
					</li>
				</ul>
			</>
		),
	}),
);
