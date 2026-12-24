import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiAvatar } from '../avatar';
import { RuiButton } from '../button';
import { RuiComposer } from '../composer';
import { RuiMessage, RuiMessageBubble, RuiMessageContent, RuiMessageMarker, RuiMessageMedia } from '../message';
import { RuiIconChevronDown } from '@/lib/icons';
import {
	RuiConversation,
	RuiConversationJump,
	RuiConversationJumpText,
	RuiConversationMessages,
	RuiConversationScroller,
} from './conversation';
import { RuiConversation as RuiConversationElement } from './conversation.script';

const meta = {
	title: 'Components/Conversation',
	component: RuiConversation,
	parameters: {
		radiant: {
			element: RuiConversationElement,
			cssImports: [
				'./conversation.css',
				'../message/message.css',
				'../composer/composer.css',
				'../avatar/avatar.css',
				'../button/button.css',
			],
		},
	},
	args: {
		label: 'Studio',
		style: 'block-size: 22rem; max-inline-size: 40rem; border: 1px solid var(--border)',
		children: [
			<RuiMessageMarker>Tuesday 3 March</RuiMessageMarker>,
			<Theirs text="The kiln is free on Thursday. Shall I book it?" />,
			<Own text="Yes please, all afternoon." />,
			<Theirs text="Booked. Bring the glaze tests, so we can fire them in the same load." />,
			<RuiMessageMarker highlight>New messages</RuiMessageMarker>,
			<Theirs text="One more thing: the clay arrives a day early." />,
		],
	},
} satisfies Meta<typeof RuiConversation>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LongHistory: Story = {
	args: {
		skipOffscreen: true,
		children: Array.from({ length: 400 }, (_, index) =>
			index % 3 === 0 ? <Own text={`Question ${index}`} /> : <Theirs text={`Answer ${index}`} />,
		),
	},
};

/** The parts, written out: a button above the messages, and an icon in the button that returns to the end. */
export const Composed: Story = {
	render: () => (
		<RuiConversation style="block-size: 14rem; max-inline-size: 40rem; border: 1px solid var(--border)">
			<RuiConversationScroller label="Studio">
				<RuiButton size="sm" variant="ghost">
					Earlier messages
				</RuiButton>
				<RuiConversationMessages>
					<Theirs text="The kiln is free on Thursday. Shall I book it?" />
					<Own text="Yes please, all afternoon." />
					<Theirs text="Booked. Bring the glaze tests, so we can fire them in the same load." />
					<Own text="I will. How many shelves do we have?" />
					<Theirs text="Four, and one is half full already." />
				</RuiConversationMessages>
			</RuiConversationScroller>
			<RuiConversationJump>
				<RuiIconChevronDown />
				<RuiConversationJumpText />
			</RuiConversationJump>
		</RuiConversation>
	),
};

/** Sends and streams a reply in the page alone, to show the two components together. */
export const WithComposer: Story = {
	render: (args) => (
		<div
			style="display: grid; gap: 0.75rem; max-inline-size: 40rem"
			on:submit={(event: SubmitEvent) => {
				event.preventDefault();
				void answer(event.currentTarget as HTMLElement, event.target as HTMLFormElement);
			}}
		>
			<RuiConversation {...args} />
			<RuiComposer label="Message" placeholder="Write a message" />
		</div>
	),
};

function Theirs({ text }: { text: string }) {
	return (
		<RuiMessage>
			<RuiMessageMedia>
				<RuiAvatar alt="Grace" fallback="G" size="sm" />
			</RuiMessageMedia>
			<RuiMessageContent>
				<RuiMessageBubble>{text}</RuiMessageBubble>
			</RuiMessageContent>
		</RuiMessage>
	);
}

function Own({ text }: { text: string }) {
	return (
		<RuiMessage own>
			<RuiMessageContent>
				<RuiMessageBubble>{text}</RuiMessageBubble>
			</RuiMessageContent>
		</RuiMessage>
	);
}

async function answer(root: HTMLElement, form: HTMLFormElement): Promise<void> {
	const conversation = root.querySelector('rui-conversation')!;
	const composer = root.querySelector('rui-composer')!;
	const list = conversation.querySelector('ol')!;
	const add = (selector: string, text: string) => {
		const message = list.querySelector(selector)!.cloneNode(true) as HTMLElement;
		message.querySelector('[data-message-text]')!.textContent = text;
		return message;
	};
	let stopped = false;
	composer.addEventListener('rui-stop', () => (stopped = true), { once: true });

	list.append(add('.rui-message[data-own]', String(new FormData(form).get('message'))));
	form.reset();
	conversation.scrollToEnd();
	composer.status = 'sending';
	await pause(600);
	if (stopped) {
		composer.status = 'ready';
		return;
	}

	const reply = add('.rui-message:not([data-own])', '');
	reply.ariaBusy = 'true';
	list.append(reply);
	composer.status = 'streaming';
	const words = 'Good question. Fire it slowly, hold it for twenty minutes, and let the kiln cool on its own.'.split(
		' ',
	);
	for (const word of words) {
		if (stopped) break;
		reply.querySelector('[data-message-text]')!.append(`${word} `);
		await pause(90);
	}
	reply.removeAttribute('aria-busy');
	composer.status = 'ready';
}

const pause = (duration: number) => new Promise((resolve) => setTimeout(resolve, duration));
