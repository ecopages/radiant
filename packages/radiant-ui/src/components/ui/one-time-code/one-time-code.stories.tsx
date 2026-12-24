import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiOneTimeCode } from './one-time-code';
import { RuiOneTimeCode as RuiOneTimeCodeElement } from './one-time-code.script';

const meta = {
	title: 'Components/One-Time Code',
	component: RuiOneTimeCode,
	parameters: { radiant: { element: RuiOneTimeCodeElement, cssImports: ['./one-time-code.css'] } },
	args: { name: 'code', 'aria-label': 'Code from your message' },
} satisfies Meta<typeof RuiOneTimeCode>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Filled: Story = { args: { value: '493027' } };

export const LettersAndDigits: Story = { args: { characters: 'letters-and-digits', length: 8 } };

export const Disabled: Story = { args: { disabled: true, value: '4930' } };
