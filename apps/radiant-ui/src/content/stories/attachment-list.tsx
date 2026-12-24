import {
	RuiAttachmentInput,
	RuiAttachmentList,
	type AttachmentUploadOptions,
} from '@ecopages/radiant-ui/attachment-list';
import {
	RuiComposer,
	RuiComposerAttachments,
	RuiComposerFooter,
	RuiComposerInput,
	RuiComposerSend,
	RuiComposerTools,
} from '@ecopages/radiant-ui/composer';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type AttachmentListArgs = { multiple: boolean; accept: string; maxFiles: number };

/** Stands for a server: it takes five seconds, and refuses every other file once. */
async function pretendUpload(file: File, { signal, report }: AttachmentUploadOptions): Promise<string> {
	const isRefused = !refused.has(file) && refused.size % 2 === 1;
	refused.add(file);
	for (let percent = 0; percent <= 100; percent += 10) {
		report(percent);
		await new Promise((resolve) => setTimeout(resolve, 500));
		signal.throwIfAborted();
		if (isRefused && percent === 50) throw new Error('Refused');
	}
	return file.name;
}
const refused = new Set<File>();

function draw(args: AttachmentListArgs, upload?: typeof pretendUpload) {
	return (
		<RuiComposer
			enctype="multipart/form-data"
			style="inline-size: min(100%, 36rem)"
			on:submit={(event: SubmitEvent) => event.preventDefault()}
		>
			<RuiComposerAttachments>
				<RuiAttachmentList maxFiles={args.maxFiles} upload={upload} />
			</RuiComposerAttachments>
			<RuiComposerInput label="Message" placeholder="Write a message, or drop a file" />
			<RuiComposerFooter>
				<RuiComposerTools>
					<RuiAttachmentInput
						label="Add files"
						name="files"
						multiple={args.multiple}
						accept={args.accept || undefined}
					/>
				</RuiComposerTools>
				<RuiComposerSend />
			</RuiComposerFooter>
		</RuiComposer>
	);
}

export const meta = {
	args: { multiple: true, accept: '', maxFiles: 0 },
	argTypes: {
		multiple: { control: { type: 'boolean' } },
		accept: { control: { type: 'text' } },
		maxFiles: { control: { type: 'number' } },
	},
	render: (args) => draw(args),
} satisfies DocsMeta<AttachmentListArgs>;

type Story = DocsStory<AttachmentListArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'attachment-list/default' } } });

export const Uploading: Story = docsStory(meta, {
	parameters: { docs: { id: 'attachment-list/uploading' } },
	render: (args) => draw(args, pretendUpload),
});
