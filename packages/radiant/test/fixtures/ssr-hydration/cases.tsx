import '../../../src/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import {
	renderRadiantElementHostToString,
	renderRadiantElementViewToString,
	withRadiantServerCustomElementRenderBridge,
} from '../../../src/server/radiant-element-ssr';
import {
	DeferredHydratedCard,
	HydratedArrayPropCard,
	HydratedComplexSlotCard,
	HydratedConditionalSlotCard,
	HydratedCounter,
	HydratedCounterBinding,
	HydratedFragmentSlotParent,
	HydratedKeyedHostsParent,
	HydratedLateChildParent,
	HydratedMarkerSlotParent,
	HydratedNestedHostParent,
	HydratedRegionParent,
	HydratedRenderId,
	HydratedRootSlotParent,
	HydratedStaticView,
	HydratedShellCard,
	HydratedThirdPartyParent,
	HydratedSlotCard,
	HydratedOptionalChildrenParent,
	NonHydratedCounter,
	pageBuyCardView,
	pageSlotCardView,
	staticPageBindlessCardView,
	staticPageSlotCardView,
} from './components';
import { HydratedRefProvider } from './context-ref';
import { HydratedOrderParent } from './define-order';
import { LIFECYCLE_PREFIX, defineLifecycleChild, defineLifecycleParent } from './lifecycle-pair';
import './late-child';

defineLifecycleChild(LIFECYCLE_PREFIX, []);
const HydratedLifecycleParent = defineLifecycleParent(LIFECYCLE_PREFIX, []);

function withHost(tagName: string, viewMarkup: string): string {
	return `<${tagName}>${viewMarkup}</${tagName}>`;
}

/** Server renders, on the minimal DOM, of the markup each browser hydration test starts from. */
export const SSR_HYDRATION_CASES: Record<string, () => string> = {
	counter: () =>
		withHost('hydrated-counter-test', renderRadiantElementViewToString(new HydratedCounter(), { mode: 'hydrate' })),
	'render-id': () =>
		withRadiantServerCustomElementRenderBridge(() =>
			renderToString(<HydratedRenderId />, { mode: 'hydrate', idPrefix: 'page' }),
		),
	'slot-card': () => {
		const element = new HydratedSlotCard();
		element.innerHTML = '<h2>SSR header</h2><p>SSR body</p>';
		return renderRadiantElementHostToString(element, { mode: 'hydrate' });
	},
	'conditional-slot': () => {
		const element = new HydratedConditionalSlotCard();
		element.innerHTML = '<em>child</em>';
		return renderRadiantElementHostToString(element, { mode: 'hydrate' });
	},
	'view-owned-shell': () => {
		const element = new HydratedShellCard();
		element.innerHTML = '<h2>Title</h2><p>Body</p>';
		return renderRadiantElementHostToString(element, { mode: 'hydrate' });
	},
	'marker-slot-parent': () => renderRadiantElementHostToString(new HydratedMarkerSlotParent(), { mode: 'hydrate' }),
	'root-slot-parent': () => renderRadiantElementHostToString(new HydratedRootSlotParent(), { mode: 'hydrate' }),
	'root-slot-parent-plain': () => renderRadiantElementHostToString(new HydratedRootSlotParent(), { mode: 'plain' }),
	'static-view': () => renderRadiantElementHostToString(new HydratedStaticView(), { mode: 'hydrate' }),
	'fragment-slot-parent': () =>
		renderRadiantElementHostToString(new HydratedFragmentSlotParent(), { mode: 'hydrate' }),
	'complex-slot-card': () => {
		const element = new HydratedComplexSlotCard();
		element.innerHTML =
			'<h2 data-note="1 > 0">SSR header</h2><article data-kind="primary"><p>SSR body</p></article><radiant-component-counter count="4" label="Projected SSR counter"></radiant-component-counter><p>SSR footer</p>';
		return renderRadiantElementHostToString(element, { mode: 'hydrate' });
	},
	'non-hydrated-counter': () =>
		withHost(
			'non-hydrated-counter-test',
			renderRadiantElementViewToString(new NonHydratedCounter(), { mode: 'hydrate' }),
		),
	'counter-binding': () =>
		withHost(
			'hydrated-counter-binding-test',
			renderRadiantElementViewToString(new HydratedCounterBinding(), { mode: 'hydrate' }),
		),
	'array-prop': () => {
		const element = new HydratedArrayPropCard();
		element.items = [{ label: 'first' }, { label: 'second' }];
		return renderRadiantElementHostToString(element, { mode: 'hydrate' });
	},
	'deferred-card': () =>
		withHost(
			'deferred-hydrated-card-test',
			renderRadiantElementViewToString(new DeferredHydratedCard(), { mode: 'hydrate' }),
		),
	'optional-children-parent': () =>
		renderRadiantElementHostToString(new HydratedOptionalChildrenParent(), { mode: 'hydrate' }),
	'page-buy-card': () =>
		withRadiantServerCustomElementRenderBridge(() =>
			renderToString(
				pageBuyCardView(0, () => undefined),
				{ mode: 'hydrate' },
			),
		),
	'page-slot-card': () =>
		withRadiantServerCustomElementRenderBridge(() => renderToString(pageSlotCardView(), { mode: 'hydrate' })),
	'static-page-bindless-card': () =>
		withRadiantServerCustomElementRenderBridge(() =>
			renderToString(staticPageBindlessCardView(), { mode: 'hydrate' }),
		),
	'static-page-slot-card': () =>
		withRadiantServerCustomElementRenderBridge(() => renderToString(staticPageSlotCardView(), { mode: 'hydrate' })),
	'region-parent': () => renderRadiantElementHostToString(new HydratedRegionParent(), { mode: 'hydrate' }),
	'nested-host-parent': () => renderRadiantElementHostToString(new HydratedNestedHostParent(), { mode: 'hydrate' }),
	'keyed-hosts-parent': () => renderRadiantElementHostToString(new HydratedKeyedHostsParent(), { mode: 'hydrate' }),
	'third-party-parent': () => renderRadiantElementHostToString(new HydratedThirdPartyParent(), { mode: 'hydrate' }),
	'late-child-parent': () => renderRadiantElementHostToString(new HydratedLateChildParent(), { mode: 'hydrate' }),
	'define-order-parent': () => renderRadiantElementHostToString(new HydratedOrderParent(), { mode: 'hydrate' }),
	'context-ref-provider': () => renderRadiantElementHostToString(new HydratedRefProvider(), { mode: 'hydrate' }),
	'lifecycle-parent': () => renderRadiantElementHostToString(new HydratedLifecycleParent(), { mode: 'hydrate' }),
};
