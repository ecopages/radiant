import {
	CUSTOM_ELEMENT_CHILDREN_SYMBOL,
	hasHydrationMarkers,
	type JsxRenderable,
	type SubscribableJsxValueWithAccess,
} from '@ecopages/jsx';
import { getReactivePropDefinitions, type ReactivePropDefinition } from './reactive-prop-metadata';
import { ensureLegacyHostReady } from '../decorators/legacy/host-readiness';
import type { UnknownContext } from '../context/types';
import {
	type ReactiveBindingValue,
	type ReactiveBindings,
	type ReactiveFieldOptions,
	type ReactiveProperty,
	type ReactivePropertyOptions,
} from './reactive-prop-core';
import { EventSubscriptionRegistry } from './event-subscription-registry';
import { warnShadowedClassAccessors } from '../decorators/shared/pre-upgrade-warning';
import { HAS_PRE_UPGRADE_VALUE } from './pre-upgrade-value';
import { ReactivePropertyState } from './reactive-property-state';
import { RenderRuntime, type RenderRuntimeHost } from './render-runtime';
import type { ForeignSlottedProjector } from './slotted-content';
import { UpdateCycle } from './update-cycle';
import { REACTIVE_HOST, ReactiveHost, type ReactiveHostInternals } from './reactive-host';
import type { ReactiveState, ReadonlyReactiveState } from './reactivity-contract';
import { applyHostAttributes } from './host-attributes';
import { runSsrPreparationCallbacks } from './ssr-preparation';
import { isRadiantHydratorInstalled } from './radiant-hydrator-state';
import { SERVER_RENDERED_CHILDREN_STAMP, SERVER_RENDERED_HOST_ATTRIBUTE } from './server-rendered-host';
import { RADIANT_ELEMENT_BRAND } from './radiant-element-brand';
import { resolvePart, resolveParts } from './parts';
import { getDomRenderer } from './dom-renderer';
import { whenParsed } from './parser-completion';

export type {
	PropTransform,
	ReactiveBindingValue,
	ReactiveBindings,
	ReactiveFieldOptions,
	ReactiveProperty,
	ReactivePropertyOptions,
} from './reactive-prop-core';

/**
 * Possible positions to insert a rendered template.
 */
export type RenderInsertPosition = 'replace' | 'beforebegin' | 'afterbegin' | 'beforeend' | 'afterend';

/**
 * Represents a Radiant element event listener.
 */
export type RadiantElementEventListener = {
	selector: string;
	type: string;
	listener: EventListener;
	options?: AddEventListenerOptions;
};

type StringPropertyKey<Value> = Extract<keyof Value, string>;

/**
 * Represents an interface for a Radiant element.
 * @typeParam Bindings - Explicit internal bindable shape used to type `bind()`, `bindings`, and `$`.
 *
 * This shape describes which reactive members are exposed through `bindings`,
 * `$`, and `bind(...)`. It does not automatically define the public JSX
 * attribute contract for the custom element.
 */
export interface IRadiantElement<Bindings extends object = {}> {
	/**
	 * Namespace of cached JSX bindings keyed by the explicit bindable shape.
	 */
	readonly bindings: ReactiveBindings<Bindings>;

	/**
	 * Short alias for {@link bindings}.
	 */
	readonly $: ReactiveBindings<Bindings>;

	/**
	 * Subscribes to a Radiant element event.
	 *
	 * @returns A cleanup that removes this registration only.
	 *
	 * @remarks
	 * Each call installs its own listener. Two subscriptions with the same
	 * `type` and `selector` stay independent: unsubscribing one does not remove
	 * the other, and disconnect still removes every remaining registration.
	 */
	subscribeEvent(event: RadiantElementEventListener): () => void;

	/**
	 * Registers a callback to be invoked when a reactive property or field changes.
	 *
	 * @remarks Listens only while the host is connected (or prepared for SSR) and runs on connect if the value changed while detached.
	 *
	 * @returns A cleanup function that unregisters the callback.
	 */
	registerUpdateCallback(property: string, update: () => void): () => void;

	/**
	 * Returns a subscribable JSX child binding for a reactive property or field.
	 *
	 * Prefer `this.bindings.key` or `this.$.key` in JSX render code when you want
	 * property access syntax without string literals.
	 */
	bind<Property extends StringPropertyKey<Bindings>>(
		property: Property,
	): SubscribableJsxValueWithAccess<ReactiveBindingValue<Bindings, Property>>;

	/**
	 * Subscribes to multiple Radiant element events.
	 *
	 * @returns A cleanup function for each registration, in the same order.
	 */
	subscribeEvents(events: RadiantElementEventListener[]): Array<() => void>;

	/**
	 * It adds a callback to be executed when the Radiant element is disconnected from the DOM.
	 */
	registerCleanupCallback(callback: () => void): void;

	/**
	 * Registers a callback to run synchronously at the start of each future connection.
	 *
	 * @remarks
	 * This is a pre-sync hook and is not invoked immediately when registered on an already connected host. Use
	 * `onConnected()` for work that depends on adopted attributes or rendered DOM.
	 */
	registerConnectedCallback(callback: () => void): void;

	/**
	 * Creates a new reactive member state and registers it under `propertyName`.
	 */
	createReactiveMember<T>(propertyName: string, initialValue: T): ReactiveState<T>;

	/**
	 * Registers an externally-owned reactive member state (used by `signal()`).
	 */
	registerReactiveMember<T>(propertyName: string, signal: ReadonlyReactiveState<T>): void;

	/**
	 * Returns the member state registered under `propertyName`, if any.
	 */
	getReactiveMember<T = unknown>(propertyName: string): ReadonlyReactiveState<T> | undefined;

	/**
	 * Renders a trusted HTML template string into the specified target element.
	 *
	 * **Security:** The `template` string is written to the DOM via `innerHTML`
	 * or `insertAdjacentHTML` without built-in sanitization. Callers are
	 * responsible for ensuring the input is trusted. Supply a `sanitize`
	 * function to transform the template before insertion.
	 *
	 * @param options - The rendering options.
	 * @param options.target - The target element to render the template into.
	 * @param options.template - The template string to render.
	 * @param options.insert - The position to insert the rendered template. (optional)
	 * @param options.sanitize - An optional function that transforms the template string before insertion.
	 */
	renderTemplate(options: {
		target: HTMLElement;
		template: string;
		insert?: RenderInsertPosition;
		sanitize?: (html: string) => string;
	}): void;

	/**
	 * Called when the Radiant element is connected to a context.
	 * @param context - The connected context.
	 */
	connectedContextCallback(context: UnknownContext): void;

	/**
	 * Gets a reference to a child element by its data-ref attribute, among the parts this host owns: a nested
	 * Element Host's or attached Controller Host's same-named part is skipped. `all` returns document order.
	 * @param ref - The data-ref attribute value of the element to get.
	 * @param all - Whether to get all elements with the specified data-ref attribute value.
	 * @returns The element with the specified data-ref attribute value, an array of elements or null if no element was found.
	 */
	getRef<T extends Element = Element>(ref: string, all: true): T[];
	getRef<T extends Element = Element>(ref: string, all?: false): T | null;
}

/**
 * A base class for creating custom elements with reactive properties and event subscriptions.
 * @typeParam Bindings - Explicit internal bindable shape. Include only the
 * prop/state keys that JSX bindings should accept.
 *
 * Prefer a separate public props type for custom-element JSX declarations when
 * the external attribute contract differs from the component's internal
 * reactive state. Reuse the same type only when the public props and bindable
 * members are intentionally identical.
 * @extends HTMLElement
 * @implements IRadiantElement<Bindings>
 */
export class RadiantElement<Bindings extends object = {}> extends HTMLElement implements IRadiantElement<Bindings> {
	declare readonly [RADIANT_ELEMENT_BRAND]: true;
	public readonly bindings: ReactiveBindings<Bindings>;
	public readonly $: ReactiveBindings<Bindings>;
	private readonly reactiveHost: ReactiveHost<this, Bindings>;
	private readonly reactivePropertyState: ReactivePropertyState;
	private readonly eventSubscriptionRegistry: EventSubscriptionRegistry;

	/**
	 * Set at the start of `connectedCallback`. Until then, `attributeChangedCallback`
	 * ignores attribute writes so parser/JSX/`setAttribute` values wait for
	 * `completeInitialSync`.
	 */
	private elementReady = false;
	private isFirstConnectPending = false;
	private serverRendered = false;
	/**
	 * Set at first connect for a server-rendered host whose children come from its parent's view, while the
	 * hydrator is installed; cleared when the children arrive (see the children setter). The host is inert until then.
	 */
	private awaitsChildren = false;
	/** Until the first connect sync adopts authored attributes; it can wait past the first connect. */
	private initialSyncPending = false;
	private readonly updateCycle: UpdateCycle;
	private renderRuntime?: RenderRuntime;

	constructor() {
		super();
		this.reactivePropertyState = new ReactivePropertyState(this);
		warnShadowedClassAccessors(this, RadiantElement.prototype);
		this.eventSubscriptionRegistry = new EventSubscriptionRegistry(this);
		this.updateCycle = new UpdateCycle({
			canFlush: () => this.isConnected && !this.isFirstConnectPending && !this.awaitsChildren,
			runCallbacks: (changed) => this.reactiveHost.runUpdatedCallbacks(changed),
			commit: () => this.getOrCreateRenderRuntime().render(this),
			updated: (changed) => this.updated(changed),
		});

		this.reactiveHost = new ReactiveHost<this, Bindings>(
			this,
			{
				defineProperty: (target, property, descriptor) => Object.defineProperty(target, property, descriptor),
			},
			(propertyName) => this.updateCycle.markChanged(propertyName),
			() => this.updated !== RadiantElement.prototype.updated,
			(deliver) => this.updateCycle.queueBindingDelivery(deliver),
		);
		this.bindings = this.reactiveHost.bindings;
		this.$ = this.reactiveHost.$;
		ensureLegacyHostReady(this, 'construct');
		adoptPreUpgradeChildrenValue(this);
	}

	/**
	 * Whether a JSX view hands this element a Children Value: true when the class overrides `render()`.
	 *
	 * @remarks Framework plumbing read by `@ecopages/jsx` when a view creates the element; not part of the
	 * authoring API. Hosts without a `render()` keep their JSX children as DOM, which their view-owned markup
	 * relies on.
	 */
	static get [CUSTOM_ELEMENT_CHILDREN_SYMBOL](): boolean {
		return (this.prototype as RadiantElement).shouldRunRenderLifecycle();
	}

	/**
	 * Receives the children a view passes as {@link slotted}. Framework plumbing.
	 *
	 * @remarks A server-rendered host whose Children Value comes from its parent's view cannot hydrate without it, so it
	 * stays inert until it arrives here: its first connect sync (attribute adoption, `@onUpdated` callbacks,
	 * hydration, `@bindTo`, `onConnected()` and `updated()`) and any render it requests wait. When its tag was
	 * defined before its parent's, as when the parent's module imports it, that sync runs here, inside the parent's
	 * hydration; otherwise the value arrives first and the sync runs at its usual time. Assigning the value the
	 * host already holds does nothing, since hydration can assign it more than once.
	 */
	set [CUSTOM_ELEMENT_CHILDREN_SYMBOL](value: JsxRenderable) {
		const renderRuntime = this.getOrCreateRenderRuntime();

		if (renderRuntime.holdsSlotted(value)) {
			return;
		}

		renderRuntime.setSlotted(value);

		if (this.awaitsChildren) {
			this.awaitsChildren = false;
			this.runConnectSync();
		} else {
			this.requestUpdate();
		}
	}

	/**
	 * Whether this instance was first connected from markup that hydrate-mode SSR produced.
	 *
	 * @remarks Fixed at first connect and `false` before it. Unlike `hasHydrationMarkers`, it does not depend on
	 * the view having bindings or on how the host's children were rendered, so a host that adopts server-rendered
	 * content (for example light-DOM children its parent view authored) can rely on it. It says nothing about
	 * whether the hydrator is installed; combine it with `hasRadiantHydrator()` when that matters. Plain-mode SSR
	 * does not stamp hosts, so those report `false`. The attribute is removed once read, so markup copied from a
	 * connected host does not carry it. A host inside server-rendered slotted content keeps the server's node,
	 * or comes from the slotted template with its stamp, so it also reports `true`. A render-owning host in another host's view
	 * keeps its server node when that parent hydrates, so it reports `true` too; one the parent's view rebuilds
	 * instead (its tag was defined only after the parent hydrated, or the server markup does not match the view)
	 * is a client-made instance and reports `false`.
	 */
	public get isServerRendered(): boolean {
		return this.serverRendered;
	}

	/**
	 * The content the parent passed, for `render()` to place: `<section>{this.slotted}</section>`. `null` when
	 * there is none, so `{this.slotted ?? <p>Nothing here</p>}` gives a fallback.
	 *
	 * @remarks A host that a JSX view creates receives the view's children on every render. A host written in HTML
	 * captures its child nodes once, at first render; nodes appended later are not slotted. Place it once per
	 * render: on the client the content comes wrapped in two empty text nodes that {@link slottedElements} reads.
	 */
	public get slotted(): JsxRenderable {
		return this.shouldRunRenderLifecycle() ? this.getOrCreateRenderRuntime().getSlotted() : null;
	}

	/** The top-level elements {@link slotted} rendered to, for `classList`, focus or measuring; empty before the first render. */
	public get slottedElements(): Element[] {
		return this.renderRuntime?.getSlottedElements() ?? [];
	}

	/**
	 * @remarks
	 * `attributeChangedCallback` is a no-op until `elementReady`, so an attribute
	 * set between `createElement` and `append` never reaches `reactivePropertyState`
	 * until first connect. First-connect work (attribute adoption, hydrate/update)
	 * is deferred one microtask so a subclass `connectedCallback` that runs after
	 * `super()` has finished before any `@onUpdated` from catch-up can fire.
	 *
	 * A host that the HTML parser connects before it adds the children, because the tag is already defined, waits
	 * until they are parsed ({@link whenParsed}).
	 *
	 * Each connect first writes the `hostAttributes` declared with `@customElement` that the host lacks.
	 *
	 * The update cycle stays blocked until that work runs: it runs the batched
	 * `@onUpdated` callbacks for everything adopted, renders or hydrates, flushes
	 * `@bindTo`, calls `onConnected()`, and finishes with `updated(changed)`.
	 */
	connectedCallback() {
		ensureLegacyHostReady(this, 'connect');
		applyHostAttributes(this);
		const isReconnectDuringPendingFirstConnect = this.isFirstConnectPending;

		const isFirstConnect = !this.elementReady;
		this.elementReady = true;

		if (isFirstConnect) {
			const stamp = this.getAttribute(SERVER_RENDERED_HOST_ATTRIBUTE);
			this.serverRendered = stamp !== null;
			this.awaitsChildren = stamp === SERVER_RENDERED_CHILDREN_STAMP && isRadiantHydratorInstalled();
			this.initialSyncPending = true;
			this.removeAttribute(SERVER_RENDERED_HOST_ATTRIBUTE);
		}

		const connected = this.reactiveHost.connectHost();

		if (connected) {
			getDomRenderer()?.resumeSubscriptions(this);
		}

		if (!connected || isReconnectDuringPendingFirstConnect) {
			return;
		}

		this.isFirstConnectPending = true;
		this.updateCycle.defer(() => {
			this.isFirstConnectPending = false;

			if (this.isConnected) {
				this.runConnectSync();
			}
		}, whenParsed(this));
	}

	/**
	 * Reads the authored attributes into their properties now, ahead of the first connect sync.
	 *
	 * @remarks `attributeChangedCallback` ignores a write until the first connect and the sync that adopts
	 * them runs one microtask later, so a property holds its default until then. A host that has to read its
	 * authored state in between, such as a form-associated host capturing its reset value when the browser
	 * restores it first, calls this. A host whose state also comes from attributes that are not props
	 * overrides it and adopts those too. A no-op once the sync has run, and writes made through a property
	 * accessor before it are kept.
	 */
	protected adoptAuthoredAttributes(): void {
		if (this.initialSyncPending) {
			this.reactivePropertyState.adoptAuthoredAttributes();
		}
	}

	/**
	 * @remarks A no-op while the update cycle cannot flush: the host is disconnected, its first-connect microtask
	 * is pending, or it {@link awaitsChildren}. The children setter runs it again once they arrive.
	 */
	private runConnectSync(): void {
		this.updateCycle.flush(() => {
			if (this.initialSyncPending) {
				this.initialSyncPending = false;
				this.reactivePropertyState.completeInitialSync();
			}

			this.updateCycle.runCallbacks();

			if (this.shouldRunRenderLifecycle()) {
				const renderRuntime = this.getOrCreateRenderRuntime();

				if (this.needsInitialHydration(renderRuntime)) {
					this.hydrate();

					if (this.updateCycle.renderPending) {
						this.update();
					}
				} else if (!this.isReconnectWithCapturedSlotted(renderRuntime)) {
					this.update();
				} else {
					renderRuntime.reconnectRenderWatcher();
				}
			}

			this.reactiveHost.flushPostSync();
			this.reactiveHost.flushConnectSync();
			this.onConnected();
		});
	}

	/**
	 * Lifecycle hook invoked after every host connection, once attribute catch-up,
	 * initial property sync, and (when applicable) the initial hydrate/update have
	 * completed.
	 *
	 * @remarks
	 * This replaces the former `connectedCallback` + `queueMicrotask(sync)`
	 * boilerplate: it runs at exactly the point that boilerplate targeted, so
	 * authored attributes are visible and view-owned light-DOM children are
	 * queryable via `data-ref`. It fires on every connection, not once per
	 * instance — hosts that tear down in `disconnectedCallback` (controllers,
	 * observers, listeners, timers) must rebuild here to survive reconnects.
	 * Once-only bootstrapping should guard itself explicitly.
	 *
	 * This is not `ReactiveHost.registerConnectedCallback()`. Those callbacks
	 * run synchronously from `connectHost()` at the start of `connectedCallback`,
	 * before attribute catch-up. Override this hook for post-sync work.
	 *
	 * A server-rendered host whose children come from its parent's view runs it
	 * only once those children arrive and it hydrates, which can be after its
	 * first connect, and never when the parent does not render on the client.
	 */
	protected onConnected(): void {}

	/**
	 * Lifecycle hook invoked after each update cycle, once batched `@onUpdated`
	 * callbacks ran and any pending render committed.
	 *
	 * @param changed - Reactive members that changed during the cycle.
	 *
	 * @remarks
	 * Use it for work that needs the committed DOM: focus, selection, measuring.
	 * The first cycle ends after `onConnected()`. State written here schedules
	 * another cycle.
	 */
	protected updated(_changed: ReadonlySet<string>): void {}

	/**
	 * Resolves after the pending update cycle (and, on connect, the first render) finishes.
	 *
	 * @remarks Stays pending while the host is disconnected with queued work, while the parser is still adding its
	 * children, or while it waits for its children (it then never settles if the parent never renders on the client).
	 */
	public get updateComplete(): Promise<void> {
		return this.updateCycle.updateComplete;
	}

	/**
	 * @remarks A host can disconnect and reconnect while keeping the same instance (e.g. SPA
	 * body swaps that move a live subtree). Re-hydrating then would leave prior SSR boundary
	 * markers in place and append a second light-DOM shell.
	 */
	private needsInitialHydration(renderRuntime: RenderRuntime): boolean {
		return shouldHydrateOnConnect(this) && !renderRuntime.hasMounted;
	}

	/**
	 * @remarks Already-mounted reconnects with captured slotted nodes keep the existing light DOM, so a reconnect does
	 * not move those nodes again and reset scroll or input state.
	 */
	private isReconnectWithCapturedSlotted(renderRuntime: RenderRuntime): boolean {
		return renderRuntime.hasMounted && renderRuntime.hasCapturedSlotted;
	}

	connectedContextCallback(_contextName: UnknownContext): void {}

	/**
	 * @remarks
	 * Keep the same `renderRuntime` instance across a disconnect/reconnect cycle —
	 * only its transient observer/watcher get torn down (both reattach naturally on
	 * the next render/hydrate). Discarding the instance here would reset its
	 * slotted capture state too, and a light-DOM re-render that relocates a
	 * still-connected descendant (removing then reinserting the same subtree) fires
	 * this callback on that descendant without its authored content ever changing —
	 * re-capturing at that point would treat the descendant's own already-rendered
	 * output as fresh slotted content.
	 */
	disconnectedCallback() {
		getDomRenderer()?.pauseSubscriptions(this);
		this.renderRuntime?.dispose();
		this.eventSubscriptionRegistry.removeAll();
		this.reactiveHost.disconnectHost();
	}

	/**
	 * @remarks
	 * Ignored until `elementReady` so construction-time and pre-connect attribute
	 * writes are adopted once in `completeInitialSync` instead of racing the
	 * accessor definition.
	 */
	attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
		if (oldValue === newValue || !this.elementReady) return;

		this.reactivePropertyState.applyAttributeChange(name, oldValue, newValue);
	}

	/**
	 * Renders a trusted HTML template string into the specified target element.
	 *
	 * **Security:** The `template` string is written to the DOM via `innerHTML`
	 * or `insertAdjacentHTML` without built-in sanitization. Callers are
	 * responsible for ensuring the input is trusted. Supply a `sanitize`
	 * function to transform the template before insertion.
	 */
	public renderTemplate({
		target = this,
		template,
		insert = 'replace',
		sanitize,
	}: {
		target: HTMLElement;
		template: string;
		insert?: RenderInsertPosition;
		sanitize?: (html: string) => string;
	}) {
		const html = sanitize ? sanitize(template) : template;

		if (insert === 'replace') {
			target.innerHTML = html;
		} else {
			target.insertAdjacentHTML(insert, html);
		}
	}

	public render(): JsxRenderable {
		return this.slotted;
	}

	public getReactivePropDefinitions(): ReactivePropDefinition[] {
		return getReactivePropDefinitions(this);
	}

	public getPropertyValue(name: string): unknown {
		return Reflect.get(this, name);
	}

	public hydrate(): void {
		if (!this.shouldRunRenderLifecycle() || !this.isConnected) {
			return;
		}

		const renderRuntime = this.getOrCreateRenderRuntime();
		this.updateCycle.commit(() => renderRuntime.hydrate(this));
	}

	/** Schedules one render in the next update cycle; repeated calls coalesce. */
	public requestUpdate(): void {
		if (!this.shouldRunRenderLifecycle()) {
			return;
		}

		this.updateCycle.requestRender();
	}

	/**
	 * Runs the update cycle now: pending `@onUpdated` callbacks, the render when
	 * the host overrides `render()`, then `updated()`.
	 *
	 * @remarks Called from inside a running cycle (for example an `@onUpdated`
	 * callback), it commits the render immediately and leaves the rest to that cycle.
	 */
	public update(): void {
		if (this.shouldRunRenderLifecycle()) {
			this.updateCycle.requestRender();
		}

		this.updateCycle.update();
	}

	public registerReactiveProperty(config: ReactiveProperty) {
		this.reactivePropertyState.register(config);
	}

	public getReactiveProperties(): ReactiveProperty[] {
		return this.reactivePropertyState.getAll();
	}

	/**
	 * Flushes any deferred SSR-only preparation work before the host is
	 * serialized.
	 *
	 * @remarks
	 * Hosts never connect on the server, so members are observed only for the
	 * duration of this call: context consumers resolve first, then writes made
	 * since construction (JSX props) and the writes callbacks make in turn run
	 * the batched `@onUpdated` callbacks here, before and after the other SSR
	 * preparation callbacks, so the first server render sees finalized fields,
	 * props, and authored content. The SSR serializer flushes `@bindTo` after
	 * rendering its view. `updated()` never runs on the server. The `hostAttributes` declared with
	 * `@customElement` that the host lacks are written first.
	 */
	public prepareForSsr(): void {
		const stopObserving = this.reactiveHost.observeMembers();

		try {
			applyHostAttributes(this);
			runSsrPreparationCallbacks(this, 'beforeOnUpdated');
			this.updateCycle.runCallbacks();
			runSsrPreparationCallbacks(this);
			this.updateCycle.runCallbacks();
		} finally {
			stopObserving();
		}
	}

	/** Framework plumbing for decorators and SSR adapters; not part of the authoring API. */
	public get [REACTIVE_HOST](): ReactiveHostInternals {
		return this.reactiveHost;
	}

	protected shouldRunRenderLifecycle(): boolean {
		return this.render !== RadiantElement.prototype.render;
	}

	public registerUpdateCallback(property: string, update: () => void): () => void {
		return this.reactiveHost.registerUpdateCallback(property, update);
	}

	public bind<Property extends StringPropertyKey<Bindings>>(
		property: Property,
	): SubscribableJsxValueWithAccess<ReactiveBindingValue<Bindings, Property>> {
		return this.reactiveHost.getReactiveBinding(property);
	}

	public createReactiveMember<T>(propertyName: string, initialValue: T): ReactiveState<T> {
		return this.reactiveHost.createReactiveMember(propertyName, initialValue);
	}

	public registerReactiveMember<T>(propertyName: string, signal: ReadonlyReactiveState<T>): void {
		this.reactiveHost.registerReactiveMember(propertyName, signal);
	}

	public getReactiveMember<T = unknown>(propertyName: string): ReadonlyReactiveState<T> | undefined {
		return this.reactiveHost.getReactiveMember(propertyName);
	}

	public subscribeEvents(events: RadiantElementEventListener[]): Array<() => void> {
		const unsubscribers: Array<() => void> = [];
		for (const event of events) {
			unsubscribers.push(this.subscribeEvent(event));
		}
		return unsubscribers;
	}

	public hasEventSubscription(subscriptionId: string): boolean {
		return this.eventSubscriptionRegistry.hasEventSubscription(subscriptionId);
	}

	public subscribeEvent(eventConfig: RadiantElementEventListener): () => void {
		return this.eventSubscriptionRegistry.subscribe(eventConfig);
	}

	/**
	 * Registers a callback that runs on every future disconnect.
	 */
	public registerCleanupCallback(callback: () => void): void {
		this.reactiveHost.registerCleanupCallback(callback);
	}

	/**
	 * Registers a callback to run synchronously at the start of each future connection.
	 *
	 * @remarks
	 * This is a pre-sync hook and is not invoked immediately when registered on an already connected host. Use
	 * `onConnected()` for work that depends on adopted attributes or rendered DOM.
	 */
	public registerConnectedCallback(callback: () => void): void {
		this.reactiveHost.registerConnectedCallback(callback);
	}

	public getRef<T extends Element = Element>(ref: string, all: true): T[];
	public getRef<T extends Element = Element>(ref: string, all?: false): T | null;
	public getRef<T extends Element = Element>(ref: string, all = false): T | T[] | null {
		return all ? resolveParts<T>(this, ref) : resolvePart<T>(this, ref);
	}

	/** @internal Whether a value was assigned to this host under `propertyName` before it was upgraded. */
	public [HAS_PRE_UPGRADE_VALUE](propertyName: string): boolean {
		return this.reactivePropertyState.hasPreUpgradeValue(propertyName);
	}

	public createReactiveField<T>(propertyName: string, initialValue: T, options: ReactiveFieldOptions = {}): void {
		this.reactiveHost.createReactiveField(propertyName, initialValue, options);
	}

	/**
	 * Defines a reactive custom-element property backed by a Radiant accessor.
	 *
	 * When the host was assigned a value before upgrade, that pre-upgrade value is
	 * preferred over attribute parsing and `defaultValue` so early `.prop = value`
	 * writes survive into the reactive lifecycle.
	 */
	public createReactiveProp<T = unknown>(propertyName: string, options: ReactivePropertyOptions<T>): void {
		this.reactivePropertyState.create(
			propertyName,
			options,
			(name, config) => {
				this.reactiveHost.defineReactiveAccessor(name, config);
			},
			(name, initial) => this.createReactiveMember(name, initial),
		);
	}

	/**
	 * The markup of captured slotted nodes, for SSR to carry them when the view did not place them.
	 *
	 * @remarks Undefined when this host does not own a render lifecycle or slots a view's children.
	 */
	public getSlottedMarkup(): string | undefined {
		if (!this.shouldRunRenderLifecycle()) {
			return undefined;
		}

		return this.getOrCreateRenderRuntime().getSlottedMarkup();
	}

	public getAuthoredHydrationScriptMarkup(): string | undefined {
		return this.getOrCreateRenderRuntime().getAuthoredHydrationScriptMarkup();
	}

	public resolveTrackedRenderOutput(projectForeign?: ForeignSlottedProjector): { value: JsxRenderable } {
		return this.getOrCreateRenderRuntime().resolveTrackedRenderOutput(projectForeign);
	}

	private getOrCreateRenderRuntime() {
		if (this.renderRuntime) {
			return this.renderRuntime;
		}

		this.renderRuntime = new RenderRuntime(this as RenderRuntimeHost);
		return this.renderRuntime;
	}
}

Object.defineProperty(RadiantElement.prototype, RADIANT_ELEMENT_BRAND, {
	value: true,
	configurable: true,
});

/**
 * @remarks A view that renders into a detached tree sets the children on the element before it upgrades, as
 * an own property that would hide the setter.
 */
function adoptPreUpgradeChildrenValue(element: RadiantElement): void {
	if (!Object.prototype.hasOwnProperty.call(element, CUSTOM_ELEMENT_CHILDREN_SYMBOL)) {
		return;
	}

	const value = Reflect.get(element, CUSTOM_ELEMENT_CHILDREN_SYMBOL) as JsxRenderable;
	Reflect.deleteProperty(element, CUSTOM_ELEMENT_CHILDREN_SYMBOL);
	element[CUSTOM_ELEMENT_CHILDREN_SYMBOL] = value;
}

/**
 * @remarks A server-rendered host hydrates even when its view left no marker of its own, such as a view whose
 * only bindings are on the hosts it renders: those hosts are adopted rather than rebuilt.
 */
function shouldHydrateOnConnect(component: RadiantElement): boolean {
	return isRadiantHydratorInstalled() && (component.isServerRendered || hasHydrationMarkers(component));
}
