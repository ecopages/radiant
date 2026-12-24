import { RuiButton } from '@ecopages/radiant-ui/button';
import { RbPageHeader } from '@ecopages/radiant-blocks/page-header';

export const PageHeaderExample = () => (
	<RbPageHeader
		trailLabel="Breadcrumb"
		trail={[{ label: 'Home', href: '#home' }, { label: 'Journal', href: '#journal' }, { label: 'Glazing' }]}
		title="Glazes that forgive a shaky hand"
		titleAs="p"
		description="Three recipes that even out on their own, and one that never will."
		details={['Updated 3 March', '6 minutes to read']}
		actions={[
			<RuiButton href="#print">Print the recipes</RuiButton>,
			<RuiButton href="#share" variant="outline">
				Share
			</RuiButton>,
		]}
	/>
);
