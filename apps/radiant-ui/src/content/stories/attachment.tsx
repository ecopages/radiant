import { RuiAttachment, RuiAttachmentGroup, type RuiAttachmentState } from '@ecopages/radiant-ui/attachment';
import { RuiButton } from '@ecopages/radiant-ui/button';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type AttachmentArgs = { name: string; description: string; state: RuiAttachmentState; progress: number };

export const meta = {
	args: { name: 'schedule.pdf', description: '240 kB', state: 'uploading', progress: 40 },
	argTypes: {
		name: { control: { type: 'text' } },
		description: { control: { type: 'text' } },
		state: {
			control: { type: 'select' },
			options: ['waiting', 'uploading', 'stopped', 'error', 'done'] as const satisfies readonly RuiAttachmentState[],
		},
		progress: { control: { type: 'number' } },
	},
	render: (args) => <RuiAttachment {...args} />,
} satisfies DocsMeta<AttachmentArgs>;

type Story = DocsStory<AttachmentArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'attachment/default' } } });

export const States: Story = docsStory(meta, {
	parameters: { docs: { id: 'attachment/states' } },
	render: () => (
		<RuiAttachmentGroup aria-label="Files to send">
			<RuiAttachment as="li" name="glaze.jpg" description="1.2 MB" state="waiting" />
			<RuiAttachment as="li" name="kiln.mp4" description="48 MB" state="uploading" progress={64} />
			<RuiAttachment
				as="li"
				name="shelves.jpg"
				description="2 MB"
				state="error"
				stateText="The connection was lost."
				actions={
					<RuiButton size="sm" variant="ghost" aria-label="Try again: shelves.jpg">
						Try again
					</RuiButton>
				}
			/>
			<RuiAttachment as="li" name="schedule.pdf" description="240 kB" state="done" />
		</RuiAttachmentGroup>
	),
});
