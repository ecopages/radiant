import {
	RbComparison,
	RbComparisonCell,
	RbComparisonColumn,
	RbComparisonGroup,
	RbComparisonHead,
	RbComparisonMark,
	RbComparisonRow,
	RbComparisonTable,
} from '@ecopages/radiant-blocks/comparison';

export const ComparisonComposed = () => (
	<RbComparison>
		<RbComparisonTable label="Courses compared">
			<RbComparisonHead featureLabel="Course">
				<RbComparisonColumn>
					<a href="#hand">Hand building</a>
				</RbComparisonColumn>
				<RbComparisonColumn>
					<a href="#wheel">Wheel throwing</a>
				</RbComparisonColumn>
			</RbComparisonHead>
			<RbComparisonGroup>
				<RbComparisonRow label="Good for a first visit">
					<RbComparisonCell>
						<RbComparisonMark included label="Yes" />
					</RbComparisonCell>
					<RbComparisonCell>
						<RbComparisonMark included={false} label="No" />
					</RbComparisonCell>
				</RbComparisonRow>
				<RbComparisonRow label="Price">
					<RbComparisonCell>
						<strong>90</strong> euro
					</RbComparisonCell>
					<RbComparisonCell>
						<strong>160</strong> euro
					</RbComparisonCell>
				</RbComparisonRow>
			</RbComparisonGroup>
		</RbComparisonTable>
	</RbComparison>
);
