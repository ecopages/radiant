import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { isStaticSsrPreview } from '@/lib/storybook-ssr';
import { RuiFileUpload, RuiFileUploadElement } from './index';

const meta = {
	title: 'Components/File Upload',
	component: RuiFileUpload,
	parameters: {
		radiant: {
			element: RuiFileUploadElement,
			cssImports: [
				'../../../styles/primitives.css',
				'../button/button.css',
				'../progress/progress.css',
				'../attachment/attachment.css',
				'./file-upload.css',
			],
		},
	},
	args: { name: 'documents', multiple: true, children: 'Drop files here, or browse' },
	render: (args) => (
		<div class="max-w-md">
			<RuiFileUpload {...args} />
		</div>
	),
} satisfies Meta<typeof RuiFileUpload>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = { args: { disabled: true } };

/** One upload is done, one goes on and one failed. */
export const Uploading: Story = {
	args: {
		uploadTexts: { error: 'The connection was lost.' },
		upload: async (file, { report }) => {
			if (file.name === 'agenda.pdf') return 'key';
			if (file.name === 'budget.pdf') throw new Error('Offline');
			report(60);
			return new Promise(() => {});
		},
	},
	play: ({ canvasElement }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const host = canvasElement.querySelector('rui-file-upload')!;
		host.files = ['agenda.pdf', 'minutes.pdf', 'budget.pdf'].map(
			(name) => new File(['x'.repeat(24_000)], name, { type: 'application/pdf' }),
		);
	},
};
