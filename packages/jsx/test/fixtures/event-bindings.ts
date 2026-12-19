import { jsx } from '../../src/jsx-runtime.ts';

type Handler = (event: Event) => void;

export type EventBindingHandlers = Partial<Record<'save' | 'type' | 'commit' | 'blocked' | 'row', Handler>>;

/** `on:*` handlers on a button, a field, a button under a wrapper that stops clicks, and list rows. */
export const eventBindingsView = (on: EventBindingHandlers = {}) =>
	jsx('form', {
		children: [
			jsx('button', { type: 'button', id: 'save', 'on:click': on.save, children: 'Save' }),
			jsx('input', { id: 'query', 'on:input': on.type, 'on:change': on.commit }),
			jsx('div', {
				'on-native:click': (event: Event) => event.stopPropagation(),
				children: jsx('button', { type: 'button', id: 'blocked', 'on:click': on.blocked, children: 'Blocked' }),
			}),
			jsx('ul', {
				children: ['first', 'second'].map((id) =>
					jsx('li', { children: jsx('button', { type: 'button', id, 'on:click': on.row, children: id }) }),
				),
			}),
		],
	});
