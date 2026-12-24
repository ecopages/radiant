import { RuiCard, RuiCardContent, RuiCardHeader, RuiCardMedia, RuiCardTitle } from '@ecopages/radiant-ui/card';
import { RbGrid } from '@ecopages/radiant-blocks/grid';
import { Picture } from '../picture';

export const GridExample = () => (
	<RbGrid
		title="From the kiln"
		items={[
			<RuiCard interactive>
				<RuiCardMedia>
					<Picture label="Three mugs on a shelf" />
				</RuiCardMedia>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#mugs">Mugs</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Thrown thin, glazed twice.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardMedia>
					<Picture label="A stack of bowls" />
				</RuiCardMedia>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#bowls">Bowls</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>For soup, or for keys.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardMedia>
					<Picture label="A tall vase by a window" />
				</RuiCardMedia>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#vases">Vases</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Tall enough for one branch.</RuiCardContent>
			</RuiCard>,
			<RuiCard interactive>
				<RuiCardMedia>
					<Picture label="Plates drying on a rack" />
				</RuiCardMedia>
				<RuiCardHeader>
					<RuiCardTitle as="h3">
						<a href="#plates">Plates</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>No two quite round.</RuiCardContent>
			</RuiCard>,
		]}
	/>
);
