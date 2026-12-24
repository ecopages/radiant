import { RuiButton } from '@ecopages/radiant-ui/button';
import { RbPageHeader } from '@ecopages/radiant-blocks/page-header';

export const PageHeaderCentered = () => (
	<RbPageHeader
		align="center"
		eyebrow="Studio"
		title="Opening hours"
		titleAs="p"
		description="We keep the door open late on Thursdays."
		actions={<RuiButton href="#visit">Plan a visit</RuiButton>}
	/>
);
