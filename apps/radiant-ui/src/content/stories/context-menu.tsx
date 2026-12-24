import { RuiContextMenu } from '@ecopages/radiant-ui/context-menu';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type ContextMenuArgs = { disabled: boolean };

export const meta = {
	args: { disabled: false },
	argTypes: { disabled: { control: { type: 'boolean' } } },
	render: (args) => (
		<RuiContextMenu
			disabled={args.disabled}
			label="File"
			items={[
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
			]}
		>
			<div
				tabIndex={0}
				style="display: grid; place-items: center; inline-size: min(100%, 24rem); block-size: 9rem; border: 1px dashed var(--border); border-radius: var(--radius-container); font-size: var(--text-sm)"
			>
				Right-click, hold, or press Shift+F10
			</div>
		</RuiContextMenu>
	),
} satisfies DocsMeta<ContextMenuArgs>;

type Story = DocsStory<ContextMenuArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'context-menu/default' } } });
