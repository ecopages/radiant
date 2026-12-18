import type { JSX_PROPS } from '@ecopages/jsx';
import {
	RadiantElement,
	bindTo,
	customElement,
	onEvent,
	onUpdated,
	prop,
	registerSsrPreparationCallback,
} from '@ecopages/radiant';
import { provideContext } from '@ecopages/radiant/context';
import type { ContextProvider } from '@ecopages/radiant/context';
import { createEventListenerController } from '../../../controllers/event-listener-controller';
import { createMutationController } from '../../../controllers/mutation-controller';
import { linkOptionDescription } from '../shared/option-description';
import { nonEmpty } from '@/lib/non-empty';
import { RuiCheckbox } from '../checkbox/checkbox.script';
import { multiValuePropOptions, type ViewMultiValue } from '@/lib/multi-value';
import { announceControlConnect, RUI_CONTROL_CONNECT_EVENT } from '@/lib/form/control-protocol';
import { checkboxGroupContext, groupCheckboxState } from '../checkbox/checkbox-group-context';

export type RuiCheckboxGroupOrientation = 'horizontal' | 'vertical';

export type RuiCheckboxGroupProps = {
	/** Selected checkbox values. The attribute is comma-separated. */
	value?: ViewMultiValue;
	/** Form field name shared by the group and its checkboxes. */
	name?: string;
	/** Accessible name for the group when no visible legend is composed. */
	label?: string;
	/** Disable every checkbox in the group. Default: `false`. */
	disabled?: boolean;
	/** Layout axis for checkbox items. Default: `vertical`. */
	orientation?: RuiCheckboxGroupOrientation;
};

/**
 * `<rui-checkbox-group>` — checkbox group behavior host.
 *
 * The custom element is a behavior host: it does not render the composed tree.
 * Import the script and place light-DOM children that match the contract below,
 * or use the `RuiCheckboxGroup` view helpers which stamp the same targets.
 *
 * Group `value` is a `string[]` property; the attribute is comma-separated.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-checkbox-group-root]` — group container. Host sets `aria-label`, `aria-disabled`, `data-orientation`.
 * - `rui-checkbox` — one per option (nested host). Host sets `name`, `checked` and `disabled`.
 *
 * Per checkbox (`rui-checkbox`):
 * - `value` — selection identity.
 * - `data-disabled` — per-item disabled flag preserved when the group is enabled.
 * - `[data-option-description]` — optional second line inside the checkbox's `<label>`, with `aria-hidden="true"` so it
 *   stays out of the name. Host sets its `id` (if missing) and lists it in the input's `aria-describedby`.
 *
 * The group owns `name`, `checked` and `disabled` on its `rui-checkbox` children.
 * In server markup and after connect, group `value` wins over per-item `checked`.
 * Group `value` follows user toggles only: a programmatic `checked` write on a child does not update it, and the next sync overwrites that write; set the group `value` instead.
 *
 * Nested hosts: `rui-checkbox`, which dispatches nothing itself.
 *
 * The group dispatches no event either. A toggle is the toggled input's own `input` and `change`, which bubble through
 * the group, so one toggle is one `change`. The group syncs `value` from the inputs in a capture listener on itself,
 * so a bubble listener reads the new value. Act on an event only when `event.target` is a member input.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/
 *
 * @element rui-checkbox-group
 *
 * @attr {string} value - Comma-separated selected values in markup; the property is `string[]`. Default: `[]`.
 * @attr {string} name - The shared name used for field registration and native submission. Default: `''`.
 * @attr {string} label - Accessible name when no visible legend is composed. Default: `''`.
 * @attr {boolean} disabled - Disables every checkbox in the group. Default: `false`.
 * @attr {('horizontal'|'vertical')} orientation - Layout axis for checkbox items. Default: `vertical`.
 *
 * @remarks
 * Minimum headless tree:
 *
 * ```html
 * <rui-checkbox-group value="news" name="topics" label="Topics">
 *   <div data-checkbox-group-root role="group">
 *     <rui-checkbox value="news">News</rui-checkbox>
 *     <rui-checkbox value="travel">Travel</rui-checkbox>
 *   </div>
 * </rui-checkbox-group>
 * ```
 *
 * BEM classes are presentation-only; see view `@cssclass`.
 */
@customElement('rui-checkbox-group')
export class RuiCheckboxGroup extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiCheckboxGroupProps;

	@prop({ ...multiValuePropOptions, defaultValue: [] })
	value: string[];
	@prop({ type: String, reflect: true, defaultValue: '' }) name: string;

	@prop({ type: String, defaultValue: '' })
	@bindTo({
		selector: '[data-checkbox-group-root]',
		attr: 'aria-label',
		map: nonEmpty,
	})
	label: string;

	@prop({ type: Boolean, reflect: true, defaultValue: false })
	@bindTo({
		selector: '[data-checkbox-group-root]',
		attr: 'aria-disabled',
		map: (disabled) => (disabled ? 'true' : undefined),
	})
	disabled: boolean;

	@prop({ type: String, reflect: true, defaultValue: 'vertical' })
	@bindTo({ selector: '[data-checkbox-group-root]', attr: 'data-orientation' })
	orientation: RuiCheckboxGroupOrientation;

	/**
	 * Hands the group's name, value and disabled state to its checkboxes, which serialize before the group can.
	 *
	 * @remarks Server rendering only: the browser group writes `name`, `checked` and `disabled` on its checkboxes itself, so the
	 * context keeps its initial value there and nothing consumes it.
	 */
	@provideContext({ context: checkboxGroupContext, initialValue: { name: '', selected: [], disabled: false } })
	private groupProvider: ContextProvider<typeof checkboxGroupContext>;

	constructor() {
		super();
		registerSsrPreparationCallback(
			this,
			() => this.groupProvider.setContext({ name: this.name, selected: this.value, disabled: this.disabled }),
			'beforeAuthoredChildren',
		);
		registerSsrPreparationCallback(this, () => this.linkDescriptions());
		createMutationController(this, {
			getTarget: () => this,
			options: { childList: true, subtree: true },
			onMutate: () => this.linkDescriptions(),
		});
		createEventListenerController(this, {
			getTarget: () => this,
			type: ['input', 'change'],
			options: { capture: true },
			listener: (event) => {
				if (event.target instanceof HTMLInputElement && this.contains(event.target)) {
					this.value = this.getCheckboxes()
						.filter((checkbox) => checkbox.querySelector('input')?.checked)
						.map((checkbox) => checkbox.value);
				}
			},
		});
	}

	protected override onConnected(): void {
		this.syncCheckboxes();
		this.linkDescriptions();
		announceControlConnect(this);
	}

	private linkDescriptions(): void {
		for (const input of this.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')) {
			linkOptionDescription(input, input.closest('label'));
		}
	}

	@onUpdated(['name', 'value', 'disabled'])
	syncCheckboxes(): void {
		this.adoptPickedBoxes();
		for (const checkbox of this.getCheckboxes()) {
			this.syncCheckbox(checkbox);
		}
	}

	private adoptedPicks = false;

	/**
	 * Folds the boxes the visitor changed before this host upgraded into `value`, once.
	 *
	 * @remarks Reads the native inputs, not the member hosts, which may not have upgraded yet, and runs before the
	 * first sync writes every box from `value`. A box whose `checked` differs from its `defaultChecked` was changed,
	 * which is also how a form finds a group the visitor changed.
	 */
	private adoptPickedBoxes(): void {
		const boxes = Array.from(this.querySelectorAll<HTMLElement>('rui-checkbox'));
		if (this.adoptedPicks || boxes.length === 0) {
			return;
		}
		this.adoptedPicks = true;
		for (const box of boxes) {
			this.adoptBox(box);
		}
	}

	/**
	 * Takes what the visitor did to one box, ticking or clearing it, into `value`.
	 *
	 * @remarks The box's value comes from its host, as its input holds the browser default until the host binds it.
	 */
	private adoptBox(box: HTMLElement): void {
		const input = box.querySelector<HTMLInputElement>('input[type="checkbox"]');
		const boxValue = Reflect.get(box, 'value') ?? box.getAttribute('value') ?? input?.value;
		if (!input || typeof boxValue !== 'string' || input.checked === input.defaultChecked) {
			return;
		}
		if (this.value.includes(boxValue) === input.checked) {
			return;
		}
		this.value = input.checked ? [...this.value, boxValue] : this.value.filter((value) => value !== boxValue);
	}

	/** A checkbox inserted after the group connected takes the group's name and selection when it connects. */
	@onEvent({ selector: '*', type: RUI_CONTROL_CONNECT_EVENT })
	onCheckboxConnect(event: Event): void {
		if (event.target instanceof RuiCheckbox && event.target.closest('rui-checkbox-group') === this) {
			this.adoptBox(event.target);
			this.syncCheckbox(event.target);
		}
	}

	private syncCheckbox(checkbox: RuiCheckbox): void {
		const state = groupCheckboxState(
			{ name: this.name, selected: this.value, disabled: this.disabled },
			checkbox.value,
			checkbox.hasAttribute('data-disabled'),
		);
		checkbox.name = state.name;
		checkbox.checked = state.checked;
		checkbox.disabled = state.disabled;
	}

	private getCheckboxes(): RuiCheckbox[] {
		return Array.from(this.querySelectorAll('rui-checkbox')).filter(
			(node): node is RuiCheckbox => node instanceof RuiCheckbox,
		);
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-checkbox-group': RuiCheckboxGroup;
	}
}
