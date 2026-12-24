import {
	RuiComposer,
	RuiComposerFooter,
	RuiComposerInput,
	RuiComposerSend,
	type RuiComposerStatus,
} from '@ecopages/radiant-ui/composer';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type ComposerArgs = { placeholder: string; status: RuiComposerStatus; error: string };

export const meta = {
	args: { placeholder: 'Write a message', status: 'ready', error: '' },
	argTypes: {
		placeholder: { control: { type: 'text' } },
		status: {
			control: { type: 'select' },
			options: ['ready', 'sending', 'streaming', 'error'] as const satisfies readonly RuiComposerStatus[],
		},
		error: { control: { type: 'text' } },
	},
	render: (args) => (
		<RuiComposer
			label="Message"
			placeholder={args.placeholder}
			status={args.status}
			error={args.error}
			style="inline-size: min(100%, 36rem)"
			on:submit={(event: SubmitEvent) => event.preventDefault()}
		/>
	),
} satisfies DocsMeta<ComposerArgs>;

type Story = DocsStory<ComposerArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'composer/default' } } });

export const Failed: Story = docsStory(meta, {
	args: { status: 'error', error: 'Not sent. Check your connection and try again.' },
	parameters: { docs: { id: 'composer/failed' } },
});

export const WithoutStop: Story = docsStory(meta, {
	render: (args) => (
		<RuiComposer
			status={args.status}
			error={args.error}
			style="inline-size: min(100%, 36rem)"
			on:submit={(event: SubmitEvent) => event.preventDefault()}
		>
			<RuiComposerInput label="Message" placeholder={args.placeholder} value="Is the kiln free?" />
			<RuiComposerFooter>
				<RuiComposerSend />
			</RuiComposerFooter>
		</RuiComposer>
	),
	args: { status: 'sending' },
	parameters: { docs: { id: 'composer/without-stop' } },
});
