import { RadiantElement, customElement, onEvent, query } from '@ecopages/radiant';
import { createStickToBottomController } from '@ecopages/radiant-ui/controllers';
import { EARLIER, EARLIER_PAGE, INCOMING, WORD_DELAY, type ChatMessage } from './chat-log.data';

const jumpLabel = (unseen: number) =>
	unseen === 0 ? 'Jump to latest' : `${unseen} new ${unseen === 1 ? 'message' : 'messages'}`;

function messageItem({ from, text }: ChatMessage): HTMLLIElement {
	const item = document.createElement('li');
	item.dataset.from = from;
	item.textContent = text;
	return item;
}

@customElement('chat-log-element')
export class ChatLogElement extends RadiantElement {
	@query('[data-scroller]') private scroller!: HTMLElement;
	@query('[data-scroller] ol') private log!: HTMLOListElement;
	@query('[data-jump]') private jump!: HTMLButtonElement;
	@query('[data-earlier]') private earlierButton!: HTMLButtonElement;
	@query('form') private form!: HTMLFormElement;
	@query('input') private input!: HTMLInputElement;

	private readonly timers = new Set<ReturnType<typeof setTimeout>>();
	private earlier = EARLIER.length;
	private incoming = 0;

	private readonly stick = createStickToBottomController(this, {
		getScroller: () => this.scroller,
		getContent: () => this.log,
		onState: ({ atBottom, unseen }) => {
			this.jump.hidden = atBottom;
			this.jump.textContent = jumpLabel(unseen);
		},
	});

	constructor() {
		super();
		this.registerCleanupCallback(() => {
			this.timers.forEach(clearTimeout);
			this.timers.clear();
		});
	}

	@onEvent({ selector: '[data-earlier]', type: 'click' })
	loadEarlier(): void {
		const start = Math.max(0, this.earlier - EARLIER_PAGE);
		this.log.prepend(...EARLIER.slice(start, this.earlier).map(messageItem));
		this.earlier = start;
		this.earlierButton.disabled = start === 0;
	}

	@onEvent({ selector: '[data-receive]', type: 'click' })
	receive(): void {
		this.stream(INCOMING[this.incoming % INCOMING.length]!);
		this.incoming += 1;
	}

	@onEvent({ selector: 'form', type: 'submit' })
	send(event: SubmitEvent): void {
		event.preventDefault();
		this.log.append(messageItem({ from: 'me', text: this.input.value }));
		this.form.reset();
		this.stick.scrollToBottom();
	}

	@onEvent({ selector: '[data-jump]', type: 'click' })
	jumpToLatest(): void {
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		this.stick.scrollToBottom({ behavior: reduce ? 'auto' : 'smooth' });
		this.scroller.focus({ preventScroll: true });
	}

	private stream(text: string): void {
		const item = messageItem({ from: 'them', text: '' });
		item.setAttribute('aria-busy', 'true');
		this.log.append(item);
		const words = text.split(' ');
		const step = (count: number) => {
			const timer = setTimeout(() => {
				this.timers.delete(timer);
				item.textContent = words.slice(0, count).join(' ');
				if (count < words.length) {
					step(count + 1);
				} else {
					item.removeAttribute('aria-busy');
				}
			}, WORD_DELAY);
			this.timers.add(timer);
		};
		step(1);
	}
}
