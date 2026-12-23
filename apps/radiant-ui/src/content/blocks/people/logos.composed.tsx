import { RbLogo, RbLogos, RbLogosItems, RbLogosLabel } from '@ecopages/radiant-blocks/logos';
import { Mark } from '../mark';

export const LogosComposed = () => (
	<RbLogos>
		<RbLogosLabel>Written about in</RbLogosLabel>
		<RbLogosItems>
			<RbLogo name="The Slow Paper" ratio={5}>
				<Mark width={120} />
			</RbLogo>
			<RbLogo name="Atelier" ratio={3}>
				<Mark width={72} />
			</RbLogo>
		</RbLogosItems>
		<p>
			<a href="#press">Read what they wrote</a>
		</p>
	</RbLogos>
);
