import { RbFigure } from '@ecopages/radiant-blocks/figure';
import { Picture } from '../picture';

export const FigureExample = () => (
	<RbFigure
		media={<Picture label="The studio at dusk" ratio="16 / 9" />}
		caption="The studio at dusk, before the lamps were replaced."
	/>
);
