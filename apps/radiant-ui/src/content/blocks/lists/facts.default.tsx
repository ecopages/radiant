import { RbFacts } from '@ecopages/radiant-blocks/facts';

export const FactsExample = () => (
	<RbFacts
		groups={[
			{
				facts: [
					{ name: 'When', value: <time datetime="2026-03-12T18:30">Thursday 12 March, 18:30</time> },
					{ name: 'Where', value: 'The studio by the canal' },
					{ name: 'Price', value: '45 euro, clay included' },
					{ name: 'Bring', value: ['Short nails', 'Clothes that can get dirty'] },
				],
			},
		]}
	/>
);
