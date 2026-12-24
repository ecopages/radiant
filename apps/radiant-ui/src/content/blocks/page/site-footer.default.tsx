import { RbSiteFooter } from '@ecopages/radiant-blocks/site-footer';

export const SiteFooterExample = () => (
	<RbSiteFooter
		brand="Kiln"
		aside={<p>A pottery studio by the canal. Open every day but Monday.</p>}
		groups={[
			{
				title: 'Learn',
				links: [
					{ label: 'Classes', href: '#classes', current: true },
					{ label: 'Workshops', href: '#workshops' },
					{ label: 'Gift cards', href: '#gifts' },
				],
			},
			{
				title: 'Studio',
				links: [
					{ label: 'Open hours', href: '#hours' },
					{ label: 'Firing service', href: '#firing' },
				],
			},
			{
				title: 'Elsewhere',
				links: [
					{ label: 'Newsletter', href: '#newsletter' },
					{ label: 'Photos', href: 'https://example.com/photos', rel: 'me' },
				],
			},
		]}
		note="2026 Kiln. Made by hand."
	/>
);
