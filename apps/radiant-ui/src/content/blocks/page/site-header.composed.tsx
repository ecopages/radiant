import { RuiButton } from '@ecopages/radiant-ui/button';
import {
	RbSiteHeader,
	RbSiteHeaderActions,
	RbSiteHeaderBrand,
	RbSiteHeaderLink,
	RbSiteHeaderLinks,
	RbSiteHeaderNav,
} from '@ecopages/radiant-blocks/site-header';

export const SiteHeaderComposed = () => (
	<RbSiteHeader>
		<RbSiteHeaderBrand>
			<a href="#home">Kiln</a>
		</RbSiteHeaderBrand>
		<RbSiteHeaderActions>
			<RuiButton href="#book" size="sm">
				Book
			</RuiButton>
		</RbSiteHeaderActions>
		<RbSiteHeaderNav aria-label="Main">
			<RbSiteHeaderLinks>
				<RbSiteHeaderLink href="#classes" label="Classes" />
				<RbSiteHeaderLink href="#visit" label="Visit" />
			</RbSiteHeaderLinks>
		</RbSiteHeaderNav>
	</RbSiteHeader>
);
