import { RuiCard, RuiCardContent, RuiCardHeader, RuiCardMedia, RuiCardTitle } from '@ecopages/radiant-ui/card';
import { RbGridSlider } from '@ecopages/radiant-blocks/grid-slider';
import { Picture } from '../picture';

export const GridSliderExample = () => (
	<RbGridSlider
		title="Latest from the studio"
		label="Latest posts"
		previousLabel="Previous posts"
		nextLabel="Next posts"
		items={[
			<RuiCard interactive>
				<RuiCardMedia>
					<Picture label="Glaze tests on a wall" />
				</RuiCardMedia>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#glaze">Glaze notes</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Forty-one blues and one that worked.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardMedia>
					<Picture label="A wheel by a window" />
				</RuiCardMedia>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#wheel">A new wheel</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>It is quieter than the old one.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardMedia>
					<Picture label="A table with cups" />
				</RuiCardMedia>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#open">Open studio</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Saturday, with tea.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardMedia>
					<Picture label="A kiln with its door open" />
				</RuiCardMedia>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#firing">The long firing</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Fourteen hours, watched in turns.</RuiCardContent>
			</RuiCard>,
		]}
	/>
);
