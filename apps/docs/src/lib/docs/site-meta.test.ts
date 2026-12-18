import { expect, test } from 'vitest';
import { RADIANT_GITHUB, homepageSoftwareApplicationJsonLd } from './site-meta';

test('homepageSoftwareApplicationJsonLd names GitHub as sameAs', () => {
	const jsonLd = homepageSoftwareApplicationJsonLd(
		'A light-DOM custom element library.',
		'https://radiant.ecopages.app/',
	);
	expect(jsonLd['@type']).toBe('SoftwareApplication');
	expect(jsonLd.name).toBe('Radiant');
	expect(jsonLd.url).toBe('https://radiant.ecopages.app/');
	expect(jsonLd.sameAs).toEqual([RADIANT_GITHUB]);
});
