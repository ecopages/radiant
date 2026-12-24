import { RuiAttachment, RuiAttachmentGroup, type RuiAttachmentState } from '@ecopages/radiant-ui/attachment';
import { RuiButton } from '@ecopages/radiant-ui/button';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type AttachmentArgs = { name: string; detail: string; state: RuiAttachmentState; progress: number };

export const meta = {
	args: { name: 'schedule.pdf', detail: '240 kB', state: 'uploading', progress: 40 },
	argTypes: {
		name: { control: { type: 'text' } },
		detail: { control: { type: 'text' } },
		state: {
			control: { type: 'select' },
			options: ['waiting', 'uploading', 'failed', 'done'] as const satisfies readonly RuiAttachmentState[],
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
			<RuiAttachment as="li" name="glaze.jpg" detail="1.2 MB" state="waiting" />
			<RuiAttachment as="li" name="kiln.mp4" detail="48 MB" state="uploading" progress={64} />
			<RuiAttachment
				as="li"
				name="shelves.jpg"
				detail="2 MB"
				state="failed"
				stateText="The connection was lost."
				actions={
					<RuiButton size="sm" variant="ghost" aria-label="Try again: shelves.jpg">
						Try again
					</RuiButton>
				}
			/>
			<RuiAttachment as="li" name="schedule.pdf" detail="240 kB" state="done" />
		</RuiAttachmentGroup>
	),
});
