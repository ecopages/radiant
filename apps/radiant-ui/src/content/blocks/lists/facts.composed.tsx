import {
	RbFact,
	RbFactGroup,
	RbFactGroupTitle,
	RbFactList,
	RbFactName,
	RbFactValue,
	RbFacts,
} from '@ecopages/radiant-blocks/facts';

export const FactsComposed = () => (
	<RbFacts>
		<RbFactGroup>
			<RbFactGroupTitle>Bench</RbFactGroupTitle>
			<p>Sharpened every spring.</p>
			<RbFactList>
				<RbFact>
					<RbFactName>Saw</RbFactName>
					<RbFactValue>A Japanese pull saw</RbFactValue>
				</RbFact>
				<RbFact>
					<RbFactName>Glue</RbFactName>
					<RbFactValue>Hide glue, because it comes apart again</RbFactValue>
				</RbFact>
			</RbFactList>
		</RbFactGroup>
	</RbFacts>
);
