import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { expect, userEvent } from 'storybook/test';
import { isStaticSsrPreview } from '@/lib/storybook-ssr';
import { RuiContextMenu, RuiContextMenuElement } from './index';

const meta = {
	title: 'Components/Context Menu',
	component: RuiContextMenu,
	parameters: {
		radiant: {
			element: RuiContextMenuElement,
			cssImports: [
				'../../../styles/primitives.css',
				'../separator/separator.css',
				'../menu-button/menu-button.css',
				'./context-menu.css',
			],
		},
	},
	args: {
		label: 'File',
		items: [
			{ value: 'open', label: 'Open' },
			{ value: 'rename', label: 'Rename' },
			{
				value: 'share',
				label: 'Share',
				items: [
					{ value: 'mail', label: 'Mail' },
					{ value: 'link', label: 'Copy link' },
				],
			},
			{ type: 'separator' },
			{ value: 'delete', label: 'Delete' },
		],
		children: (
			<div
				tabIndex={0}
				class="grid h-40 max-w-md place-items-center rounded-container border border-dashed border-border text-sm text-on-surface"
			>
				Right-click, hold, or press Shift+F10
			</div>
		),
	},
} satisfies Meta<typeof RuiContextMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const area = canvasElement.querySelector<HTMLElement>('[tabindex="0"]')!;
		const menu = canvasElement.querySelector<HTMLElement>('[role="menu"]')!;

		await step('opens on a secondary click and closes on Escape', async () => {
			await userEvent.pointer({ keys: '[MouseRight]', target: area });
			await expect(menu.hidden).toBe(false);
			await userEvent.keyboard('{Escape}');
			await expect(menu.hidden).toBe(true);
		});
	},
};
