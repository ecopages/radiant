import { RbNumbers } from '@ecopages/radiant-blocks/numbers';

export const NumbersExample = () => (
	<RbNumbers
		numbers={[
			{ value: '214', label: 'chairs repaired' },
			{ value: '9', label: 'that could not be' },
			{ value: '1', label: 'harpsichord bench' },
		]}
	/>
);
