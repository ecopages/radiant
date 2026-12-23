import { RuiConversation } from '@ecopages/radiant-ui/conversation';
import { RuiMessage, RuiMessageBubble, RuiMessageContent, RuiMessageMarker } from '@ecopages/radiant-ui/message';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type ConversationArgs = { label: string };

const messages = [
	{ text: 'The kiln is free on Thursday. Shall I book it?' },
	{ text: 'Yes please, all afternoon.', own: true },
	{ text: 'Booked. Bring the glaze tests, so we can fire them in the same load.' },
	{ text: 'I will. How many shelves do we have?', own: true },
	{ text: 'Four, and one is half full already.' },
	{ text: 'The clay arrives a day early, by the way.' },
];

export const meta = {
	args: { label: 'Studio' },
	argTypes: { label: { control: { type: 'text' } } },
	render: (args) => (
		<RuiConversation
			label={args.label}
			style="block-size: 18rem; inline-size: min(100%, 32rem); border: 1px solid var(--border)"
		>
			<RuiMessageMarker>Tuesday 3 March</RuiMessageMarker>
			{messages.map(({ text, own }) => (
				<RuiMessage own={own}>
					<RuiMessageContent>
						<RuiMessageBubble>{text}</RuiMessageBubble>
					</RuiMessageContent>
				</RuiMessage>
			))}
		</RuiConversation>
	),
} satisfies DocsMeta<ConversationArgs>;

type Story = DocsStory<ConversationArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'conversation/default' } } });
