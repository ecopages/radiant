import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, customElement, onEvent } from '@ecopages/radiant';
import { createCopyController } from '@ecopages/radiant-ui/controllers';
import '@ecopages/radiant-ui/button';
import '@ecopages/radiant-ui/field';
import '@ecopages/radiant-ui/input';
import { RuiSelectElement } from '@ecopages/radiant-ui/select';
import '@ecopages/radiant-ui/switch';
import '@ecopages/radiant-ui/tabs';
import { DOCS_DEFAULT_THEME_TUNING } from '@/lib/docs-default-theme-tuning';
import { applySavedTheme, readCurrentAppearance } from '@/lib/docs-saved-themes';
import { isDocsThemeColor } from '@/lib/docs-theme-preview';

const STATUS_TIMEOUT_MS = 2000;
const THEME_SELECT = '.settings-card rui-select[name="theme"]';

/**
 * Wires the homepage demo: the card's theme field applies a built-in docs theme and follows a theme chosen elsewhere
 * when the card lists it, the card confirms a save instead of submitting, and the source tab copies the card's file.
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

	@onEvent({ selector: '.settings-card', type: 'submit' })
	onSave(event: Event): void {
		event.preventDefault();
		this.setStatus('[data-hero-status]', 'Preferences saved');
	}

	@onEvent({ selector: '.settings-card', type: 'reset' })
	onCancel(): void {
		this.setStatus('[data-hero-status]', '');
	}

	/**
	 * @remarks The save status sits in the preview panel and the copy status outside the tabs, since a live region in a
	 * hidden panel is not announced.
	 */
	private setStatus(selector: string, text: string): void {
		const status = this.querySelector<HTMLElement>(selector);
		if (!status) return;
		status.textContent = text;
		clearTimeout(this.statusTimer);
		if (text) this.statusTimer = setTimeout(() => (status.textContent = ''), STATUS_TIMEOUT_MS);
	}
}
