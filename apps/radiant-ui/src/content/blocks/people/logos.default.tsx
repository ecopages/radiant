import { RbLogos } from '@ecopages/radiant-blocks/logos';
import { Mark } from '../mark';

export const LogosExample = () => (
	<RbLogos
		label="Written about in"
		logos={[
			{ name: 'The Slow Paper', media: <Mark width={120} />, ratio: 5 },
			{ name: 'Wood & Wire', media: <Mark width={24} /> },
			{ name: 'Atelier', media: <Mark width={72} />, ratio: 3 },
		]}
	/>
);
