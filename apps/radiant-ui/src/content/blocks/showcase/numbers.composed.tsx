import { RbNumber, RbNumberLabel, RbNumberValue, RbNumbers, RbNumbersItems } from '@ecopages/radiant-blocks/numbers';

export const NumbersComposed = () => (
	<RbNumbers>
		<RbNumbersItems>
			<RbNumber>
				<RbNumberLabel>chairs repaired</RbNumberLabel>
				<RbNumberValue>214</RbNumberValue>
			</RbNumber>
			<RbNumber>
				<RbNumberLabel>that could not be</RbNumberLabel>
				<RbNumberValue>9</RbNumberValue>
			</RbNumber>
		</RbNumbersItems>
		<p>Counted by hand, on the wall by the door.</p>
	</RbNumbers>
);
