import { RuiButton } from '@ecopages/radiant-ui/button';
import { RbSpotlight } from '@ecopages/radiant-blocks/spotlight';
import { Picture } from '../picture';

export const SpotlightExample = () => (
	<RbSpotlight
		eyebrow="New book"
		title="A Chair Is a Promise"
		description="Eleven repairs, and what each one said about the people who sat there."
		media={<Picture label="Cover of A Chair Is a Promise" ratio="4 / 5" />}
		details={['192 pages', 'Paperback', '22 euro']}
		quote={{ text: 'I fixed my kitchen stool on page forty.', source: 'Grace, reader' }}
		actions={[
			<RuiButton href="#order">Order the book</RuiButton>,
			<RuiButton href="#sample" variant="outline">
				Read a chapter
			</RuiButton>,
		]}
	/>
);
