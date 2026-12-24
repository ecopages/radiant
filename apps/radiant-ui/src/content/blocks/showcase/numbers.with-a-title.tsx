import { RbNumbers } from '@ecopages/radiant-blocks/numbers';

export const NumbersWithATitle = () => (
	<RbNumbers
		numbers={[
			{ value: '38', label: 'studios' },
			{ value: '61,000', label: 'hours booked' },
			{ value: '4 min', label: 'to answer a message, on average' },
			{ value: '0', label: 'bowls lost' },
		]}
		title="Last year"
		align="center"
	/>
);
