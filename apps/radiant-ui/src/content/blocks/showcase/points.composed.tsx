import {
	RbPoint,
	RbPointText,
	RbPointTitle,
	RbPoints,
	RbPointsIntro,
	RbPointsItems,
} from '@ecopages/radiant-blocks/points';

export const PointsComposed = () => (
	<RbPoints>
		<RbPointsIntro title="What I care about" />
		<RbPointsItems>
			<RbPoint>
				<RbPointTitle>Repair before replacing</RbPointTitle>
				<RbPointText>Most chairs need glue and an afternoon.</RbPointText>
			</RbPoint>
			<RbPoint>
				<RbPointTitle>A price before I start</RbPointTitle>
				<RbPointText>You know what it costs, and you can say no.</RbPointText>
				<a href="#prices">See the prices</a>
			</RbPoint>
		</RbPointsItems>
	</RbPoints>
);
