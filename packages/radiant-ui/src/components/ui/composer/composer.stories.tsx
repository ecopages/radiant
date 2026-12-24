import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiButton } from '../button';
import { RuiIconPlus } from '@/lib/icons';
import { RuiMessageAttachment } from '../message';
import { RuiComposer } from './composer';
import { RuiComposer as RuiComposerElement } from './composer.script';

const meta = {
	title: 'Components/Composer',
	component: RuiComposer,
	parameters: {
		radiant: {
			element: RuiComposerElement,
			cssImports: ['./composer.css', '../button/button.css', '../message/message.css'],
		},
	},
	args: {
		label: 'Message',
		placeholder: 'Write a message',
		style: 'max-inline-size: 40rem',
		'on:submit': (event: SubmitEvent) => event.preventDefault(),
	},
} satisfies Meta<typeof RuiComposer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithTools: Story = {
	args: {
		value: 'Here is the schedule.',
		attachments: <RuiMessageAttachment name="schedule.pdf" detail="240 kB" />,
		tools: (
			<RuiButton size="sm" variant="ghost" square aria-label="Add a file">
				<RuiIconPlus />
			</RuiButton>
		),
	},
};

export const Sending: Story = { args: { value: 'Is the kiln free?', status: 'sending' } };

export const Streaming: Story = { args: { status: 'streaming' } };

export const Failed: Story = {
	args: { value: 'Is the kiln free?', status: 'error', error: 'Not sent. Check your connection and try again.' },
};

/** An editor that keeps its text in a hidden input, which the form and the composer read. */
export const OwnEditor: Story = {
	args: {
		field: (
			<div on:input={copyToInput}>
				<div
					contenteditable="true"
					role="textbox"
					aria-multiline="true"
					aria-label="Message"
					data-composer-field
					style="min-block-size: 3rem; padding: 0.25rem 0.5rem; outline: none"
				/>
				<input type="hidden" name="message" />
			</div>
		),
	},
};

function copyToInput(event: InputEvent): void {
	const editor = event.currentTarget as HTMLElement;
	editor.querySelector('input')!.value = editor.querySelector('[contenteditable]')!.textContent ?? '';
}
