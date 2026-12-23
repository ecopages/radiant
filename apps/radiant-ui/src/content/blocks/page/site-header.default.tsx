import { RbSiteHeader } from '@ecopages/radiant-blocks/site-header';

export const SiteHeaderExample = () => (
	<RbSiteHeader
		brand={<a href="#home">Ada Moretti</a>}
		linksLabel="Main"
		links={[
			{ label: 'Writing', href: '#writing', current: true },
			{ label: 'Projects', href: '#projects' },
			{ label: 'About', href: '#about' },
		]}
	/>
);
