import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RadiantElement } from '../../src/core/radiant-element';
import { customElement } from '../../src/decorators/custom-element';
import { bound } from '../../src/decorators/bound';
import { onEvent } from '../../src/decorators/on-event';

describe('onEvent', () => {
	beforeEach(() => {
		document.body.innerHTML = '';
	});

	it('should add event listener to window when window is true in eventConfig', () => {
		@customElement('window-on-event-listener')
		class WindowEventLister extends RadiantElement {
			received = false;
			@onEvent({ window: true, type: 'click' })
			emitEvent() {
				this.received = true;
			}
		}

		const element = document.createElement('window-on-event-listener') as WindowEventLister;
		document.body.appendChild(element);
		window.dispatchEvent(new Event('click'));
		expect(element.received).toBeTruthy();
	});

	it('fires a host listener for non-bubbling pointerenter and stops after disconnect', () => {
		@customElement('host-on-event-listener')
		class HostEventListener extends RadiantElement {
			count = 0;
			@onEvent({ host: true, type: 'pointerenter' })
			entered() {
				this.count++;
			}
		}

		const element = document.createElement('host-on-event-listener') as HostEventListener;
		document.body.appendChild(element);
		element.dispatchEvent(new Event('pointerenter'));
		expect(element.count).toBe(1);

		element.remove();
		element.dispatchEvent(new Event('pointerenter'));
		expect(element.count).toBe(1);

		document.body.appendChild(element);
		element.dispatchEvent(new Event('pointerenter'));
		expect(element.count).toBe(2);
	});

	it('should add event listener to document when document is true in eventConfig', () => {
		@customElement('document-on-event-listener')
		class DocumentEventLister extends RadiantElement {
			received = false;
			@onEvent({ document: true, type: 'click' })
			emitEvent() {
				this.received = true;
			}
		}

		const element = document.createElement('document-on-event-listener') as DocumentEventLister;
		document.body.appendChild(element);
		document.dispatchEvent(new Event('click'));
		expect(element.received).toBeTruthy();
	});

	it('should add event listener to a media query list when mediaQuery is set', () => {
		const matchMedia = vi.fn((query: string) => {
			const listeners = new Set<(event: MediaQueryListEvent) => void>();
			return {
				matches: false,
				media: query,
				addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
					listeners.add(listener);
				},
				removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
					listeners.delete(listener);
				},
				dispatchChange(matches: boolean) {
					for (const listener of listeners) {
						listener({ matches } as MediaQueryListEvent);
					}
				},
			} as MediaQueryList & { dispatchChange: (matches: boolean) => void };
		});
		vi.stubGlobal('matchMedia', matchMedia);

		@customElement('media-query-on-event-listener')
		class MediaQueryEventListener extends RadiantElement {
			/** Named to avoid shadowing `Element.prototype.matches`. */
			matchedDark: boolean | null = null;

			@onEvent({ mediaQuery: '(prefers-color-scheme: dark)', type: 'change' })
			onMediaQueryChange(event: MediaQueryListEvent) {
				this.matchedDark = event.matches;
			}
		}

		const element = document.createElement('media-query-on-event-listener') as MediaQueryEventListener;
		document.body.appendChild(element);

		const mediaQueryList = matchMedia.mock.results[0]?.value as MediaQueryList & {
			dispatchChange: (matches: boolean) => void;
		};
		mediaQueryList.dispatchChange(true);
		expect(element.matchedDark).toBe(true);

		element.remove();
		element.matchedDark = null;
		mediaQueryList.dispatchChange(false);
		expect(element.matchedDark).toBeNull();

		vi.unstubAllGlobals();
	});

	it('should fire delegated listeners when the click target is nested inside the match', () => {
		@customElement('nested-on-event-listener')
		class NestedOnEventListener extends RadiantElement {
			received = false;

			@onEvent({ ref: 'nested-btn', type: 'click' })
			onNestedClick() {
				this.received = true;
			}
		}

		const element = document.createElement('nested-on-event-listener') as NestedOnEventListener;
		const button = document.createElement('button');
		button.setAttribute('data-ref', 'nested-btn');
		const icon = document.createElement('span');
		button.appendChild(icon);
		element.appendChild(button);
		document.body.appendChild(element);

		icon.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		expect(element.received).toBeTruthy();
	});

	it('should not duplicate delegated listeners across reconnects', () => {
		@customElement('reconnect-on-event-listener')
		class ReconnectOnEventListener extends RadiantElement {
			clickCount = 0;

			@onEvent({ ref: 'reconnect-btn', type: 'click' })
			onReconnectClick() {
				this.clickCount += 1;
			}
		}

		const element = document.createElement('reconnect-on-event-listener') as ReconnectOnEventListener;
		const button = document.createElement('button');
		button.setAttribute('data-ref', 'reconnect-btn');
		element.appendChild(button);
		document.body.appendChild(element);

		button.click();
		element.remove();
		document.body.appendChild(element);
		button.click();

		expect(element.clickCount).toBe(2);
	});

	it.each([
		['host', { host: true }],
		['window', { window: true }],
		['document', { document: true }],
		['media-query', { mediaQuery: 'screen' }],
		['ref', { ref: 'part' }],
	] as const)('listens once on the %s when upgraded in the document and across reconnects', (name, target) => {
		/** Lists that keep every registration, so a second one is seen; the browser's own are new on each call. */
		const media: EventListener[] = [];
		vi.stubGlobal('matchMedia', () => ({
			addEventListener: (_type: string, listener: EventListener) => media.push(listener),
			removeEventListener: (_type: string, listener: EventListener) => media.splice(media.indexOf(listener), 1),
		}));
		const tagName = `once-on-${name}`;
		const element = document.createElement(tagName) as HTMLElement & { calls: number };
		const part = element.appendChild(document.createElement('b'));
		part.dataset.ref = 'part';
		document.body.appendChild(element);
		const dispatch = () => {
			const event = new Event('eco-ping', { bubbles: name === 'ref' });
			if (name === 'ref') part.dispatchEvent(event);
			else if (name === 'host') element.dispatchEvent(event);
			else if (name === 'window') window.dispatchEvent(event);
			else if (name === 'document') document.dispatchEvent(event);
			else for (const listener of media) listener(event);
		};

		@customElement(tagName)
		class OnceListener extends RadiantElement {
			calls = 0;

			@onEvent({ ...target, type: 'eco-ping' })
			onPing() {
				this.calls += 1;
			}
		}
		void OnceListener;

		dispatch();
		expect(element.calls).toBe(1);

		element.remove();
		dispatch();
		expect(element.calls).toBe(1);

		document.body.appendChild(element);
		dispatch();
		expect(element.calls).toBe(2);

		element.remove();
		vi.unstubAllGlobals();
	});

	it('stops matching once options.signal aborts', () => {
		const controller = new AbortController();

		@customElement('aborted-on-event-listener')
		class AbortedListener extends RadiantElement {
			calls = 0;

			@onEvent({ selector: 'button', type: 'click', options: { signal: controller.signal } })
			onAbortedClick() {
				this.calls += 1;
			}
		}

		const element = document.createElement('aborted-on-event-listener') as AbortedListener;
		const button = element.appendChild(document.createElement('button'));
		document.body.appendChild(element);
		button.click();
		controller.abort();
		const matching = vi.spyOn(button, 'closest');
		button.click();

		expect(element.calls).toBe(1);
		expect(matching).not.toHaveBeenCalled();
	});

	it('stops matching once a `once` listener has run or been used up', () => {
		@customElement('once-option-on-event-listener')
		class OnceOptionListener extends RadiantElement {
			calls = 0;

			@onEvent({ selector: 'button', type: 'click', options: { once: true } })
			onFirstClick() {
				this.calls += 1;
			}
		}

		const element = document.createElement('once-option-on-event-listener') as OnceOptionListener;
		const button = element.appendChild(document.createElement('button'));
		document.body.appendChild(element);
		button.click();
		const matching = vi.spyOn(button, 'closest');
		button.click();

		expect(element.calls).toBe(1);
		expect(matching).not.toHaveBeenCalled();
	});

	it.each([false, true])('runs a listener subscribed while its event is dispatching, with once %s', (once) => {
		@customElement(`subscribed-mid-dispatch-${once}`)
		class SubscribedMidDispatch extends RadiantElement {}
		void SubscribedMidDispatch;

		const element = document.createElement(`subscribed-mid-dispatch-${once}`) as SubscribedMidDispatch;
		const button = element.appendChild(document.createElement('button'));
		document.body.appendChild(element);
		const listener = vi.fn();
		button.addEventListener(
			'click',
			() => element.subscribeEvent({ type: 'click', selector: 'button', listener, options: { once } }),
			{ once: true },
		);

		button.click();

		expect(listener).toHaveBeenCalledTimes(1);
	});

	it('keeps the `once` a listener was subscribed with', () => {
		@customElement('subscribed-with-options')
		class SubscribedWithOptions extends RadiantElement {}
		void SubscribedWithOptions;

		const element = document.createElement('subscribed-with-options') as SubscribedWithOptions;
		const button = element.appendChild(document.createElement('button'));
		document.body.appendChild(element);
		const listener = vi.fn();
		const options = { once: false };
		element.subscribeEvent({ type: 'click', selector: 'button', listener, options });

		options.once = true;
		button.click();
		button.click();

		expect(listener).toHaveBeenCalledTimes(2);
	});

	it('fires an inherited event handler once, including after reconnect', () => {
		@customElement('inherited-on-event-base')
		class InheritedOnEventBase extends RadiantElement {
			clickCount = 0;

			@onEvent({ ref: 'inherited-btn', type: 'click' })
			onInheritedClick() {
				this.clickCount += 1;
			}
		}

		@customElement('inherited-on-event-child')
		class InheritedOnEventChild extends InheritedOnEventBase {}

		@customElement('inherited-on-event-grandchild')
		class InheritedOnEventGrandchild extends InheritedOnEventChild {}

		const element = document.createElement('inherited-on-event-grandchild') as InheritedOnEventGrandchild;
		const button = document.createElement('button');
		button.setAttribute('data-ref', 'inherited-btn');
		element.appendChild(button);
		document.body.appendChild(element);

		button.click();
		expect(element.clickCount).toBe(1);

		element.remove();
		document.body.appendChild(element);
		button.click();

		expect(element.clickCount).toBe(2);
	});
	it('runs a handler that is also @bound once, with the host as this, when @onEvent is above @bound', () => {
		@customElement('on-event-above-bound')
		class OnEventAboveBound extends RadiantElement {
			receivers: unknown[] = [];
			@onEvent({ host: true, type: 'pointerenter' })
			@bound
			entered() {
				this.receivers.push(this);
			}
		}

		const element = document.createElement('on-event-above-bound') as OnEventAboveBound;
		document.body.appendChild(element);
		element.dispatchEvent(new Event('pointerenter'));

		expect(element.receivers).toEqual([element]);
		const detached = element.entered;
		detached();
		expect(element.receivers).toEqual([element, element]);
	});

	it('runs a handler that is also @bound once, with the host as this, when @bound is above @onEvent', () => {
		@customElement('bound-above-on-event')
		class BoundAboveOnEvent extends RadiantElement {
			receivers: unknown[] = [];
			@bound
			@onEvent({ host: true, type: 'pointerenter' })
			entered() {
				this.receivers.push(this);
			}
		}

		const element = document.createElement('bound-above-on-event') as BoundAboveOnEvent;
		document.body.appendChild(element);
		element.dispatchEvent(new Event('pointerenter'));

		expect(element.receivers).toEqual([element]);
		const detached = element.entered;
		detached();
		expect(element.receivers).toEqual([element, element]);
	});

	it('keeps a subclass override of a @bound @onEvent handler callable on the host', () => {
		@customElement('on-event-bound-base')
		class OnEventBoundBase extends RadiantElement {
			calls: string[] = [];
			@onEvent({ host: true, type: 'pointerenter' })
			@bound
			entered() {
				this.calls.push('base');
			}
		}

		@customElement('on-event-bound-override')
		class OnEventBoundOverride extends OnEventBoundBase {
			override entered() {
				this.calls.push('override');
			}
		}

		const element = document.createElement('on-event-bound-override') as OnEventBoundOverride;
		document.body.appendChild(element);
		element.entered();

		expect(element.calls).toEqual(['override']);
	});

	it('runs for the part an event happened in after an earlier listener removed it', () => {
		@customElement('on-event-removed-part')
		class OnEventRemovedPart extends RadiantElement {
			heard: string[] = [];

			@onEvent({ ref: 'by-ref', type: 'click' })
			onRef() {
				this.heard.push('ref');
			}

			@onEvent({ selector: '[data-by-selector]', type: 'click' })
			onSelector() {
				this.heard.push('selector');
			}

			@onEvent({ selector: 'nav > [data-in-nav]', type: 'click' })
			onCombinator() {
				this.heard.push('combinator');
			}
		}

		const element = document.createElement('on-event-removed-part') as OnEventRemovedPart;
		element.innerHTML = `
			<div><button data-ref="by-ref"><span></span></button></div>
			<div><button data-by-selector><span></span></button></div>
			<nav><button data-in-nav><span></span></button></nav>
		`;
		document.body.appendChild(element);

		for (const span of element.querySelectorAll('span')) {
			const button = span.parentElement as HTMLButtonElement;
			button.addEventListener('click', () => button.remove());
			span.click();
		}

		expect(element.heard).toEqual(['ref', 'selector', 'combinator']);
	});

	it('still ignores a part another host owns after an earlier listener removed it', () => {
		@customElement('on-event-removed-inner')
		class Inner extends RadiantElement {}

		@customElement('on-event-removed-outer')
		class Outer extends RadiantElement {
			heard = 0;

			@onEvent({ ref: 'part', type: 'click' })
			onPart() {
				this.heard += 1;
			}
		}

		void Inner;
		const element = document.createElement('on-event-removed-outer') as Outer;
		element.innerHTML = '<on-event-removed-inner><button data-ref="part"></button></on-event-removed-inner>';
		document.body.appendChild(element);
		const button = element.querySelector('button')!;
		button.addEventListener('click', () => button.remove());

		button.click();

		expect(element.heard).toBe(0);
	});
});
