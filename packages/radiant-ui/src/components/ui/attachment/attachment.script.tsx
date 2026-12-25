import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, customElement, onUpdated, prop } from '@ecopages/radiant';
import { pageAnnouncer } from '../../../controllers/page-announcer';

export type RuiAttachmentOutcomeProps = {
	/** What to say: the file name and how its upload ended. Empty while there is no outcome. */
	text?: string;
};

/**
 * `<rui-attachment-outcome>` — says how the upload of a `RuiAttachment` ended. It shows nothing.
 *
 * @remarks
 * It says an outcome that comes with a new attachment, and each later change, once. It says nothing for one that the
 * server rendered, marked `data-server`, or that is moved in the page. A new one inside `rui-conversation` is silent too,
 * since the conversation reads its new messages out, and of the reader's own the outcomes, also one that comes
 * to a file that had no state.
 *
 * @element rui-attachment-outcome
 * @attr {string} text - The file name and how its upload ended. Default: `''`.
 */
@customElement('rui-attachment-outcome')
export class RuiAttachmentOutcome extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiAttachmentOutcomeProps;

	@prop({ type: String, defaultValue: '' }) text: string;

	/** Unset until the first connect. */
	private isNews: boolean | undefined;
	private isSettled = false;

	/** @remarks `data-server` is read as the element connects, because hydration then removes it. */
	constructor() {
		super();
		this.registerConnectedCallback(() => {
			this.isNews ??= !this.hasAttribute('data-server') && !this.closest('rui-conversation');
		});
	}

	protected override onConnected(): void {
		pageAnnouncer.prepare();
		if (this.isSettled) return;
		this.isSettled = true;
		if (this.isNews) pageAnnouncer.announce(this.text);
	}

	@onUpdated('text')
	onTextUpdated(): void {
		if (this.isSettled) pageAnnouncer.announce(this.text);
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-attachment-outcome': RuiAttachmentOutcome;
	}
}
