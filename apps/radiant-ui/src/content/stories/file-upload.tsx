import { RuiFileUpload } from '@ecopages/radiant-ui/file-upload';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type FileUploadArgs = { multiple: boolean; disabled: boolean; accept: string; children: string };

export const meta = {
	args: { multiple: true, disabled: false, accept: '', children: 'Drop files here, or browse' },
	argTypes: {
		multiple: { control: { type: 'boolean' } },
		disabled: { control: { type: 'boolean' } },
		accept: { control: { type: 'text' } },
		children: { control: { type: 'text' } },
	},
	render: (args) => (
		<div style="inline-size: min(100%, 26rem)">
			<RuiFileUpload name="documents" multiple={args.multiple} disabled={args.disabled} accept={args.accept}>
				{args.children}
			</RuiFileUpload>
		</div>
	),
} satisfies DocsMeta<FileUploadArgs>;

type Story = DocsStory<FileUploadArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'file-upload/default' } } });
