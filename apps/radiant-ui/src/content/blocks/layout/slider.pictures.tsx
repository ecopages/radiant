import { RbSlider } from '@ecopages/radiant-blocks/slider';
import { Picture } from '../picture';

export const SliderPictures = () => (
	<RbSlider
		label="Screens of the app"
		style="--rb-slider-column: 24rem"
		items={['The calendar of a week', 'A booking being made', 'The list of rooms', 'A reminder on a phone'].map(
			(label) => (
				<Picture label={label} />
			),
		)}
	/>
);
