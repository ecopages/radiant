import { PointerDragController } from '@ecopages/radiant-ui/controllers';
import { createVelocityTracker, resolveSwipeDirection } from '@ecopages/radiant-ui/helpers';
import { mountExample } from '../../../components/primitive-example/mount-example';

export function mount(root: HTMLElement): () => void {
	const card = root.querySelector<HTMLElement>('[data-swipe-card]')!;
	const dismissButton = root.querySelector<HTMLElement>('[data-dismiss]')!;
	const restoreButton = root.querySelector<HTMLElement>('[data-restore]')!;
	const status = root.querySelector('[data-status]')!;

	function setShown(shown: boolean, message: string): void {
		const hadFocus = !shown && card.contains(document.activeElement);
		card.hidden = !shown;
		restoreButton.hidden = shown;
		if (hadFocus) {
			restoreButton.focus();
		}
		status.textContent = message;
		card.style.setProperty('--swipe-dx', '0px');
		card.style.setProperty('--swipe-opacity', '1');
	}

	function follow(dx: number): void {
		const distance = Math.min(Math.abs(dx) / card.offsetWidth, 1);
		card.style.setProperty('--swipe-dx', `${dx}px`);
		card.style.setProperty('--swipe-opacity', `${1 - distance / 2}`);
	}

	const speed = createVelocityTracker();
	const drag = new PointerDragController({
		getTarget: () => card,
		capture: false,
		canStart: (event) => !(event.target instanceof Element && event.target.closest('button')),
		onStart: ({ event, x }) => {
			speed.reset();
			speed.add(event.timeStamp, x);
			card.dataset.dragging = '';
		},
		onMove: ({ dx, event, x }) => {
			speed.add(event.timeStamp, x);
			follow(dx);
		},
		onEnd: ({ reason, dx, dy, event, x }) => {
			delete card.dataset.dragging;
			speed.add(event.timeStamp, x);
			const direction =
				reason === 'release'
					? resolveSwipeDirection(dx, dy, {
							minVelocity: 0.5,
							dominance: 2,
							velocity: { x: speed.velocity(event.timeStamp), y: 0 },
						})
					: null;
			if (!direction) {
				follow(0);
				return;
			}
			follow(direction === 'left' ? -card.offsetWidth : card.offsetWidth);
			Promise.allSettled(card.getAnimations().map((animation) => animation.finished)).then(() =>
				setShown(false, `Card dismissed, swiped ${direction}`),
			);
		},
	});
	drag.attach();

	dismissButton.addEventListener('click', () => {
		setShown(false, 'Card dismissed');
		restoreButton.focus();
	});
	restoreButton.addEventListener('click', () => {
		setShown(true, 'The card is shown');
		dismissButton.focus();
	});
	return () => drag.destroy();
}

mountExample('swipe-card', mount);
