import { RuiAvatar } from '@ecopages/radiant-ui/avatar';
import { RuiButton } from '@ecopages/radiant-ui/button';
import {
	RuiMessage,
	RuiMessageActions,
	RuiMessageBubble,
	RuiMessageContent,
	RuiMessageHeader,
	RuiMessageMarker,
	RuiMessageMedia,
} from '@ecopages/radiant-ui/message';
import type { JsxRenderable } from '@ecopages/jsx';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type MessageArgs = { text: string; own: boolean };

function List({ children }: { children?: JsxRenderable }) {
	return (
		<ul
			role="list"
			style="display: grid; gap: var(--space-5); margin: 0; padding: 0; inline-size: min(100%, 36rem)"
		>
			{children}
		</ul>
	);
}

export const meta = {
	args: { text: 'The kiln is free on Thursday. Shall I book it?', own: false },
	argTypes: { text: { control: { type: 'text' } }, own: { control: { type: 'boolean' } } },
	render: (args) => (
		<List>
			<RuiMessage own={args.own}>
				<RuiMessageMedia>
					<RuiAvatar alt="" fallback="G" size="sm" />
				</RuiMessageMedia>
				<RuiMessageContent>
					<RuiMessageHeader>
						Grace <time datetime="2026-03-14T09:12">09:12</time>
					</RuiMessageHeader>
					<RuiMessageBubble>{args.text}</RuiMessageBubble>
				</RuiMessageContent>
			</RuiMessage>
		</List>
	),
} satisfies DocsMeta<MessageArgs>;

type Story = DocsStory<MessageArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'message/default' } } });

export const Answer: Story = docsStory(meta, {
	parameters: { docs: { id: 'message/answer' } },
	render: () => (
		<List>
			<RuiMessage>
				<RuiMessageContent>
					<RuiMessageBubble variant="plain">
						Fire the glaze in two steps. Hold it at the lower temperature first, so the gases can leave.
						Then let the kiln cool on its own, which takes most of a day.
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
			</RuiMessage>
		</List>
	),
});

export const Marker: Story = docsStory(meta, {
	parameters: { docs: { id: 'message/marker' } },
	render: () => (
		<List>
			<RuiMessageMarker>Tuesday 3 March</RuiMessageMarker>
			<RuiMessageMarker highlight>New messages</RuiMessageMarker>
		</List>
	),
});
