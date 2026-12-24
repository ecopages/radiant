import { RbFacts } from '@ecopages/radiant-blocks/facts';

export const FactsInGroups = () => (
	<RbFacts
		groups={[
			{
				title: 'Bench',
				facts: [
					{ name: 'Saw', value: 'A Japanese pull saw, resharpened twice' },
					{ name: 'Glue', value: 'Hide glue, because it comes apart again' },
				],
			},
			{ title: 'Desk', facts: [{ name: 'Keyboard', value: 'The loud one' }] },
		]}
		title="What I use"
		description="Asked for often enough to write down."
	/>
);
