import { RbComparison } from '@ecopages/radiant-blocks/comparison';

export const ComparisonExample = () => (
	<RbComparison
		title="What each membership gives you"
		titleAs="p"
		description="Change or stop at the end of any month."
		tableLabel="Memberships compared"
		featureLabel="Feature"
		yesLabel="Yes"
		noLabel="No"
		columns={['Visitor', 'Member', 'Resident']}
		groups={[
			{
				title: 'Studio',
				rows: [
					{ label: 'Open hours a week', values: ['4', '20', 'Any time'] },
					{ label: 'A shelf of your own', values: [false, true, true] },
					{ label: 'A key to the door', values: [false, false, true] },
				],
			},
			{
				title: 'Materials',
				rows: [
					{ label: 'Clay included', values: ['1 bag', '2 bags', '4 bags'] },
					{ label: 'Glazes and firing', values: [true, true, true] },
				],
			},
		]}
	/>
);
