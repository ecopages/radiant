import {
	RbPageNav,
	RbPageNavGap,
	RbPageNavPage,
	RbPageNavPages,
	RbPageNavPrevious,
	RbPageNavStep,
} from '@ecopages/radiant-blocks/page-nav';

export const PageNavComposed = () => (
	<RbPageNav label="Parts of the guide">
		<RbPageNavPrevious href="#glazes" label="Start over">
			Glazes that forgive a shaky hand
		</RbPageNavPrevious>
		<RbPageNavPages>
			<RbPageNavPage href="#part-1">1</RbPageNavPage>
			<RbPageNavPage href="#part-2" current>
				2
			</RbPageNavPage>
			<RbPageNavGap />
			<RbPageNavPage href="#part-9">9</RbPageNavPage>
			<RbPageNavStep direction="next" href="#part-3">
				Next part
			</RbPageNavStep>
		</RbPageNavPages>
	</RbPageNav>
);
