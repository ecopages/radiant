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

/**
 * Wires the homepage demo: the theme select applies a built-in docs theme and follows theme changes made elsewhere,
 * the settings card confirms a save instead of submitting, and the source tab copies the card's file.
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
				message === 'Copied' ? 'settings-card.tsx copied to clipboard' : 'Failed to copy settings-card.tsx',
			),
	});

	private readonly syncTheme = (): void => {
		const select = this.querySelector<RuiSelectElement>('rui-select[data-hero-theme]');
		const { colors } = readCurrentAppearance();
		if (select && select.value[0] !== colors) select.value = [colors];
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

	@onEvent({ selector: 'rui-select[data-hero-theme]', type: 'change' })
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
		this.setStatus('Preferences saved');
	}

	@onEvent({ selector: '.settings-card', type: 'reset' })
	onCancel(): void {
		this.setStatus('');
	}

	private setStatus(text: string): void {
		const status = this.querySelector<HTMLElement>('[data-hero-status]');
		if (!status) return;
		status.textContent = text;
		clearTimeout(this.statusTimer);
		if (text) this.statusTimer = setTimeout(() => (status.textContent = ''), STATUS_TIMEOUT_MS);
	}
}
