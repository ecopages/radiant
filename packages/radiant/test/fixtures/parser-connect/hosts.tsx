import { installRadiantHydrator } from '../../../src/client/hydrator';
import { RadiantElement } from '../../../src/core/radiant-element';
import { customElement } from '../../../src/decorators/custom-element';
import { prop } from '../../../src/decorators/prop';

installRadiantHydrator();

/** Defined while the page is still parsed, as an `async` module or a classic script in the head does. */
@customElement('parsed-frame-e2e')
export class ParsedFrame extends RadiantElement {
	@prop({ type: Number, defaultValue: 0 }) count!: number;
	connectedText: string | null = null;

	override render() {
		return <section title={String(this.count)}>{this.slotted}</section>;
	}

	protected override onConnected(): void {
		this.connectedText = this.textContent;
	}
}
