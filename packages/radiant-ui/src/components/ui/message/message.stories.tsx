import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiAttachment } from '../attachment';
import { RuiAvatar } from '../avatar';
import { RuiButton } from '../button';
import {
	RuiMessage,
	RuiMessageActions,
	RuiMessageBubble,
	RuiMessageContent,
	RuiMessageHeader,
	RuiMessageMarker,
	RuiMessageMedia,
} from './message';

const meta = {
	title: 'Components/Message',
	component: RuiMessage,
	parameters: {
		radiant: {
			cssImports: [
				'./message.css',
				'../attachment/attachment.css',
				'../avatar/avatar.css',
				'../button/button.css',
			],
		},
	},
	render: (args) => (
		<ul role="list" style="display: grid; gap: var(--space-5); margin: 0; padding: 0; max-inline-size: 40rem">
			<RuiMessage {...args} />
		</ul>
	),
} satisfies Meta<typeof RuiMessage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
	args: {
		children: (
			<>
				<RuiMessageMedia>
					<RuiAvatar alt="" fallback="G" size="sm" />
				</RuiMessageMedia>
				<RuiMessageContent>
					<RuiMessageHeader>
						Grace <time datetime="2026-03-14T09:12">09:12</time>
					</RuiMessageHeader>
					<RuiMessageBubble>The kiln is free on Thursday. Shall I book it?</RuiMessageBubble>
				</RuiMessageContent>
			</>
		),
	},
};

export const Own: Story = {
	args: {
		own: true,
		children: (
			<RuiMessageContent>
				<RuiMessageBubble>Yes please, all afternoon.</RuiMessageBubble>
			</RuiMessageContent>
		),
	},
};

export const LongAnswer: Story = {
	args: {
		children: (
			<RuiMessageContent>
				<RuiMessageBubble variant="plain">
					<p>Fire the glaze in two steps. Hold it at the lower temperature first, so the gases can leave.</p>
					<p>Then let the kiln cool on its own, which takes most of a day.</p>
				</RuiMessageBubble>
				<RuiMessageActions>
					<RuiButton size="sm" variant="ghost">
						Copy
					</RuiButton>
					<RuiButton size="sm" variant="ghost">
						Try again
					</RuiButton>
				</RuiMessageActions>
			</RuiMessageContent>
		),
	},
};

export const Attachments: Story = {
	args: {
		own: true,
		children: (
			<RuiMessageContent>
				<RuiAttachment name="firing-schedule-for-the-large-kiln.pdf" description="240 kB" href="#file" />
				<RuiMessageBubble>Here is last year's schedule.</RuiMessageBubble>
			</RuiMessageContent>
		),
	},
};

export const Markers: Story = {
	render: () => (
		<ul role="list" style="margin: 0; padding: 0">
			<RuiMessageMarker>Tuesday 3 March</RuiMessageMarker>
			<RuiMessageMarker highlight>New messages</RuiMessageMarker>
		</ul>
	),
};
