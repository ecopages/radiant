import type { JSX_PROPS } from '@ecopages/jsx';
import {
	RadiantElement,
	bindTo,
	customElement,
	onUpdated,
	prop,
	queryAll,
	registerSsrPreparationCallback,
} from '@ecopages/radiant';
import { createEventListenerController } from '../../../controllers/event-listener-controller';
import { createMutationController } from '../../../controllers/mutation-controller';
import { linkOptionDescription } from '../shared/option-description';
import { nonEmpty } from '@/lib/non-empty';
import { announceControlConnect, registerCatalogControl } from '@/lib/form/control-protocol';
import { disabledMembers, stringValueAdapter } from '@/lib/form/value-adapters';

export type RuiRadioGroupProps = {
	/** Currently selected value. Reflects to markup. */
	value?: string;
	/** Form field name shared by all radios in the group. */
	name?: string;
	/** Accessible name for the group when no visible legend is slotted. */
	label?: string;
	/** Disable every radio in the group. Default: `false`. */
	disabled?: boolean;
};

function addsRadio({ addedNodes }: MutationRecord): boolean {
	const radio = 'input[type="radio"]';
	return Array.from(addedNodes).some(
		(node) => node instanceof Element && (node.matches(radio) || node.querySelector(radio) !== null),
	);
}

registerCatalogControl('rui-radio-group', {
	...stringValueAdapter,
	events: 'members',
	disabled: disabledMembers('input[type="radio"]'),
});

/**
 * `<rui-radio-group>` — radio group behavior host.
 *
 * The custom element is a behavior host: it does not render the composed tree.
 * Import the script and place light-DOM children that match the contract below,
 * or use the `RuiRadioGroup` view helpers which stamp the same targets.
 *
 * Implements the WAI-ARIA APG Radio Group pattern using native
 * `<input type="radio">` controls. Arrow-key navigation and Space activation
 * are provided by the browser.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-radio-group-root]` — radiogroup container. Host sets `aria-label`, `aria-disabled`.
 * - `input[type="radio"]` — one per option. Host sets `name`, `checked`, `disabled`.
 *
 * Per radio:
 * - `value` — selection identity.
 * - `data-disabled` — per-item disabled flag preserved when the group is enabled.
 * - `[data-option-description]` — optional second line inside the radio's `<label>`, with `aria-hidden="true"` so it
 *   stays out of the name. Host sets its `id` (if missing) and lists it in the radio's `aria-describedby`.
 *
 * Do not set `name`, `checked`, or `disabled` on radios — the host owns those, on radios added later too.
 *
 * Nested hosts: none.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/radio/
 *
 * @element rui-radio-group
 *
 * @attr {string} value - Selected radio value. Reflects to markup. Default: `''`.
 * @attr {string} name - Form field name shared by all radios in the group. Empty falls back to `rui-radio-group` on each radio. Default: `''`.
 * @attr {string} label - Accessible name when no visible legend is composed. Default: `''`.
 * @attr {boolean} disabled - Disables every radio in the group. Default: `false`.
 *
 *
 * The host dispatches no event. The checked radio's native `input` and `change` bubble through it, and the host
 * syncs `value` in a capture listener on itself, so a bubble listener reads the new value. Act on an event only
 * when `event.target` is that radio.
 *
 * @remarks
 * Minimum headless tree:
 *
 * ```html
 * <rui-radio-group value="pro" name="plan" label="Plan">
 *   <div data-radio-group-root role="radiogroup">
 *     <label><input type="radio" value="free" /> Free</label>
 *     <label><input type="radio" value="pro" /> Pro</label>
 *   </div>
 * </rui-radio-group>
 * ```
 *
 * BEM classes are presentation-only; see view `@cssclass`.
 */
@customElement('rui-radio-group')
export class RuiRadioGroup extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiRadioGroupProps;

	@prop({ type: String, reflect: true, defaultValue: '' }) value: string;
	@prop({ type: String, reflect: true, defaultValue: '' }) name: string;

	@prop({ type: String, defaultValue: '' })
	@bindTo({
		selector: '[data-radio-group-root]',
		attr: 'aria-label',
		map: nonEmpty,
	})
	label: string;

	@prop({ type: Boolean, reflect: true, defaultValue: false })
	@bindTo({
		selector: '[data-radio-group-root]',
		attr: 'aria-disabled',
		map: (disabled) => (disabled ? 'true' : undefined),
	})
	disabled: boolean;

	@queryAll('input[type="radio"]') radioTargets: HTMLInputElement[];

	constructor() {
		super();
		registerSsrPreparationCallback(this, () => {
			this.reflectCheckedForServer();
			this.linkDescriptions();
		});
		createMutationController(this, {
			getTarget: () => this,
			options: { childList: true, subtree: true, attributeFilter: ['id'] },
			onMutate: (records) => {
				if (records.some(addsRadio)) {
					this.syncRadios();
				}
				this.linkDescriptions();
			},
		});
		createEventListenerController(this, {
			getTarget: () => this,
			type: ['input', 'change'],
			options: { capture: true },
			listener: (event) => {
				const input = event.target;
				if (
					input instanceof HTMLInputElement &&
					input.type === 'radio' &&
					input.checked &&
					this.contains(input)
				) {
					this.value = input.value;
				}
			},
		});
	}

	protected override onConnected(): void {
		this.syncRadios();
		this.linkDescriptions();
		announceControlConnect(this);
	}

	private linkDescriptions(): void {
		for (const radio of this.radioTargets) {
			linkOptionDescription(radio, radio.closest('label'));
		}
	}

	/**
	 * Writes the `checked` attribute of the radio that matches `value`, so the server markup of a form that is posted
	 * before this host connects submits the group's value.
	 *
	 * @remarks
	 * The `checked` property does not reflect to an attribute, so `syncRadios` alone leaves the server HTML unchecked.
	 * It syncs first because the `@onUpdated` pass runs only for a prop that was written, and a group with none leaves
	 * every radio's `checked` unset.
	 * Runs only when serializing on the server: in a browser the attribute is the radio's default state, which a form
	 * reset restores, and the property is the live one.
	 */
	private reflectCheckedForServer(): void {
		this.syncRadios();
		for (const radio of this.radioTargets) {
			radio.toggleAttribute('checked', radio.checked);
		}
	}

	private adoptedPick = false;

	/**
	 * Takes a radio the visitor picked before this host upgraded as the group's `value`, the first time the radios are
	 * synced.
	 *
	 * @remarks The pick must be read before the first sync, which writes every radio from `value`. A pick differs from
	 * the radio's `checked` attribute, its default state, so a form finds a group the visitor changed by `checked`
	 * against `defaultChecked`.
	 */
	private adoptPick(): void {
		const radios = this.radioTargets;
		if (this.adoptedPick || radios.length === 0) {
			return;
		}
		this.adoptedPick = true;
		const picked = radios.findLast((radio) => radio.checked && !radio.defaultChecked);
		if (picked) {
			this.value = picked.value;
		}
	}

	@onUpdated(['value', 'name', 'disabled'])
	syncRadios(): void {
		this.adoptPick();
		const groupName = this.name || this.getAttribute('name') || 'rui-radio-group';

		for (const radio of this.radioTargets) {
			radio.name = groupName;
			radio.disabled = this.disabled || radio.hasAttribute('data-disabled');
			radio.checked = this.value !== '' && radio.value === this.value;
		}
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-radio-group': RuiRadioGroup;
	}
}
