/** Lets `count` animation frames pass, so the frame loop and the intersection observer have had their turn. */
export function frames(count = 3): Promise<void> {
	return new Promise((resolve) => {
		const step = (left: number) => requestAnimationFrame(() => (left <= 0 ? resolve() : step(left - 1)));
		step(count);
	});
}

/** A block of `height` px appended to `parent`. */
export function block(height: number, parent: Element = document.body): HTMLElement {
	const element = document.createElement('div');
	element.style.height = `${height}px`;
	parent.append(element);
	return element;
}

/** A 100px scroller with `before` px of space above a block, and as much below it. */
export function scrollerWithTarget(before: number, height = 50) {
	const scroller = document.createElement('div');
	scroller.style.cssText = 'height: 100px; width: 200px; overflow: auto;';
	document.body.append(scroller);
	block(before, scroller);
	const target = block(height, scroller);
	block(3000, scroller);
	return { scroller, target };
}
