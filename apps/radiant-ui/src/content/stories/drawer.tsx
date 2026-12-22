import { RuiButton } from '@ecopages/radiant-ui/button';
import {
	RuiDrawer,
	RuiDrawerActions,
	RuiDrawerBody,
	RuiDrawerClose,
	RuiDrawerHandle,
	RuiDrawerTitle,
	type RuiDrawerSide,
} from '@ecopages/radiant-ui/drawer';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type DrawerArgs = { side: RuiDrawerSide };

function openDrawer(event: Event): void {
	const drawer = (event.currentTarget as HTMLElement).parentElement?.querySelector('rui-drawer');
	if (drawer) {
		drawer.open = true;
	}
}

export const meta = {
	args: { side: 'right' },
	argTypes: { side: { control: { type: 'select' }, options: ['left', 'right', 'top', 'bottom'] } },
	render: ({ side }) => (
		<div>
			<RuiButton type="button" on:click={openDrawer}>
				Show filters
			</RuiButton>
			<RuiDrawer side={side}>
				<RuiDrawerHandle />
				<RuiDrawerClose />
				<RuiDrawerTitle>Filters</RuiDrawerTitle>
				<RuiDrawerBody>Narrow the list by status, owner or date.</RuiDrawerBody>
				<RuiDrawerActions>
					<RuiDrawerClose>Cancel</RuiDrawerClose>
					<RuiButton type="button">Apply</RuiButton>
				</RuiDrawerActions>
			</RuiDrawer>
		</div>
	),
} satisfies DocsMeta<DrawerArgs>;

type Story = DocsStory<DrawerArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'drawer/default' } } });

export const Bottom: Story = docsStory(meta, {
	args: { side: 'bottom' },
	parameters: { docs: { id: 'drawer/bottom' } },
});
