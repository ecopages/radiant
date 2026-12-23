import { RbPoints } from '@ecopages/radiant-blocks/points';

export const PointsExample = () => (
	<RbPoints
		title="What I care about"
		points={[
			{ title: 'Repair before replacing', text: 'Most chairs need glue and an afternoon, not a landfill.' },
			{ title: 'Joints you can undo', text: 'The next person to fix it should not have to break it.' },
			{ title: 'A price before I start', text: 'You know what it costs, and you can say no.' },
		]}
	/>
);
