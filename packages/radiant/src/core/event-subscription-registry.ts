import { addPartListener, eventMatchesDelegatedSelector } from './delegated-event';

export type ElementEventListenerConfig = {
	selector: string;
	type: string;
	listener: EventListener;
	options?: AddEventListenerOptions;
};

export class EventSubscriptionRegistry {
	private readonly subscriptions = new Map<string, Array<() => void>>();

	constructor(private readonly host: HTMLElement) {}

	/**
	 * Installs a delegated listener and returns a cleanup for that registration.
	 *
	 * @remarks
	 * Duplicate `type` + `selector` pairs are tracked independently. Cleanup
	 * closes over the installed listener so unsubscribing one registration cannot
	 * remove another that happens to share the same lookup key.
	 */
	public subscribe(eventConfig: ElementEventListenerConfig): () => void {
		const host = this.host;
		const remove = addPartListener(
			host,
			eventConfig.type,
			(event) => eventMatchesDelegatedSelector(event, host, eventConfig.selector),
			(event) => eventConfig.listener.call(host, event),
			eventConfig.options,
		);
		const subscriptionId = `${eventConfig.type}:${eventConfig.selector}`;
		const registrations = this.subscriptions.get(subscriptionId);
		if (registrations) {
			registrations.push(remove);
		} else {
			this.subscriptions.set(subscriptionId, [remove]);
		}

		return () => {
			this.unsubscribe(subscriptionId, remove);
		};
	}

	/**
	 * Returns whether any registration exists for `type:selector`.
	 */
	public hasEventSubscription(subscriptionId: string): boolean {
		const registrations = this.subscriptions.get(subscriptionId);
		return Boolean(registrations?.length);
	}

	public removeAll(): void {
		for (const registrations of this.subscriptions.values()) {
			for (const remove of registrations) {
				remove();
			}
		}
		this.subscriptions.clear();
	}

	private unsubscribe(subscriptionId: string, remove: () => void): void {
		const registrations = this.subscriptions.get(subscriptionId);
		if (!registrations) {
			return;
		}

		const index = registrations.indexOf(remove);
		if (index === -1) {
			return;
		}

		remove();
		registrations.splice(index, 1);

		if (registrations.length === 0) {
			this.subscriptions.delete(subscriptionId);
		}
	}
}
