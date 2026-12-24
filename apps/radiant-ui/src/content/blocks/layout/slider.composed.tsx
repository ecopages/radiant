import { RuiCard, RuiCardContent, RuiCardHeader, RuiCardTitle } from '@ecopages/radiant-ui/card';
import { RbSlider, RbSliderIntro, RbSliderItem, RbSliderTrack } from '@ecopages/radiant-blocks/slider';

export const SliderComposed = () => (
	<RbSlider>
		<RbSliderIntro title="Recent talks" />
		<RbSliderTrack label="Recent talks" previousLabel="Previous talks" nextLabel="Next talks">
			<RbSliderItem>
				<RuiCard interactive>
					<RuiCardHeader>
						<RuiCardTitle as="h3">
							<a href="#repair">On repair</a>
						</RuiCardTitle>
					</RuiCardHeader>
					<RuiCardContent>Why a chair is never finished.</RuiCardContent>
				</RuiCard>
			</RbSliderItem>
			<RbSliderItem>
				<RuiCard interactive>
					<RuiCardHeader>
						<RuiCardTitle as="h3">
							<a href="#glue">Slow glue</a>
						</RuiCardTitle>
					</RuiCardHeader>
					<RuiCardContent>Waiting as part of the work.</RuiCardContent>
				</RuiCard>
			</RbSliderItem>
			<RbSliderItem>
				<RuiCard interactive>
					<RuiCardHeader>
						<RuiCardTitle as="h3">
							<a href="#strings">Old strings</a>
						</RuiCardTitle>
					</RuiCardHeader>
					<RuiCardContent>Tuning by ear in a loud room.</RuiCardContent>
				</RuiCard>
			</RbSliderItem>
			<RbSliderItem>
				<RuiCard interactive>
					<RuiCardHeader>
						<RuiCardTitle as="h3">
							<a href="#parts">Spare parts</a>
						</RuiCardTitle>
					</RuiCardHeader>
					<RuiCardContent>What to keep and what to let go.</RuiCardContent>
				</RuiCard>
			</RbSliderItem>
		</RbSliderTrack>
		<p>
			<a href="#talks">All talks</a>
		</p>
	</RbSlider>
);
