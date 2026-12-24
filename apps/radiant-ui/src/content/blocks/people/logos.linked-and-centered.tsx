import { RbLogos } from '@ecopages/radiant-blocks/logos';
import { Mark } from '../mark';

export const LogosLinkedAndCentered = () => (
	<RbLogos
		label="Studios that book with us"
		logos={[
			{ name: 'Kiln', media: <Mark width={24} />, href: '#kiln' },
			{ name: 'Terra', media: <Mark width={96} />, ratio: 4, href: '#terra' },
			{ name: 'Mud Club', media: <Mark width={72} />, ratio: 3, href: '#mud-club' },
			{ name: 'Forma', media: <Mark width={48} />, ratio: 2, href: '#forma' },
		]}
		align="center"
	/>
);
