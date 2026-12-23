import { RbPlans } from '@ecopages/radiant-blocks/plans';

export const PlansOnePrice = () => (
	<RbPlans
		title="One price"
		plans={[
			{
				name: 'A repaired chair',
				price: '80 euro',
				per: 'most of the time',
				includes: ['New glue in every joint', 'The missing screw'],
			},
		]}
		align="center"
	/>
);
