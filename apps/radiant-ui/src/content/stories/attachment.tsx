import {
	RuiAttachment,
	RuiAttachmentGroup,
	RuiAttachmentRemove,
	RuiAttachmentRetry,
	RuiAttachmentStop,
	type RuiAttachmentState,
} from '@ecopages/radiant-ui/attachment';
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
			<RuiAttachment
				as="li"
				name="kiln.mp4"
				description="48 MB"
				state="uploading"
				progress={64}
				actions={[
					<RuiAttachmentStop label="Stop upload: kiln.mp4" />,
					<RuiAttachmentRemove label="Remove kiln.mp4" />,
				]}
			/>
			<RuiAttachment
				as="li"
				name="bowls.mov"
				description="12 MB"
				state="stopped"
				actions={[
					<RuiAttachmentRetry label="Try again: bowls.mov" />,
					<RuiAttachmentRemove label="Remove bowls.mov" />,
				]}
			/>
			<RuiAttachment
				as="li"
				name="shelves.jpg"
				description="2 MB"
				state="error"
				stateText="The connection was lost."
				actions={[
					<RuiAttachmentRetry label="Try again: shelves.jpg" />,
					<RuiAttachmentRemove label="Remove shelves.jpg" />,
				]}
			/>
			<RuiAttachment as="li" name="schedule.pdf" description="240 kB" state="done" />
		</RuiAttachmentGroup>
	),
});
