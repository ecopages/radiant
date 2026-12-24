import { RuiCard, RuiCardContent, RuiCardHeader, RuiCardTitle } from '@ecopages/radiant-ui/card';
import { RbSlider } from '@ecopages/radiant-blocks/slider';

export const SliderExample = () => (
	<RbSlider
		title="Recent talks"
		label="Recent talks"
		previousLabel="Previous talks"
		nextLabel="Next talks"
		items={[
			<RuiCard interactive>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#repair">On repair</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Why a chair is never finished.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#glue">Slow glue</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Waiting as part of the work.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#strings">Old strings</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Tuning by ear in a loud room.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#parts">Spare parts</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>What to keep and what to let go.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#sharpening">Sharpening</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>An hour that saves a week.</RuiCardContent>
			</RuiCard>,
		]}
	/>
);
