import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { isStaticSsrPreview } from '@/lib/storybook-ssr';
import { RuiFileUpload, RuiFileUploadElement } from './index';

const meta = {
	title: 'Components/File Upload',
	component: RuiFileUpload,
	parameters: {
		radiant: {
			element: RuiFileUploadElement,
			cssImports: ['../../../styles/primitives.css', '../progress/progress.css', './file-upload.css'],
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

export const Uploading: Story = {
	play: ({ canvasElement }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const host = canvasElement.querySelector('rui-file-upload')!;
		const [waiting, moving, failed] = ['agenda.pdf', 'minutes.pdf', 'budget.pdf'].map(
			(name) => new File(['x'.repeat(24_000)], name, { type: 'application/pdf' }),
		);
		host.files = [waiting, moving, failed];
		host.report(moving, { progress: 60 });
		host.report(failed, { error: 'The connection was lost.' });
	},
};
