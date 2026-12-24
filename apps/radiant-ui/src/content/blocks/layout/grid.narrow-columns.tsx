import { RbGrid } from '@ecopages/radiant-blocks/grid';
import { Picture } from '../picture';

export const GridNarrowColumns = () => (
	<RbGrid
		style="--rb-grid-column: 9rem; --rb-grid-gap: var(--space-2)"
		items={['Drying bowls', 'Two wheels', 'An open kiln', 'Glaze tests', 'A full shelf', 'The front door'].map(
			(label) => (
				<Picture label={label} />
			),
		)}
	/>
);
