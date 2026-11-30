import { RadiantElement, customElement, onEvent, query } from '@ecopages/radiant';
import { createVirtualizerController, type VirtualRange } from '@ecopages/radiant-ui/controllers';
import { LINE_COUNT, LINE_ESTIMATE, lineText } from './virtual-list.data';

@customElement('virtual-list-element')
export class VirtualListElement extends RadiantElement {
	@query('[data-scroller]') private scroller!: HTMLElement;
	@query('[data-spacer]') private spacer!: HTMLElement;
	@query('[data-spacer] ul') private list!: HTMLUListElement;
	@query('[data-findable]') private findableLayer!: HTMLElement;
	@query('input') private input!: HTMLInputElement;
	@query('[data-status]') private status!: HTMLElement;

	private readonly virtualizer = createVirtualizerController(this, {
		getScroller: () => this.scroller,
		getCount: () => LINE_COUNT,
		estimate: () => LINE_ESTIMATE,
		onRange: (range) => this.showRange(range),
		findable: { text: lineText, getLayer: () => this.findableLayer },
	});

	@onEvent({ selector: 'form', type: 'submit' })
	goToLine(event: SubmitEvent): void {
		event.preventDefault();
		this.virtualizer.scrollToIndex(this.input.valueAsNumber - 1, { align: 'start' });
	}

	private showRange({ items, total }: VirtualRange): void {
		this.spacer.style.height = `${total}px`;
		const rows = items.map(({ index, start }) => {
			const row = document.createElement('li');
			row.textContent = lineText(index);
			row.setAttribute('aria-setsize', String(LINE_COUNT));
			row.setAttribute('aria-posinset', String(index + 1));
			row.style.transform = `translateY(${start}px)`;
			return row;
		});
		this.list.replaceChildren(...rows);
		rows.forEach((row, position) => this.virtualizer.measure(items[position]!.index, row));
		this.status.textContent = `${rows.length} of ${LINE_COUNT.toLocaleString('en')} lines in the page`;
	}
}
