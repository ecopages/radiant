import { RuiOneTimeCode } from '@ecopages/radiant-ui/one-time-code';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type OneTimeCodeArgs = { length: number; disabled: boolean };

export const meta = {
	args: { length: 6, disabled: false },
	argTypes: { length: { control: { type: 'number' } }, disabled: { control: { type: 'boolean' } } },
	render: (args) => (
		<RuiOneTimeCode name="code" length={args.length} disabled={args.disabled} aria-label="Code from your message" />
	),
} satisfies DocsMeta<OneTimeCodeArgs>;

type Story = DocsStory<OneTimeCodeArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'one-time-code/default' } } });

export const LettersAndDigits: Story = docsStory(meta, {
	parameters: { docs: { id: 'one-time-code/letters-and-digits' } },
	render: () => (
		<RuiOneTimeCode name="recovery" length={8} characters="letters-and-digits" aria-label="Recovery code" />
	),
});
