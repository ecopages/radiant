import type { JSX_PROPS } from '@ecopages/jsx';
import { customElement, onEvent, onUpdated, prop, ref, registerSsrPreparationCallback } from '@ecopages/radiant';
import { announceControlConnect, registerCatalogControl } from '@/lib/form/control-protocol';
import { stringArrayValueAdapter } from '@/lib/form/value-adapters';
import { multiValuePropOptions, type ViewMultiValue } from '@/lib/multi-value';
import { needsUniqueId, uniqueId } from '@/lib/unique-id';
import { createMutationController } from '../../../controllers/mutation-controller';
import { createRovingController } from '../../../controllers/roving-controller';
import { createSelectionController } from '../../../controllers/selection-controller';
import { syncFieldLabel } from '../shared/field-label';
import { MultiValueFormControl } from '../shared/multi-value-form-control';
import { syncRequiredDescription } from '../shared/required-description';

export type RuiToggleGroupSelectionMode = 'single' | 'multiple';

export type RuiToggleGroupProps = {
	/** Values of the pressed buttons. */
	value?: ViewMultiValue;
	/** Name used for native submission and field registration. */
	name?: string;
	/** Accessible name when there is no visible label. */
	label?: string;
	/** Whether one button or several can be pressed. Default: `single`. */
	selectionMode?: RuiToggleGroupSelectionMode;
	/** Keeps the last pressed button pressed, and requires one for form validation. Default: `false`. */
	required?: boolean;
	/** Message of the validation error while nothing is pressed. Default: `Select at least one option.` */
	requiredMessage?: string;
	disabled?: boolean;
};

registerCatalogControl('rui-toggle-group', stringArrayValueAdapter);

/**
 * `<rui-toggle-group>` — a row of buttons that stay pressed, one or several at a time.
 *
 * The custom element is a behavior host: it does not render the buttons. Place light-DOM children that match the
 * contract below, or use the `RuiToggleGroup` view, which stamps the same targets.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-ref="root"]` — `role="group"`. Host names it.
 * - `button[data-value]` — one per choice. Host sets `aria-pressed`, `tabIndex` and `disabled`.
 *
 * Per button:
 * - `data-disabled` — keeps this button disabled while the group is enabled.
 *
 * @element rui-toggle-group
 *
 * @attr {string} value - Comma-separated values of the pressed buttons in markup; the property is `string[]`. Default: `[]`.
 * @attr {string} name - Name used for native submission and field registration. Default: `''`.
 * @attr {string} label - Accessible name when there is no visible label. Default: `''`.
 * @attr {('single'|'multiple')} selection-mode - Whether one button or several can be pressed. Default: `single`.
 * @attr {boolean} required - Keeps the last pressed button pressed, and requires one. Default: `false`.
 * @attr {string} required-message - Validation message while nothing is pressed. Default: `Select at least one option.`
 * @attr {boolean} disabled - Disables every button. Default: `false`.
 *
 * @remarks
 * The group is one tab stop: the arrow keys, Home and End move focus and press nothing. Enter, Space or a click presses
 * the button, or releases it. The host dispatches `input` and `change` on itself after each.
 *
 * Use a radio group for a choice in a form where one answer is expected, and `RuiTabs` to switch between panels.
 */
@customElement('rui-toggle-group')
export class RuiToggleGroup extends MultiValueFormControl {
	declare readonly [JSX_PROPS]?: RuiToggleGroupProps;

	@prop({ ...multiValuePropOptions, defaultValue: [] }) value: string[];
	@prop({ type: String, defaultValue: '' }) label: string;
	@prop({ type: String, attribute: 'selection-mode', defaultValue: 'single' })
	selectionMode: RuiToggleGroupSelectionMode;

	@ref('root') rootTarget: HTMLElement | null;

	private readonly uid = uniqueId('rui-toggle-group');
	private readonly roving = createRovingController(this, {
		getItems: () => this.getButtons().filter((button) => !button.disabled),
		getTarget: (): HTMLElement => this,
	});
	private readonly selection = createSelectionController(this, {
		getItems: () => this.getButtons(),
		getValue: () => this.value,
		getMode: () => this.selectionMode,
		getValueOf: buttonValue,
		onChange: (values) => {
			this.value = values;
			this.sync();
			this.commitSelection();
		},
	});

	constructor() {
		super();
		registerSsrPreparationCallback(this, () => this.sync());
		createMutationController(this, {
			getTarget: () => this,
			options: { childList: true, subtree: true, attributeFilter: ['data-disabled', 'data-value'] },
			onMutate: () => this.sync(),
		});
	}

	protected override validationAnchor(): HTMLElement {
		return this.roving.getActive() ?? super.validationAnchor();
	}

	protected override onConnected(): void {
		this.sync();
		announceControlConnect(this);
	}

	private getButtons(): HTMLButtonElement[] {
		return Array.from(this.querySelectorAll<HTMLButtonElement>('button[data-value]'));
	}

	@onUpdated(['value', 'label', 'required', 'effectiveDisabled', 'selectionMode'])
	sync(): void {
		if (this.rootTarget && needsUniqueId(this.rootTarget)) {
			this.rootTarget.id = `${this.uid}-root`;
		}
		syncFieldLabel(this, this.rootTarget, {
			label: this.label,
			labelId: `${this.uid}-label`,
		});
		if (this.rootTarget) {
			syncRequiredDescription(this, this.rootTarget);
		}
		const pressed = new Set(this.value);
		const buttons = this.getButtons();
		for (const button of buttons) {
			button.setAttribute('aria-pressed', String(pressed.has(buttonValue(button))));
			button.toggleAttribute('disabled', this.effectiveDisabled || button.hasAttribute('data-disabled'));
		}
		const focused = buttons.find((button) => button === button.ownerDocument.activeElement);
		this.roving.sync(focused ?? buttons.find((button) => pressed.has(buttonValue(button))));
	}

	@onEvent({ selector: 'button[data-value]', type: 'click' })
	onButtonClick(event: Event): void {
		const button = event.target instanceof Element && event.target.closest<HTMLElement>('button[data-value]');
		if (!button || (this.required && this.value.length === 1 && this.value[0] === buttonValue(button))) {
			return;
		}
		this.selection.toggle(button);
	}
}

function buttonValue(button: HTMLElement): string {
	return button.getAttribute('data-value') ?? '';
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-toggle-group': RuiToggleGroup;
	}
}
