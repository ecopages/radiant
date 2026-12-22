import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { expect, userEvent } from 'storybook/test';
import { isStaticSsrPreview } from '@/lib/storybook-ssr';
import { RuiButton } from '../button';
import {
	RuiDrawer,
	RuiDrawerActions,
	RuiDrawerBody,
	RuiDrawerClose,
	RuiDrawerElement,
	RuiDrawerHandle,
	RuiDrawerTitle,
	type RuiDrawerSide,
} from './index';

function openNextDrawer(event: Event): void {
	const drawer = (event.currentTarget as HTMLElement).parentElement?.querySelector('rui-drawer');
	if (drawer) {
		drawer.open = true;
	}
}

const meta = {
	title: 'Components/Drawer',
	component: RuiDrawer,
	parameters: {
		radiant: {
			element: RuiDrawerElement,
			cssImports: ['../button/button.css', '../dialog/dialog.css', './drawer.css'],
		},
	},
	args: { open: false, side: 'right' },
	argTypes: { side: { control: 'select', options: ['left', 'right', 'top', 'bottom'] } },
	render: ({ open, side }) => (
		<div>
			<RuiButton type="button" on:click={openNextDrawer}>
				Show filters
			</RuiButton>
			<RuiDrawer open={open} side={side}>
				<RuiDrawerHandle />
				<RuiDrawerClose />
				<RuiDrawerTitle>Filters</RuiDrawerTitle>
				<RuiDrawerBody>
					<p>Narrow the list by status, owner or date.</p>
				</RuiDrawerBody>
				<RuiDrawerActions>
					<RuiDrawerClose>Cancel</RuiDrawerClose>
					<RuiButton type="button">Apply</RuiButton>
				</RuiDrawerActions>
			</RuiDrawer>
		</div>
	),
} satisfies Meta<typeof RuiDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ canvasElement, step }) => {
		const host = canvasElement.querySelector('rui-drawer');
		if (isStaticSsrPreview(canvasElement) || !host) return;
		const trigger = canvasElement.querySelector('button') as HTMLButtonElement;

		await step('opens and takes focus', async () => {
			await userEvent.click(trigger);
			await expect(host).toHaveAttribute('open');
			await expect(host.contains(document.activeElement)).toBe(true);
		});

		await step('Escape closes it and returns focus', async () => {
			await userEvent.keyboard('{Escape}');
			await expect(host).not.toHaveAttribute('open');
			await expect(trigger).toHaveFocus();
		});
	},
};

const openFrom = (side: RuiDrawerSide): Story => ({ args: { open: true, side } });

export const Left: Story = openFrom('left');
export const Right: Story = openFrom('right');
export const Top: Story = openFrom('top');
export const Bottom: Story = openFrom('bottom');
