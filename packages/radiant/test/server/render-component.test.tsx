import '../../src/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, onTestFinished, test, vi } from 'vitest';
import {
	type ContextProvider,
	consumeContext,
	createContext,
	onContextUpdate,
	provideContext,
} from '../../src/context';
import type { UnknownContext } from '../../src/context/types';
import { registerSsrPreparationCallback } from '../../src/core/ssr-preparation';
import { attr } from '../../src/decorators/attr';
import { onUpdated } from '../../src/decorators/on-updated';
import type { ReadonlyReactiveState } from '../../src/core/reactivity-contract';
import { ensureLegacyHostReady } from '../../src/decorators/legacy/host-readiness';
import { RadiantController } from '../../src/core/radiant-controller';
import { getRadiantElementSsrRuntime } from '../../src/core/radiant-element-ssr-registry';
import { RadiantElement } from '../../src/core/radiant-element';
import { controller } from '../../src/decorators/controller';
import { customElement } from '../../src/decorators/custom-element';
import { registerController } from '../../src/controller-registry';
import { createRenderId } from '../../src/helpers/create-render-id';
import { createServerRenderEnvironment } from '../../src/server/light-dom-shim';
import {
	modulePreloadAsset,
	renderComponent,
	renderComponentWithPreview,
	renderComponentToPayload,
	renderComponentToString,
	scriptModuleAsset,
	styleAsset,
	toRenderedComponentPayload,
	type RenderedComponentAsset,
} from '../../src/server/render-component';
import { renderController, renderControllerToPayload } from '../../src/server/render-controller';
import { resolveSsrContextValue } from '../../src/context';
import { runWithSsrProviderStack, withSsrContextProviders } from '../../src/server/context-ssr';
import { getOrCreateRadiantElementSsrRuntime } from '../../src/server/radiant-element-ssr';

declare const __LEGACY_ENVIRONMENT__: boolean;

const cardAssets: readonly RenderedComponentAsset[] = [
	{ kind: 'script-module', src: '/assets/render-component-card.js', stage: 'hydrate' },
];

@customElement('render-component-card-test')
class RenderComponentCard extends RadiantElement {
	count = 1;
	label = 'Initial label';

	override render() {
		return (
			<section>
				<p data-count={String(this.count)}>Count: {this.count}</p>
				<p>{this.label}</p>
			</section>
		);
	}
}

@customElement('render-component-loader-card-test')
class RenderComponentLoaderCard extends RadiantElement {
	message = 'loader default';

	override render() {
		return <p>{this.message}</p>;
	}
}

@customElement('render-component-nested-child-test')
class RenderComponentNestedChild extends RadiantElement {
	override render() {
		return (
			<button class="todo__item-remove" type="button" data-ref="remove-todo" aria-label="Remove todo">
				<svg
					class="pointer-events-none"
					width="20"
					height="20"
					aria-hidden="true"
					focusable="false"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
				>
					<path d="M18 6 6 18" />
					<path d="m6 6 12 12" />
				</svg>
			</button>
		);
	}
}

@customElement('render-component-nested-parent-test')
class RenderComponentNestedParent extends RadiantElement {
	override render() {
		return (
			<section class="nested-parent-shell" data-label="parent-shell">
				<p class="nested-parent-copy">Parent bindings first</p>
				<render-component-nested-child-test />
				<render-component-nested-child-test />
			</section>
		);
	}
}

@customElement('render-component-slotted-card-test')
class RenderComponentSlottedCard extends RadiantElement {
	override render() {
		return (
			<section>
				<div>{this.slotted}</div>
			</section>
		);
	}
}

const renderComponentContext = createContext<{ label: string }>(Symbol('render-component-context'));

@customElement('render-component-context-card-test')
class RenderComponentContextCard extends RadiantElement {
	@consumeContext(renderComponentContext) contextProvider!: ContextProvider<typeof renderComponentContext>;

	@onContextUpdate({ context: renderComponentContext, select: (context) => context.label, subscribe: false })
	updateLabel(label: string) {
		this.setAttribute('data-selected-label', label);
	}

	override render() {
		return (
			<p data-context-provider={this.contextProvider ? 'resolved' : 'missing'}>
				{this.getAttribute('data-selected-label') ?? 'missing'}
			</p>
		);
	}
}

class RenderComponentLogger {
	log(_message: string) {}
}

const renderComponentHydrationContext = createContext<{ count: number; logger: RenderComponentLogger }>(
	Symbol('render-component-hydration-context'),
);

const renderControllerContext = createContext<{ label: string }>(Symbol('render-controller-context'));

const renderControllerHydrationContext = createContext<{ count: number; logger: RenderComponentLogger }>(
	Symbol('render-controller-hydration-context'),
);

@customElement('render-component-hydrated-provider-test')
class RenderComponentHydratedProvider extends RadiantElement {
	@provideContext<typeof renderComponentHydrationContext>({
		context: renderComponentHydrationContext,
		initialValue: { count: 0, logger: new RenderComponentLogger() },
		hydrate: Object,
		serialize: ({ count }) => ({ count }),
	})
	provider!: ContextProvider<typeof renderComponentHydrationContext>;

	override render() {
		return <p>Count: {this.provider.getContext().count}</p>;
	}
}

@controller('render-controller-context-provider')
class RenderControllerContextProvider extends RadiantController {
	@provideContext<typeof renderControllerContext>({
		context: renderControllerContext,
		initialValue: { label: 'initial controller context' },
	})
	provider!: ContextProvider<typeof renderControllerContext>;

	override render() {
		const context = resolveSsrContextValue(renderControllerContext);

		return <p data-context-provider={context ? 'resolved' : 'missing'}>{context?.label ?? 'missing'}</p>;
	}
}

@controller('render-controller-context-consumer')
class RenderControllerContextConsumer extends RadiantController {
	@consumeContext(renderControllerContext) contextProvider!: ContextProvider<typeof renderControllerContext>;
	connectedContextCalls = 0;
	selectorCalls = 0;

	override connectedContextCallback(_context: UnknownContext): void {
		this.connectedContextCalls += 1;
	}

	@onContextUpdate({ context: renderControllerContext, select: (context) => ({ label: context.label }) })
	countSelection(_selection: { label: string }) {
		this.selectorCalls += 1;
	}

	override render() {
		return <p>{this.contextProvider?.getContext().label ?? 'missing'}</p>;
	}
}

const singleDeliveryContext = createContext<{ n: number }>(Symbol('render-component-single-delivery'));

@customElement('render-component-single-delivery-test')
class RenderComponentSingleDeliveryCard extends RadiantElement {
	@consumeContext(singleDeliveryContext) contextProvider!: ContextProvider<typeof singleDeliveryContext>;
	connectedContextCalls = 0;
	selectorCalls = 0;
	prepareCount = 0;
	renderCount = 0;

	constructor() {
		super();
		registerSsrPreparationCallback(this, () => {
			this.prepareCount += 1;
		});
	}

	override connectedContextCallback(_context: UnknownContext): void {
		this.connectedContextCalls += 1;
	}

	@onContextUpdate({ context: singleDeliveryContext, select: (context) => ({ n: context.n }), subscribe: false })
	countSelection(_selection: { n: number }) {
		this.selectorCalls += 1;
	}

	override render() {
		this.renderCount += 1;
		return <p>{this.contextProvider?.getContext().n}</p>;
	}
}

@controller('render-controller-element-context-provider')
class RenderControllerElementContextProvider extends RadiantController {
	@provideContext<typeof renderComponentContext>({
		context: renderComponentContext,
		initialValue: { label: 'initial nested controller context' },
	})
	provider!: ContextProvider<typeof renderComponentContext>;

	override render() {
		return <render-component-context-card-test />;
	}
}

@controller('render-controller-hydrated-provider')
class RenderControllerHydratedProvider extends RadiantController {
	@provideContext<typeof renderControllerHydrationContext>({
		context: renderControllerHydrationContext,
		initialValue: { count: 0, logger: new RenderComponentLogger() },
		hydrate: Object,
		serialize: ({ count }) => ({ count }),
	})
	provider!: ContextProvider<typeof renderControllerHydrationContext>;

	override render() {
		return <p>Count: {this.provider.getContext().count}</p>;
	}
}

@controller('render-controller-card')
class RenderControllerCard extends RadiantController<{ signal: string }> {
	label = 'Initial label';

	@attr({ source: 'data-signal' }) signal = 'idle';

	override render() {
		return (
			<section>
				<p data-signal={this.signal}>Signal: {this.signal}</p>
				<p>{this.label}</p>
			</section>
		);
	}
}

function createReadonlyCount(initial: number) {
	let current = initial;
	const listeners = new Set<(value: number) => void>();
	const member: ReadonlyReactiveState<number> = {
		get: () => current,
		subscribe(notify) {
			listeners.add(notify);
			return () => listeners.delete(notify);
		},
	};

	return {
		member,
		listenerCount: () => listeners.size,
		push(next: number) {
			current = next;
			for (const notify of [...listeners]) notify(next);
		},
	};
}

class RenderControllerReadonlyMember extends RadiantController<{ count: number }> {
	readonly updates: number[] = [];

	constructor(host: Element, member: ReadonlyReactiveState<number>) {
		super(host);
		this.registerReactiveMember('count', member);
	}

	@onUpdated('count')
	onCount() {
		this.updates.push(this.getReactiveMember<number>('count')!.get());
	}

	override render() {
		return <p>Count: {this.$.count}</p>;
	}
}

class ProgrammaticRenderControllerCard extends RadiantController {
	override render() {
		return <p>Programmatic controller</p>;
	}
}

registerController('programmatic-render-controller-card', ProgrammaticRenderControllerCard);

class RenderComponentDefinedSubclass extends RenderComponentCard {}

customElements.define('render-component-defined-subclass-test', RenderComponentDefinedSubclass);

@customElement('render-component-subclass-parent-test')
class RenderComponentSubclassParent extends RadiantElement {
	override render() {
		return <RenderComponentDefinedSubclass />;
	}
}

@customElement('render-id-card-test')
class RenderIdCard extends RadiantElement {
	readonly titleId = createRenderId();

	override render() {
		return (
			<section aria-labelledby={this.titleId}>
				<h2 id={this.titleId}>Title</h2>
				<p id={createRenderId()}>Text</p>
			</section>
		);
	}
}

class RenderIdController extends RadiantController {
	override render() {
		return <p id={createRenderId()}>Text</p>;
	}
}

registerController('render-id-controller-test', RenderIdController);

describe('render-component server helpers', () => {
	test('gives a host the same ids in each render with the same idPrefix', async () => {
		const render = (idPrefix: string) => renderComponentToString(RenderIdCard, { renderOptions: { idPrefix } });

		const markup = await render('page');

		expect(markup).toContain('aria-labelledby="page_ssr0"');
		expect(markup).toContain('id="page_ssr0"');
		expect(markup).toContain('id="page_ssr1"');
		expect(await render('page')).toBe(markup);
		expect(await render('aside')).toBe(markup.replaceAll('page_ssr', 'aside_ssr'));
	});

	test('gives a controller the same id in each render with the same idPrefix', async () => {
		const render = () =>
			renderControllerToPayload(RenderIdController, { tagName: 'div', renderOptions: { idPrefix: 'page' } });

		const { markup } = await render();

		expect(markup).toContain('id="page_ssr0"');
		expect((await render()).markup).toBe(markup);
	});

	test('a subclass registered with customElements.define() renders under its own tag', async () => {
		const direct = await renderComponentToString(RenderComponentDefinedSubclass);
		const nested = await renderComponentToString(RenderComponentSubclassParent);

		expect(direct).toMatch(/^<render-component-defined-subclass-test\b/);
		expect(direct).toContain('Count: 1');
		expect(nested).toContain('<render-component-defined-subclass-test');
		expect(nested).not.toContain('<render-component-card-test');
	});

	test('component SSR activates runtime only for the active render and does not leak JSX hook state', async () => {
		let runtimeDuringInitialize = getRadiantElementSsrRuntime();

		expect(runtimeDuringInitialize).toBeUndefined();

		await renderComponent(RenderComponentCard, {
			initialize: () => {
				runtimeDuringInitialize = getRadiantElementSsrRuntime();
			},
		});

		expect(runtimeDuringInitialize).toBe(getOrCreateRadiantElementSsrRuntime());
		expect(getRadiantElementSsrRuntime()).toBeUndefined();

		expect(renderToString(<render-component-card-test />)).toBe(
			'<render-component-card-test></render-component-card-test>',
		);
	});

	test('concurrent renderComponent() calls keep SSR ambient providers isolated', async () => {
		const [first, second] = await Promise.all([
			renderComponent(RenderComponentContextCard, {
				ssrContext: [{ context: renderComponentContext, value: { label: 'concurrent-a' } }],
			}),
			renderComponent(RenderComponentContextCard, {
				ssrContext: [{ context: renderComponentContext, value: { label: 'concurrent-b' } }],
			}),
		]);

		expect(first.markup).toContain('concurrent-a');
		expect(first.markup).not.toContain('concurrent-b');
		expect(second.markup).toContain('concurrent-b');
		expect(second.markup).not.toContain('concurrent-a');
		expect(getRadiantElementSsrRuntime()).toBeUndefined();
	});

	test('renderComponent() resolves consumed context before initialize', async () => {
		let initializedContext: string | undefined;

		const rendered = await renderComponent(RenderComponentContextCard, {
			ssrContext: [{ context: renderComponentContext, value: { label: 'initialize context value' } }],
			initialize: (component) => {
				initializedContext = component.contextProvider?.getContext().label;
			},
		});

		expect(initializedContext).toBe('initialize context value');
		expect(rendered.markup).toContain('initialize context value');
	});

	test('renderComponent() delivers consumed context to the host once', async () => {
		let host: RenderComponentSingleDeliveryCard | undefined;
		let initializedValue: number | undefined;

		const rendered = await renderComponent(RenderComponentSingleDeliveryCard, {
			ssrContext: [{ context: singleDeliveryContext, value: { n: 5 } }],
			initialize: (component) => {
				host = component;
				initializedValue = component.contextProvider?.getContext().n;
			},
		});

		expect(initializedValue).toBe(5);
		expect(rendered.markup).toContain('<p>5</p>');
		expect(host?.connectedContextCalls).toBe(1);
		expect(host?.selectorCalls).toBe(1);
		expect(host?.prepareCount).toBe(1);
		expect(host?.renderCount).toBe(1);
	});

	test('renderController() resolves consumed context before initialize and delivers it once', async () => {
		const providerHost = new RenderControllerContextProvider(document.createElement('div'));
		ensureLegacyHostReady(providerHost, 'ssr');
		providerHost.provider.setContext({ label: 'controller initialize context' });
		let initializedContext: string | undefined;
		let consumer: RenderControllerContextConsumer | undefined;

		const rendered = await runWithSsrProviderStack(() =>
			withSsrContextProviders([providerHost.provider], () =>
				renderController(RenderControllerContextConsumer, {
					tagName: 'section',
					initialize: (controller) => {
						consumer = controller;
						initializedContext = controller.contextProvider?.getContext().label;
					},
				}),
			),
		);

		expect(initializedContext).toBe('controller initialize context');
		expect(rendered.markup).toContain('<p>controller initialize context</p>');
		expect(consumer?.connectedContextCalls).toBe(1);
		expect(consumer?.selectorCalls).toBe(1);
	});

	test('renderController() observes a read-only member for the server render and releases it', async () => {
		const source = createReadonlyCount(1);
		let prepared: RenderControllerReadonlyMember | undefined;

		const result = await renderController(
			class extends RenderControllerReadonlyMember {
				constructor(host: Element) {
					super(host, source.member);
				}
			},
			{
				tagName: 'section',
				initialize: (instance) => {
					prepared = instance;
					source.push(7);
				},
			},
		);

		expect(result.markup).toContain('Count: <!--[-->7<!--]-->');
		expect(prepared?.updates).toEqual([7]);
		expect(source.listenerCount()).toBe(0);
	});

	test('renderComponent() returns the canonical server render descriptor', async () => {
		const rendered = await renderComponent(RenderComponentCard, {
			initialize: (component) => {
				component.count = 9;
				component.label = 'Canonical render';
			},
			clientModuleSrc: '/assets/render-component-card.js',
			now: () => new Date('2026-03-27T13:30:00.000Z'),
		});

		expect(rendered).toEqual({
			markup: expect.stringContaining('<render-component-card-test'),
			metadata: {
				assets: cardAssets,
				clientModuleUrl: '/assets/render-component-card.js',
				generatedAt: '2026-03-27T13:30:00.000Z',
				tagName: 'render-component-card-test',
			},
			preview: expect.any(Object),
		});
		expect(rendered.markup).toContain('Count: 9');
		expect(rendered.markup).toContain('Canonical render');
		expect(toRenderedComponentPayload(rendered)).toEqual({
			assets: cardAssets,
			clientModuleSrc: '/assets/render-component-card.js',
			generatedAt: '2026-03-27T13:30:00.000Z',
			markup: expect.stringContaining('<render-component-card-test'),
			tagName: 'render-component-card-test',
		});
	});

	test('renderController() returns the canonical server render descriptor for an explicit host', async () => {
		const rendered = await renderController(RenderControllerCard, {
			host: {
				class: 'render-controller-card-test',
				data: {
					signal: 'ready',
				},
			},
			clientModuleSrc: '/assets/render-controller-card.js',
			initialize: (controller) => {
				controller.label = 'Controller render';
				controller.host.setAttribute('data-stage', 'server');
			},
			now: () => new Date('2026-03-27T13:31:00.000Z'),
			tagName: 'div',
		});

		expect(rendered.markup).toContain('class="render-controller-card-test"');
		expect(rendered.markup).toContain('data-controller="render-controller-card"');
		expect(rendered.markup).toContain('data-signal="ready"');
		expect(rendered.markup).toContain('data-stage="server"');
		expect(rendered.metadata).toEqual({
			assets: [{ kind: 'script-module', src: '/assets/render-controller-card.js', stage: 'hydrate' }],
			clientModuleUrl: '/assets/render-controller-card.js',
			generatedAt: '2026-03-27T13:31:00.000Z',
			tagName: 'div',
		});
		expect(rendered.markup).toContain('Signal: ready');
		expect(rendered.markup).toContain('Controller render');
	});

	test('renderController() runs subclass connect logic before serializing markup', async () => {
		class LifecycleRenderController extends RadiantController {
			label = 'before connect';

			override connect(): void {
				super.connect();
				this.label = 'after connect';
				this.host.toggleAttribute('aria-busy', true);
			}

			override render() {
				return <p>{this.label}</p>;
			}
		}

		const rendered = await renderController(LifecycleRenderController, {
			tagName: 'div',
		});

		expect(rendered.markup).toContain('aria-busy');
		expect(rendered.markup).toContain('<p>after connect</p>');
	});

	test('renderController() supports connect-time dataset, classList, ownerDocument, and getRootNode access', async () => {
		class HostApiRenderController extends RadiantController {
			override connect(): void {
				super.connect();
				const host = this.host as HTMLElement;

				host.dataset.phase = 'connected';
				host.classList.add('ssr-ready');
				host.setAttribute('data-owner-document', host.ownerDocument ? 'yes' : 'no');
				host.setAttribute('data-root-node-type', String(host.getRootNode().nodeType));
			}

			override render() {
				return <p>Host API SSR</p>;
			}
		}

		const rendered = await renderController(HostApiRenderController, {
			tagName: 'section',
		});

		expect(rendered.markup).toContain('class="ssr-ready"');
		expect(rendered.markup).toContain('data-phase="connected"');
		expect(rendered.markup).toContain('data-owner-document="yes"');
		expect(rendered.markup).toContain('data-root-node-type="1"');
		expect(rendered.markup).toContain('<p>Host API SSR</p>');
	});

	test('renderControllerToPayload() returns the portable fragment payload shape', async () => {
		const payload = await renderControllerToPayload(RenderControllerCard, {
			host: {
				data: {
					signal: 'steady',
				},
			},
			tagName: 'section',
		});

		expect(payload.assets).toEqual([]);
		expect(payload.clientModuleSrc).toBeUndefined();
		expect(payload.generatedAt).toEqual(expect.any(String));
		expect(payload.tagName).toBe('section');
		expect(payload.markup).toContain('<section');
		expect(payload.markup).toContain('data-controller="render-controller-card"');
		expect(payload.markup).toContain('data-signal="steady"');
		expect(payload.markup).toContain('Signal: steady');
	});

	test('renderController() expands jsx-like host data and aria objects and lets explicit flat attributes override inference', async () => {
		const rendered = await renderController(RenderControllerCard, {
			host: {
				aria: {
					labelledBy: 'controller-title',
				},
				class: ['render-controller-card-test', { emphasized: true }],
				data: {
					signal: 'armed',
				},
			},
			attributes: {
				'data-controller': 'flat-controller',
			},
			tagName: 'div',
		});

		expect(rendered.markup).toContain('class="render-controller-card-test emphasized"');
		expect(rendered.markup).toContain('aria-labelled-by="controller-title"');
		expect(rendered.markup).toContain('data-signal="armed"');
		expect(rendered.markup).toContain('data-controller="flat-controller"');
	});

	test('renderController() skips a function attribute instead of writing its source, and warns once', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		onTestFinished(() => warn.mockRestore());
		const handler = () => 'secret source';

		const rendered = await renderController(RenderControllerCard, {
			attributes: { 'data-function-attr': handler, title: 'kept' } as unknown as Record<string, string>,
			host: { data: { 'function-data': handler } as unknown as Record<string, string> },
			tagName: 'div',
		});

		expect(rendered.markup).toContain('title="kept"');
		expect(rendered.markup).not.toContain('data-function-attr');
		expect(rendered.markup).not.toContain('data-function-data');
		expect(rendered.markup).not.toContain('secret source');
		expect(
			warn.mock.calls.filter((call) => String(call[0]).includes('attribute "data-function-attr"')),
		).toHaveLength(1);
	});

	test('renderController() infers data-controller metadata from programmatic registration', async () => {
		const rendered = await renderController(ProgrammaticRenderControllerCard, {
			tagName: 'article',
		});

		expect(rendered.markup).toContain('data-controller="programmatic-render-controller-card"');
		expect(rendered.markup).toContain('Programmatic controller');
	});

	test('renderController() exposes controller-provided SSR context during server render', async () => {
		const rendered = await renderController(RenderControllerContextProvider, {
			tagName: 'section',
			initialize: (controller) => {
				controller.provider.setContext({ label: 'SSR controller context value' });
			},
		});

		expect(rendered.markup).toContain('data-context-provider="resolved"');
		expect(rendered.markup).toContain('SSR controller context value');
	});

	test('renderController() exposes controller-provided SSR context to nested custom elements', async () => {
		const rendered = await renderController(RenderControllerElementContextProvider, {
			tagName: 'section',
			initialize: (controller) => {
				controller.provider.setContext({ label: 'nested controller context value' });
			},
		});

		expect(rendered.markup).toContain('<render-component-context-card-test');
		expect(rendered.markup).toContain('data-context-provider="resolved"');
		expect(rendered.markup).toContain('nested controller context value');
	});

	describe('controller provider hydration markup', () => {
		test('renderController() emits valid provider hydration markup without client-only fields', async () => {
			const rendered = await renderController(RenderControllerHydratedProvider, {
				tagName: 'section',
				initialize: (controller) => {
					controller.provider.setContext({ count: 5 });
				},
			});

			expect(rendered.markup).toContain(
				'<script type="application/json" data-hydration data-hydration-type="context" data-hydration-key="render-controller-hydrated-provider:provider">{"count":5}</script>',
			);
			expect(rendered.markup).not.toContain('&quot;');
			expect(rendered.markup).not.toContain('logger');
		});

		test('renderController() omits provider hydration markup in plain mode', async () => {
			const rendered = await renderController(RenderControllerHydratedProvider, {
				tagName: 'section',
				renderOptions: { mode: 'plain' },
				initialize: (controller) => {
					controller.provider.setContext({ count: 5 });
				},
			});

			expect(rendered.markup).not.toContain('data-hydration-type="context"');
			expect(rendered.markup).not.toContain('{"count":5}');
		});
	});

	test('renderComponent() prepares authored content through a server render environment', async () => {
		const rendered = await renderComponent(RenderComponentSlottedCard, {
			authoredContent: '<h2>Server heading</h2><p>Server body</p>',
			environment: createServerRenderEnvironment(),
		});

		expect(rendered.markup).toContain(
			'<div><!--radiant-slotted--><h2>Server heading</h2><p>Server body</p><!--/radiant-slotted--></div>',
		);
	});

	test('renderComponent() lets adapters prepare host content before it is slotted', async () => {
		const rendered = await renderComponent(RenderComponentSlottedCard, {
			prepareHost: (host) => {
				host.insertAdjacentHTML('beforeend', '<h2>Prepared heading</h2><p>Prepared body</p>');
			},
		});

		expect(rendered.markup).toContain(
			'<div><!--radiant-slotted--><h2>Prepared heading</h2><p>Prepared body</p><!--/radiant-slotted--></div>',
		);
	});

	test('renderComponent() exposes ambient SSR context to standalone consumers', async () => {
		const rendered = await renderComponent(RenderComponentContextCard, {
			ssrContext: [{ context: renderComponentContext, value: { label: 'SSR context value' } }],
		});

		expect(rendered.markup).toContain('data-context-provider="resolved"');
		expect(rendered.markup).toContain('SSR context value');
	});

	describe('provider hydration markup', () => {
		test('renderComponent() emits valid provider hydration markup without client-only fields', async () => {
			const rendered = await renderComponent(RenderComponentHydratedProvider, {
				initialize: (component) => {
					component.provider.setContext({ count: 5 });
				},
			});

			expect(rendered.markup).toContain(
				'<script type="application/json" data-hydration data-hydration-type="context" data-hydration-key="provider">{"count":5}</script>',
			);
			expect(rendered.markup).not.toContain('&quot;');
			expect(rendered.markup).not.toContain('logger');
		});
	});

	test('renderComponentWithPreview() infers metadata and returns preview output', async () => {
		const now = new Date('2026-03-27T12:00:00.000Z');
		let resolvedComponent: CustomElementConstructor | undefined;

		const rendered = await renderComponentWithPreview(RenderComponentCard, {
			initialize: (component) => {
				component.count = 7;
				component.label = 'Configured label';
			},
			now: () => now,
			resolveClientModuleSrc: (component) => {
				resolvedComponent = component;
				return '/assets/render-component-card.js';
			},
		});

		expect(resolvedComponent).toBe(RenderComponentCard);
		expect(rendered.assets).toEqual(cardAssets);
		expect(rendered.generatedAt).toBe(now.toISOString());
		expect(rendered.clientModuleSrc).toBe('/assets/render-component-card.js');
		expect(rendered.tagName).toBe('render-component-card-test');
		expect(rendered.markup).toContain('<render-component-card-test');
		expect(rendered.markup).toContain('Count: 7');
		expect(rendered.markup).toContain('Configured label');
		expect(rendered.preview).toEqual(expect.any(Object));
	});

	test('renderComponentToPayload() accepts load() options and omits preview output', async () => {
		const payload = await renderComponentToPayload({
			load: async () => RenderComponentLoaderCard,
			initialize: (component) => {
				component.message = 'Loaded message';
			},
			clientModuleSrc: '/assets/loader-card.js',
		});

		expect(payload).toEqual({
			assets: [{ kind: 'script-module', src: '/assets/loader-card.js', stage: 'hydrate' }],
			clientModuleSrc: '/assets/loader-card.js',
			generatedAt: expect.any(String),
			markup: '<render-component-loader-card-test data-radiant-ssr><p>Loaded message</p></render-component-loader-card-test>',
			tagName: 'render-component-loader-card-test',
		});
	});

	test('renderComponentToString() returns markup for constructor calls', async () => {
		const markup = await renderComponentToString(RenderComponentCard, {
			initialize: (component) => {
				component.count = 3;
				component.label = 'String only';
			},
		});

		expect(markup).toContain('<render-component-card-test');
		expect(markup).toContain('Count: 3');
		expect(markup).toContain('String only');
	});

	test('renderComponentToString() renders light DOM hosts when ShadowRoot is unavailable globally', async () => {
		const originalShadowRoot = globalThis.ShadowRoot;

		vi.stubGlobal('ShadowRoot', undefined);

		try {
			const markup = await renderComponentToString(RenderComponentCard, {
				initialize: (component) => {
					component.count = 5;
					component.label = 'Node SSR';
				},
			});

			expect(markup).toContain('<render-component-card-test');
			expect(markup).toContain('Count: 5');
			expect(markup).toContain('Node SSR');
		} finally {
			vi.stubGlobal('ShadowRoot', originalShadowRoot);
		}
	});

	test('renderComponentToString() resets hydration marker indexes for nested custom-element hosts', async () => {
		expect(RenderComponentNestedChild).toBeDefined();

		const markup = await renderComponentToString(RenderComponentNestedParent);

		const childMatches = Array.from(
			markup.matchAll(
				/<render-component-nested-child-test data-radiant-ssr>([\s\S]*?)<\/render-component-nested-child-test>/g,
			),
		).map((match) => match[1] ?? '');

		expect(childMatches).toHaveLength(2);

		for (const childMarkup of childMatches) {
			expect(childMarkup).toContain('data-radiant-jsx-bind-0="attr:class"');
			expect(childMarkup).toContain('data-radiant-jsx-bind-9="attr:viewBox"');
			expect(childMarkup).toContain('data-radiant-jsx-bind-16="attr:d"');
			expect(childMarkup).not.toContain('data-radiant-jsx-bind-17');
		}
	});

	test('renderComponent() resolves explicit asset metadata', async () => {
		const rendered = await renderComponent(RenderComponentCard, {
			resolveAssets: () => [
				{ kind: 'style', href: '/assets/render-component-card.css' },
				{ kind: 'modulepreload', href: '/assets/render-component-card.js' },
			],
		});

		expect(rendered.metadata.assets).toEqual([
			{ kind: 'style', href: '/assets/render-component-card.css' },
			{ kind: 'modulepreload', href: '/assets/render-component-card.js' },
		]);
		expect(rendered.metadata.clientModuleUrl).toBeUndefined();
	});

	test('renderComponent() deduplicates clientModuleSrc when assets already contain the same script-module', async () => {
		const rendered = await renderComponent(RenderComponentCard, {
			clientModuleSrc: '/assets/render-component-card.js',
			assets: [
				{ kind: 'script-module', src: '/assets/render-component-card.js', stage: 'hydrate' },
				{ kind: 'style', href: '/assets/render-component-card.css' },
			],
		});

		expect(rendered.metadata.assets).toEqual([
			{ kind: 'script-module', src: '/assets/render-component-card.js', stage: 'hydrate' },
			{ kind: 'style', href: '/assets/render-component-card.css' },
		]);
	});

	test('renderComponent() prepends clientModuleSrc when assets do not contain it', async () => {
		const rendered = await renderComponent(RenderComponentCard, {
			clientModuleSrc: '/assets/render-component-card.js',
			assets: [{ kind: 'style', href: '/assets/render-component-card.css' }],
		});

		expect(rendered.metadata.assets).toEqual([
			{ kind: 'script-module', src: '/assets/render-component-card.js', stage: 'hydrate' },
			{ kind: 'style', href: '/assets/render-component-card.css' },
		]);
	});

	test('scriptModuleAsset() creates a script-module asset with default stage', () => {
		expect(scriptModuleAsset('/entry.js')).toEqual({ kind: 'script-module', src: '/entry.js', stage: 'hydrate' });
		expect(scriptModuleAsset('/entry.js', 'idle')).toEqual({
			kind: 'script-module',
			src: '/entry.js',
			stage: 'idle',
		});
	});

	test('modulePreloadAsset() creates a modulepreload asset', () => {
		expect(modulePreloadAsset('/dep.js')).toEqual({ kind: 'modulepreload', href: '/dep.js' });
	});

	test('styleAsset() creates a style asset with optional media', () => {
		expect(styleAsset('/style.css')).toEqual({ kind: 'style', href: '/style.css' });
		expect(styleAsset('/print.css', 'print')).toEqual({ kind: 'style', href: '/print.css', media: 'print' });
	});

	test('renderComponentWithPreview() throws when tag metadata is missing', async () => {
		class UntaggedRenderable {}

		await expect(
			renderComponentWithPreview(
				UntaggedRenderable as unknown as CustomElementConstructor & { new (): UntaggedRenderable },
			),
		).rejects.toThrow('UntaggedRenderable is missing @customElement metadata.');
	});

	test('renderComponent() rejects host preparation for non-element renderables', async () => {
		class StringOnlyRenderable {}

		await expect(
			renderComponent(
				StringOnlyRenderable as unknown as CustomElementConstructor & { new (): StringOnlyRenderable },
				{
					tagName: 'string-only-renderable',
					prepareHost: () => {},
				},
			),
		).rejects.toThrow(
			'StringOnlyRenderable cannot prepare SSR host content because it does not expose an innerHTML host surface.',
		);
	});

	test('concurrent renders resolve independent SSR context values', async () => {
		const concurrentContext = createContext<{ id: number }>(Symbol('concurrent-context'));

		@customElement('concurrent-context-card-test')
		class ConcurrentContextCard extends RadiantElement {
			@consumeContext(concurrentContext) provider!: ContextProvider<typeof concurrentContext>;

			@onContextUpdate({ context: concurrentContext, select: (ctx) => ctx.id, subscribe: false })
			applyId(id: number) {
				this.setAttribute('data-id', String(id));
			}

			override render() {
				return <p data-id={this.getAttribute('data-id') ?? 'missing'}>Card</p>;
			}
		}

		const [markupA, markupB] = await Promise.all([
			renderComponentToString(ConcurrentContextCard, {
				ssrContext: [{ context: concurrentContext, value: { id: 1 } }],
			}),
			renderComponentToString(ConcurrentContextCard, {
				ssrContext: [{ context: concurrentContext, value: { id: 2 } }],
			}),
		]);

		expect(markupA).toContain('data-id="1"');
		expect(markupB).toContain('data-id="2"');
	});

	test('renderController() rejects tagName breakout payloads', async () => {
		await expect(
			renderController(RenderControllerCard, {
				tagName: 'div><img src=x onerror=alert(1)><x',
			}),
		).rejects.toThrow(/Invalid Controller SSR host tagName/);
	});

	test('renderController() rejects invalid host attribute names', async () => {
		await expect(
			renderController(RenderControllerCard, {
				tagName: 'div',
				attributes: {
					'onerror="alert(1)" data-x': '1',
				},
			}),
		).rejects.toThrow(/Invalid HTML attribute name/);
	});

	test('renderComponent() rejects invalid tagName overrides', async () => {
		await expect(
			renderComponent(RenderComponentCard, {
				tagName: 'div><script>',
			}),
		).rejects.toThrow(/Invalid Component SSR host tagName/);
	});
});
