import { RbPoints } from '@ecopages/radiant-blocks/points';

export const PointsStepsInOrder = () => (
	<RbPoints
		title="How it works"
		points={[
			{ title: 'Choose a wheel', text: 'See which ones are free, by the hour.' },
			{ title: 'Come and make', text: 'Clay, tools and an apron are here.' },
			{ title: 'Pick it up fired', text: 'We write to you when it is out of the kiln.' },
		]}
		arrangement="numbered"
	/>
);
