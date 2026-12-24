import { RuiCard, RuiCardContent, RuiCardHeader, RuiCardTitle } from '@ecopages/radiant-ui/card';
import { RbGrid, RbGridIntro, RbGridItem, RbGridItems } from '@ecopages/radiant-blocks/grid';

export const GridComposed = () => (
	<RbGrid>
		<RbGridIntro title="From the kiln" />
		<RbGridItems>
			<RbGridItem>
				<RuiCard interactive>
					<RuiCardHeader>
						<RuiCardTitle as="h3">
							<a href="#mugs">Mugs</a>
						</RuiCardTitle>
					</RuiCardHeader>
					<RuiCardContent>Thrown thin, glazed twice.</RuiCardContent>
				</RuiCard>
			</RbGridItem>
			<RbGridItem>
				<RuiCard interactive>
					<RuiCardHeader>
						<RuiCardTitle as="h3">
							<a href="#bowls">Bowls</a>
						</RuiCardTitle>
					</RuiCardHeader>
					<RuiCardContent>For soup, or for keys.</RuiCardContent>
				</RuiCard>
			</RbGridItem>
		</RbGridItems>
		<p>
			<a href="#all">Everything from the kiln</a>
		</p>
	</RbGrid>
);
