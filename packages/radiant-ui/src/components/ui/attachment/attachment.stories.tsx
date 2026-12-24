import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiIconX } from '@/lib/icons';
import { RuiButton } from '../button';
import {
	RuiAttachment,
	RuiAttachmentActions,
	RuiAttachmentContent,
	RuiAttachmentDetail,
	RuiAttachmentGroup,
	RuiAttachmentName,
	RuiAttachmentTrigger,
} from './attachment';

const meta = {
	title: 'Components/Attachment',
	component: RuiAttachment,
	parameters: { radiant: { cssImports: ['./attachment.css', '../button/button.css', '../progress/progress.css'] } },
	args: { name: 'schedule.pdf', detail: '240 kB' },
} satisfies Meta<typeof RuiAttachment>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Link: Story = { args: { href: '#file' } };

export const States: Story = {
	render: () => (
		<RuiAttachmentGroup aria-label="Files to send">
			<RuiAttachment
				as="li"
				name="glaze.jpg"
				detail="1.2 MB"
				state="waiting"
				actions={<Remove name="glaze.jpg" />}
			/>
			<RuiAttachment
				as="li"
				name="kiln.mp4"
				detail="48 MB"
				state="uploading"
				progress={64}
				actions={<Remove name="kiln.mp4" />}
			/>
			<RuiAttachment
				as="li"
				name="shelves.jpg"
				detail="2 MB"
				state="failed"
				stateText="The connection was lost."
				actions={[
					<RuiButton size="sm" variant="ghost" aria-label="Try again: shelves.jpg">
						Try again
					</RuiButton>,
					<Remove name="shelves.jpg" />,
				]}
			/>
			<RuiAttachment
				as="li"
				name="schedule.pdf"
				detail="240 kB"
				state="done"
				actions={<Remove name="schedule.pdf" />}
			/>
		</RuiAttachmentGroup>
	),
};

/** The parts, written out, with a button that opens a preview in place of a link. */
export const Composed: Story = {
	render: () => (
		<RuiAttachment name="schedule.pdf">
			<RuiAttachmentContent>
				<RuiAttachmentName>
					<RuiAttachmentTrigger>schedule.pdf</RuiAttachmentTrigger>
				</RuiAttachmentName>
				<RuiAttachmentDetail>240 kB, added by Grace</RuiAttachmentDetail>
			</RuiAttachmentContent>
			<RuiAttachmentActions>
				<Remove name="schedule.pdf" />
			</RuiAttachmentActions>
		</RuiAttachment>
	),
};

function Remove({ name }: { name: string }) {
	return (
		<RuiButton size="sm" variant="ghost" square aria-label={`Remove ${name}`}>
			<RuiIconX />
		</RuiButton>
	);
}
