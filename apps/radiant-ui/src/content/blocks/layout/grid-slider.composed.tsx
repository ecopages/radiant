import { RuiCard, RuiCardContent, RuiCardHeader, RuiCardTitle } from '@ecopages/radiant-ui/card';
import {
	RbGridSlider,
	RbGridSliderIntro,
	RbGridSliderItem,
	RbGridSliderTrack,
} from '@ecopages/radiant-blocks/grid-slider';

export const GridSliderComposed = () => (
	<RbGridSlider>
		<RbGridSliderIntro title="Recent talks" />
		<RbGridSliderTrack label="Recent talks" previousLabel="Previous talks" nextLabel="Next talks">
			<RbGridSliderItem>
				<RuiCard interactive>
					<RuiCardHeader>
						<RuiCardTitle as="h3">
							<a href="#repair">On repair</a>
						</RuiCardTitle>
					</RuiCardHeader>
					<RuiCardContent>Why a chair is never finished.</RuiCardContent>
				</RuiCard>
			</RbGridSliderItem>
			<RbGridSliderItem>
				<RuiCard interactive>
					<RuiCardHeader>
						<RuiCardTitle as="h3">
							<a href="#glue">Slow glue</a>
						</RuiCardTitle>
					</RuiCardHeader>
					<RuiCardContent>Waiting as part of the work.</RuiCardContent>
				</RuiCard>
			</RbGridSliderItem>
			<RbGridSliderItem>
				<RuiCard interactive>
					<RuiCardHeader>
						<RuiCardTitle as="h3">
							<a href="#strings">Old strings</a>
						</RuiCardTitle>
					</RuiCardHeader>
					<RuiCardContent>Tuning by ear in a loud room.</RuiCardContent>
				</RuiCard>
			</RbGridSliderItem>
			<RbGridSliderItem>
				<RuiCard interactive>
					<RuiCardHeader>
						<RuiCardTitle as="h3">
							<a href="#parts">Spare parts</a>
						</RuiCardTitle>
					</RuiCardHeader>
					<RuiCardContent>What to keep and what to let go.</RuiCardContent>
				</RuiCard>
			</RbGridSliderItem>
		</RbGridSliderTrack>
		<p>
			<a href="#talks">All talks</a>
		</p>
	</RbGridSlider>
);
