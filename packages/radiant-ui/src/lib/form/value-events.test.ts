import { afterEach, describe, expect, it, vi } from 'vitest';
import { RadiantElement, customElement } from '@ecopages/radiant';
import { stopInnerValueEvents } from './value-events';

const onInnerChange = vi.fn();

@customElement('value-events-host')
class ValueEventsHost extends RadiantElement {
	constructor() {
		super();
		stopInnerValueEvents(this, { except: '[data-query]', onChange: onInnerChange });
	}
}

void ValueEventsHost;

afterEach(() => {
	document.body.innerHTML = '';
	onInnerChange.mockClear();
});

function mountHost() {
	const host = document.body.appendChild(document.createElement('value-events-host'));
	host.innerHTML = '<div><span><input /></span><input data-query /></div>';
	const heard: string[] = [];
	for (const type of ['input', 'change']) {
		host.addEventListener(type, () => heard.push(type));
	}
	const [input, query] = host.querySelectorAll('input');
	return { host, heard, input: input!, query: query! };
}

const bubbling = (type: string) => new Event(type, { bubbles: true });

describe('stopInnerValueEvents', () => {
	it('runs the listeners below the host, then ends the event before the host hears it', () => {
		const { heard, input } = mountHost();
		const below = vi.fn();
		input.parentElement!.addEventListener('change', below);

		input.dispatchEvent(bubbling('input'));
		input.dispatchEvent(bubbling('change'));

		expect(below).toHaveBeenCalledTimes(1);
		expect(onInnerChange).toHaveBeenCalledTimes(1);
		expect(heard).toEqual([]);
	});

	it('ends an inner event although an excluded one crosses the same child while it dispatches', () => {
		const { host, input, query } = mountHost();
		const reached: Array<EventTarget | null> = [];
		host.addEventListener('input', (event) => reached.push(event.target));
		input.addEventListener('input', () => query.dispatchEvent(bubbling('input')));

		input.dispatchEvent(bubbling('input'));

		expect(reached).toEqual([query]);
	});

	it.each([
		['ended', false],
		['was stopped below the host child', true],
	])('lets an excluded input have an event that %s when an inner one dispatched it', (_name, stopped) => {
		const { heard, input, query } = mountHost();
		const event = bubbling('input');
		const stop = (stoppedEvent: Event) => stoppedEvent.stopPropagation();

		if (stopped) input.addEventListener('input', stop);
		input.dispatchEvent(event);
		query.dispatchEvent(event);

		expect(heard).toEqual(['input']);
	});

	it('lets an event marked inside the host bubble once its wrapper has left it', () => {
		const { input } = mountHost();
		const wrapper = input.parentElement!.parentElement!;
		const event = bubbling('input');
		const stop = (stoppedEvent: Event) => stoppedEvent.stopPropagation();
		const heard = vi.fn();
		input.addEventListener('input', stop);
		input.dispatchEvent(event);
		input.removeEventListener('input', stop);

		document.body.append(wrapper);
		document.body.addEventListener('input', heard, { once: true });
		input.dispatchEvent(event);

		expect(heard).toHaveBeenCalledTimes(1);
	});

	it('leaves excluded and own events to the host', () => {
		const { host, heard, query } = mountHost();

		query.dispatchEvent(bubbling('input'));
		host.dispatchEvent(bubbling('change'));

		expect(heard).toEqual(['input', 'change']);
		expect(onInnerChange).not.toHaveBeenCalled();
	});

	it.each([
		['does not bubble', false],
		['is stopped before the host child', true],
	])('handles the next change once after one that %s', (_name, stopped) => {
		const { input } = mountHost();
		const stop = (event: Event) => event.stopPropagation();

		if (stopped) input.addEventListener('change', stop);
		input.dispatchEvent(new Event('change', { bubbles: stopped }));
		input.removeEventListener('change', stop);
		input.dispatchEvent(bubbling('change'));

		expect(onInnerChange).toHaveBeenCalledTimes(1);
	});
});
