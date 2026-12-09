import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, customElement, onEvent } from '@ecopages/radiant';
import { createCopyController } from '@ecopages/radiant-ui/controllers';
import '@ecopages/radiant-ui/button';
import '@ecopages/radiant-ui/field';
import '@ecopages/radiant-ui/form';
import type { RuiFormSubmitDetail } from '@ecopages/radiant-ui/form';
import '@ecopages/radiant-ui/input';
import { RuiSelectElement } from '@ecopages/radiant-ui/select';
import '@ecopages/radiant-ui/switch';
import '@ecopages/radiant-ui/tabs';
import { DOCS_DEFAULT_THEME_TUNING } from '@/lib/docs-default-theme-tuning';
import { applySavedTheme, readCurrentAppearance } from '@/lib/docs-saved-themes';
import { isDocsThemeColor } from '@/lib/docs-theme-preview';

const STATUS_TIMEOUT_MS = 4000;
const THEME_SELECT = '.settings-card rui-select[name="theme"]';

/**
 * Wires the homepage demo: the card's theme field applies a built-in docs theme and follows a theme chosen elsewhere
 * when the card lists it, a valid save lists the submitted values, and the source tab copies the card's file.
 */
@customElement('radiant-hero-demo')
export class HeroDemoElement extends RadiantElement {
	declare readonly [JSX_PROPS]?: Record<never, never>;
	private rootObserver: MutationObserver | null = null;
	private statusTimer: ReturnType<typeof setTimeout> | undefined;

	private readonly copy = createCopyController(this, {
		getRoot: () => this,
		selector: '[data-copy-button]',
		resetDelay: STATUS_TIMEOUT_MS,
		getText: () => this.querySelector('.hero-demo__code pre')!.textContent ?? '',
		announce: (message) =>
			this.setStatus(
				'[data-copy-status]',
				message === 'Copied' ? 'settings-card.tsx copied to clipboard' : 'Failed to copy settings-card.tsx',
			),
	});

	private readonly syncTheme = (): void => {
		const select = this.querySelector<RuiSelectElement>(THEME_SELECT);
		const { colors } = readCurrentAppearance();
		if (!select || select.value[0] === colors) return;
		if (select.querySelector(`[role="option"][data-value="${colors}"]`)) select.value = [colors];
	};

	override connectedCallback(): void {
		super.connectedCallback();
		this.rootObserver = new MutationObserver(this.syncTheme);
		this.rootObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-rui-theme'] });
		this.syncTheme();
	}

	override disconnectedCallback(): void {
		this.rootObserver?.disconnect();
		this.rootObserver = null;
		clearTimeout(this.statusTimer);
		super.disconnectedCallback();
	}

	@onEvent({ selector: THEME_SELECT, type: 'change' })
	onChooseTheme(event: Event): void {
		const select = event.target;
		if (!(select instanceof RuiSelectElement)) return;
		const [value] = select.value;
		if (!isDocsThemeColor(value) || value === readCurrentAppearance().colors) return;
		applySavedTheme({ colors: value, tuning: DOCS_DEFAULT_THEME_TUNING, fonts: {} });
	}

	/** Lists the values the form collected from its controls, which shows they take part in the form. */
	@onEvent({ selector: '.settings-card', type: 'rui-submit' })
	onSave(event: Event): void {
		const { values } = (event as CustomEvent<RuiFormSubmitDetail>).detail;
		const summary = Object.entries(values)
			.map(([name, value]) => `${name}: ${String(value)}`)
			.join(', ');
		this.setStatus('[data-hero-status]', `Saved ${summary}`);
	}

	private setStatus(selector: string, text: string): void {
		const status = this.querySelector<HTMLElement>(selector);
		if (!status) return;
		status.textContent = text;
		clearTimeout(this.statusTimer);
		if (text) this.statusTimer = setTimeout(() => (status.textContent = ''), STATUS_TIMEOUT_MS);
	}
}
