import { StickToBottomController } from '@ecopages/radiant-ui/controllers';
import { mountExample } from '../../../components/primitive-example/mount-example';
import { EARLIER, EARLIER_PAGE, INCOMING, WORD_DELAY, type ChatMessage } from './chat-log.data';

const jumpLabel = (unseen: number) =>
	unseen === 0 ? 'Jump to latest' : `${unseen} new ${unseen === 1 ? 'message' : 'messages'}`;

function messageItem({ from, text }: ChatMessage): HTMLLIElement {
	const item = document.createElement('li');
	item.dataset.from = from;
	item.textContent = text;
	return item;
}

export function mount(root: HTMLElement): () => void {
	const scroller = root.querySelector<HTMLElement>('[data-scroller]')!;
	const log = scroller.querySelector('ol')!;
	const jump = root.querySelector<HTMLButtonElement>('[data-jump]')!;
	const earlierButton = root.querySelector<HTMLButtonElement>('[data-earlier]')!;
	const receive = root.querySelector<HTMLButtonElement>('[data-receive]')!;
	const form = root.querySelector('form')!;
	const input = form.querySelector('input')!;
	const timers = new Set<ReturnType<typeof setTimeout>>();
	let earlier = EARLIER.length;
	let incoming = 0;

	const stick = new StickToBottomController({
		getScroller: () => scroller,
		getContent: () => log,
		onState: ({ atBottom, unseen }) => {
			jump.hidden = atBottom;
			jump.textContent = jumpLabel(unseen);
		},
	});
	stick.attach();

	const stream = (text: string) => {
		const item = messageItem({ from: 'them', text: '' });
		item.setAttribute('aria-busy', 'true');
		log.append(item);
		const words = text.split(' ');
		const step = (count: number) => {
			const timer = setTimeout(() => {
				timers.delete(timer);
				item.textContent = words.slice(0, count).join(' ');
				if (count < words.length) {
					step(count + 1);
				} else {
					item.removeAttribute('aria-busy');
				}
			}, WORD_DELAY);
			timers.add(timer);
		};
		step(1);
	};

	const loadEarlier = () => {
		const start = Math.max(0, earlier - EARLIER_PAGE);
		log.prepend(...EARLIER.slice(start, earlier).map(messageItem));
		earlier = start;
		earlierButton.disabled = earlier === 0;
	};
	const receiveMessage = () => {
		stream(INCOMING[incoming % INCOMING.length]!);
		incoming += 1;
	};
	const send = (event: SubmitEvent) => {
		event.preventDefault();
		log.append(messageItem({ from: 'me', text: input.value }));
		form.reset();
		stick.scrollToBottom();
	};
	const jumpToLatest = () => {
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		stick.scrollToBottom({ behavior: reduce ? 'auto' : 'smooth' });
		scroller.focus({ preventScroll: true });
	};

	earlierButton.addEventListener('click', loadEarlier);
	receive.addEventListener('click', receiveMessage);
	form.addEventListener('submit', send);
	jump.addEventListener('click', jumpToLatest);

	return () => {
		earlierButton.removeEventListener('click', loadEarlier);
		receive.removeEventListener('click', receiveMessage);
		form.removeEventListener('submit', send);
		jump.removeEventListener('click', jumpToLatest);
		timers.forEach(clearTimeout);
		stick.destroy();
	};
}

mountExample('chat-log', mount);
