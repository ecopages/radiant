import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import './notice.css';
import { RbNotice, RbNoticeAction, RbNoticeText } from './notice';

const meta = {
	title: 'Blocks/Notice',
	component: RbNotice,
	args: {
		text: 'The workshop is closed until 20 March. Letters are still answered.',
		action: <a href="#letters">Write one</a>,
	},
	argTypes: {
		align: { control: 'inline-radio', options: ['start', 'center'] },
		arrangement: { control: 'inline-radio', options: ['bar', 'inset'] },
	},
} satisfies Meta<typeof RbNotice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Personal: Story = {};

export const Product: Story = {
	args: { text: 'Booking by the hour is here.', action: <a href="#hours">See how it works</a>, align: 'center' },
};

export const Inset: Story = { args: { arrangement: 'inset', action: undefined } };

export const Composed: Story = {
	args: {
		text: undefined,
		action: undefined,
		children: [
			<RbNoticeText>The workshop is closed until 20 March.</RbNoticeText>,
			<RbNoticeAction>
				<a href="#letters">Write a letter</a>
			</RbNoticeAction>,
			<RbNoticeAction>
				<a href="#hours">See the hours</a>
			</RbNoticeAction>,
		],
	},
};
