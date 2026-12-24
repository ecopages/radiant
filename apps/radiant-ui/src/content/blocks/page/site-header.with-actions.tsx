import { RuiButton } from '@ecopages/radiant-ui/button';
import { RbSiteHeader } from '@ecopages/radiant-blocks/site-header';

export const SiteHeaderWithActions = () => (
	<RbSiteHeader
		brand={<a href="#home">Kiln</a>}
		linksLabel="Main"
		links={[
			{ label: 'Classes', href: '#classes' },
			{ label: 'Open hours', href: '#hours' },
			{ label: 'Prices', href: '#prices' },
			{ label: 'Journal', href: '#journal' },
			{ label: 'Visit', href: '#visit' },
		]}
		actions={
			<RuiButton href="#book" size="sm">
				Book
			</RuiButton>
		}
	/>
);
