import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { isStaticSsrPreview } from '@/lib/storybook-ssr';
import {
	RuiComposer,
	RuiComposerAttachments,
	RuiComposerFooter,
	RuiComposerInput,
	RuiComposerSend,
	RuiComposerTools,
} from '../composer';
import { RuiAttachmentInput, RuiAttachmentList, RuiAttachmentListElement } from './index';

const meta = {
	title: 'Components/Attachment List',
	component: RuiAttachmentList,
	parameters: {
		radiant: {
			element: RuiAttachmentListElement,
			cssImports: [
				'../../../styles/primitives.css',
				'../button/button.css',
				'../progress/progress.css',
				'../attachment/attachment.css',
				'../composer/composer.css',
				'./attachment-list.css',
			],
		},
	},
	render: (args) => (
		<RuiComposer
			enctype="multipart/form-data"
			style="max-inline-size: 40rem"
			on:submit={(event: SubmitEvent) => event.preventDefault()}
		>
			<RuiComposerAttachments>
				<RuiAttachmentList {...args} />
			</RuiComposerAttachments>
			<RuiComposerInput label="Message" placeholder="Write a message, or drop a file" />
			<RuiComposerFooter>
				<RuiComposerTools>
					<RuiAttachmentInput label="Add files" name="files" multiple />
				</RuiComposerTools>
				<RuiComposerSend />
			</RuiComposerFooter>
		</RuiComposer>
	),
} satisfies Meta<typeof RuiAttachmentList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** One upload is done, one goes on and one failed. */
export const Uploading: Story = {
	args: {
		upload: async (file, { report }) => {
			if (file.name === 'glaze.txt') return 'key';
			if (file.name === 'shelves.txt') throw new Error('Refused');
			report(60);
			return new Promise(() => {});
		},
	},
	play: ({ canvasElement }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		canvasElement.querySelector('rui-attachment-list')!.files = ['glaze.txt', 'kiln.txt', 'shelves.txt'].map(
			(name) => new File(['x'.repeat(24_000)], name, { type: 'text/plain' }),
		);
	},
};
