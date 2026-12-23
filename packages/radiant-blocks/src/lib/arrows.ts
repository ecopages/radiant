/**
 * The optional script behind the arrow buttons of `slider` and `grid-slider`. Import it once, for its effect:
 * `import '@ecopages/radiant-blocks/arrows';`
 *
 * @remarks
 * The buttons are in the markup, hidden, so a page without this script shows no button that does nothing. A button
 * stays focusable at the end of its direction (`aria-disabled`), so focus is not lost while it is pressed.
 */
const connected = new WeakSet<HTMLElement>();

function connect(buttons: HTMLElement): void {
	const track = buttons.nextElementSibling;
	if (connected.has(buttons) || !(track instanceof HTMLElement)) return;
	connected.add(buttons);
	const [previous, next] = buttons.querySelectorAll('button');

	const update = () => {
		const hidden = track.scrollWidth - track.clientWidth;
		/** Right to left scrolls with negative positions. */
		const scrolled = Math.abs(track.scrollLeft);
		buttons.hidden = hidden <= 1;
		previous.setAttribute('aria-disabled', String(scrolled <= 1));
		next.setAttribute('aria-disabled', String(scrolled >= hidden - 1));
	};
	const move = (step: number) => () => {
		const direction = getComputedStyle(track).direction === 'rtl' ? -1 : 1;
		track.scrollBy({ left: step * direction * track.clientWidth * 0.85 });
	};

	previous.addEventListener('click', move(-1));
	next.addEventListener('click', move(1));
	track.addEventListener('scroll', update, { passive: true });
	const sizes = new ResizeObserver(update);
	sizes.observe(buttons.parentElement!);
	if (track.firstElementChild) sizes.observe(track.firstElementChild);
	update();
}

function connectAll(): void {
	for (const buttons of document.querySelectorAll<HTMLElement>('[data-rb-arrows]')) connect(buttons);
}

if (typeof document !== 'undefined') {
	connectAll();
	new MutationObserver(connectAll).observe(document.documentElement, { childList: true, subtree: true });
}
