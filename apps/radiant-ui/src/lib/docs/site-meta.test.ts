import { expect, test } from 'vitest';
import { RADIANT_GITHUB, homepageSoftwareApplicationJsonLd } from './site-meta';

test('homepageSoftwareApplicationJsonLd names GitHub as sameAs', () => {
	const jsonLd = homepageSoftwareApplicationJsonLd(
		'Accessible UI components for the web.',
		'https://radiant-ui.ecopages.app/',
	);
	expect(jsonLd['@type']).toBe('SoftwareApplication');
	expect(jsonLd.name).toBe('Radiant UI');
	expect(jsonLd.url).toBe('https://radiant-ui.ecopages.app/');
	expect(jsonLd.sameAs).toEqual([RADIANT_GITHUB]);
});
