import {
	RbSiteFooter,
	RbSiteFooterAbout,
	RbSiteFooterBrand,
	RbSiteFooterGroup,
	RbSiteFooterGroups,
	RbSiteFooterLink,
	RbSiteFooterLinks,
	RbSiteFooterMain,
	RbSiteFooterNote,
	RbSiteFooterTitle,
} from '@ecopages/radiant-blocks/site-footer';

export const SiteFooterComposed = () => (
	<RbSiteFooter>
		<RbSiteFooterMain>
			<RbSiteFooterAbout>
				<RbSiteFooterBrand>Kiln</RbSiteFooterBrand>
				<p>A pottery studio by the canal.</p>
			</RbSiteFooterAbout>
			<RbSiteFooterGroups>
				<RbSiteFooterGroup>
					<RbSiteFooterTitle>Learn</RbSiteFooterTitle>
					<RbSiteFooterLinks>
						<RbSiteFooterLink href="#classes" label="Classes" />
						<RbSiteFooterLink href="#workshops" label="Workshops" />
					</RbSiteFooterLinks>
				</RbSiteFooterGroup>
			</RbSiteFooterGroups>
		</RbSiteFooterMain>
		<p>Open every day but Monday.</p>
		<RbSiteFooterNote>2026 Kiln. Made by hand.</RbSiteFooterNote>
	</RbSiteFooter>
);
