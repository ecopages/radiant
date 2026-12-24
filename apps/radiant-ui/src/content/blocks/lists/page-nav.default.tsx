import { RbPageNav } from '@ecopages/radiant-blocks/page-nav';

export const PageNavExample = () => (
	<RbPageNav
		label="More from the journal"
		previousLabel="Previous"
		nextLabel="Next"
		previous={{ href: '#glazes', title: 'Glazes that forgive a shaky hand' }}
		next={{ href: '#kiln', title: 'What the kiln log taught me' }}
	/>
);
