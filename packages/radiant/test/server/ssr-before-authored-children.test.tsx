// @vitest-environment node
import '../../src/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { ContextProvider, createContext, provideContext, resolveSsrContextValue } from '../../src/context';
import { RadiantElement } from '../../src/core/radiant-element';
import { registerSsrPreparationCallback } from '../../src/core/ssr-preparation';
import { customElement } from '../../src/decorators/custom-element';
import { prop } from '../../src/decorators/prop';
import { withRadiantServerCustomElementRenderBridge } from '../../src/server/element-ssr/radiant-element-ssr-bridge';

const labelContext = createContext<{ early: string; late: string }>(Symbol('before-authored-children-label'));

@customElement('before-authored-children-provider')
class BeforeAuthoredChildrenProvider extends RadiantElement {
	@prop({ type: String, defaultValue: '' }) label: string;

	@provideContext({ context: labelContext, initialValue: { early: '', late: '' } })
	provider: ContextProvider<typeof labelContext>;

	constructor() {
		super();
		registerSsrPreparationCallback(
			this,
			() => this.provider.setContext({ ...this.provider.getContext(), early: this.label }),
			'beforeAuthoredChildren',
		);
		registerSsrPreparationCallback(this, () =>
			this.provider.setContext({ ...this.provider.getContext(), late: this.label }),
		);
	}
}

@customElement('before-authored-children-reader')
class BeforeAuthoredChildrenReader extends RadiantElement {
	constructor() {
		super();
		registerSsrPreparationCallback(this, () => {
			const value = resolveSsrContextValue(labelContext);
			this.setAttribute('data-early', value?.early ?? 'none');
			this.setAttribute('data-late', value?.late ?? 'none');
		});
	}
}

void BeforeAuthoredChildrenProvider;
void BeforeAuthoredChildrenReader;

describe('registerSsrPreparationCallback with beforeAuthoredChildren', () => {
	it('lets a child read context published from host props, but not context a default callback sets', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(
				<before-authored-children-provider label="from-props">
					<before-authored-children-reader />
				</before-authored-children-provider>,
			),
		);

		expect(html).toContain('data-early="from-props"');
		expect(html).toMatch(/\sdata-late(?=[\s>])/);
		expect(html).not.toContain('data-late="from-props"');
	});

	it('never runs a callback registered with the boolean the phases replaced', () => {
		const ran: string[] = [];

		@customElement('boolean-phase-host')
		class BooleanPhaseHost extends RadiantElement {
			constructor() {
				super();
				for (const flag of [true, false]) {
					// @ts-expect-error A boolean is no longer a phase.
					registerSsrPreparationCallback(this, () => ran.push(String(flag)), flag);
				}
			}
		}
		void BooleanPhaseHost;

		const html = withRadiantServerCustomElementRenderBridge(() => renderToString(<boolean-phase-host />));

		expect(html).toContain('<boolean-phase-host');
		expect(ran).toEqual([]);
	});
});
