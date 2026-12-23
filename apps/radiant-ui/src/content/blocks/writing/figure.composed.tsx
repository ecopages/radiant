import { RbFigure, RbFigureCaption, RbFigureMedia } from '@ecopages/radiant-blocks/figure';
import { Picture } from '../picture';

export const FigureComposed = () => (
	<RbFigure>
		<RbFigureCaption>Before the lamps were replaced.</RbFigureCaption>
		<RbFigureMedia>
			<Picture label="The studio at dusk" ratio="16 / 9" />
		</RbFigureMedia>
	</RbFigure>
);
