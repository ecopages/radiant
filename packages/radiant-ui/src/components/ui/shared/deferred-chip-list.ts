import type { Controller } from '../../../controllers/controller';
import type { ChipItem, ChipList, ChipListConfig } from './chip-list';

export type DeferredChipListConfig = ChipListConfig & {
	/** The select or combobox that owns the chips. */
	host: Node;
	/** Paints the current selection, once the module has arrived and the host is in the document. */
	onLoad: () => void;
};

/**
 * A `ChipList` whose module loads the first time there is a chip group, so a single select or combobox, which has
 * no `[data-tag-group]`, neither loads nor runs it.
 *
 * @remarks Until the module arrives the authored chips stay as they are. A host removed while it loads is painted
 * by its own sync when it connects again.
 */
export class DeferredChipList implements Controller {
	private chips: ChipList | null = null;
	private loading: Promise<void> | null = null;

	constructor(private readonly config: DeferredChipListConfig) {}

	attach(): void {
		this.chips?.attach();
	}

	destroy(): void {
		this.chips?.destroy();
	}

	getContainer(): HTMLElement | null {
		return this.config.getContainer();
	}

	/** Paints `items` as chips, after loading the module when it is not there yet. */
	sync(items: ChipItem[]): void {
		if (this.chips) {
			this.chips.sync(items);
		} else if (this.getContainer()) {
			this.loading ??= this.load();
		}
	}

	private async load(): Promise<void> {
		const { ChipList } = await import('./chip-list');
		this.chips = new ChipList(this.config);
		if (this.config.host.isConnected) {
			this.config.onLoad();
		}
	}
}
