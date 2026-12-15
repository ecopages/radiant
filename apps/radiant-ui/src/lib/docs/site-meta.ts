export const RADIANT_GITHUB = 'https://github.com/ecopages/radiant';

/** Where bugs, documentation errors and feature requests go. */
export const RADIANT_ISSUES = `${RADIANT_GITHUB}/issues`;

/** The maintainer's public address, on the contact and privacy pages and in the Organization JSON-LD. */
export const CONTACT_EMAIL = 'andrea.zanenghi@gmail.com';

export type SoftwareApplicationJsonLd = {
	'@context': 'https://schema.org';
	'@type': 'SoftwareApplication';
	name: string;
	description: string;
	url: string;
	applicationCategory: string;
	operatingSystem: string;
	license: string;
	sameAs: string[];
};

/**
 * Homepage identity for agents that parse JSON-LD.
 *
 * @param url - The homepage's absolute URL.
 */
export function homepageSoftwareApplicationJsonLd(description: string, url: string): SoftwareApplicationJsonLd {
	return {
		'@context': 'https://schema.org',
		'@type': 'SoftwareApplication',
		name: 'Radiant UI',
		description,
		url,
		applicationCategory: 'DeveloperApplication',
		operatingSystem: 'Any',
		license: 'https://opensource.org/licenses/MIT',
		sameAs: [RADIANT_GITHUB],
	};
}
