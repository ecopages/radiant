import { RbPageNav } from '@ecopages/radiant-blocks/page-nav';

export const PageNavNumbered = () => (
	<RbPageNav
		label="Pages of the catalog"
		previousLabel="Previous"
		nextLabel="Next"
		page={5}
		pageCount={20}
		getHref={(page) => `#page-${page}`}
		pageLabel={(page) => `Page ${page}`}
		style="--rb-page-nav-justify: center"
	/>
);
