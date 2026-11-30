import type { RadiantElement } from '@ecopages/radiant';

const adopted = new WeakSet<HTMLElement>();

/**
 * Takes a tick the visitor made on a Checkbox or Switch input before its host upgraded, so the first sync of the
 * bound `checked` does not write the host's own value over it.
 *
 * @remarks A tick differs from the `checked` attribute the view stamped, which is the input's default state. Only
 * the first connect of a host reads it: on a later one the input holds what the host wrote, and a `checked` set while
 * the host was disconnected must win. Call it before `super.connectedCallback()`.
 */
export function adoptPreUpgradeCheck(host: RadiantElement & { checked: boolean }): void {
	if (adopted.has(host)) {
		return;
	}
	adopted.add(host);
	const input = host.getRef<HTMLInputElement>('input') ?? host.querySelector<HTMLInputElement>('input');
	if (input && input.checked !== input.defaultChecked) {
		host.checked = input.checked;
	}
}
