import type { JsxRenderable } from '@ecopages/jsx';
import { RuiScrollArea } from '@ecopages/radiant-ui/scroll-area';

export type RbTrackProps = {
	/** What is in the track; its accessible name, read when focus reaches it. */
	label: string;
	/**
	 * Name of the button that scrolls back, such as "Previous". The buttons are there when both names are given, and
	 * show once `@ecopages/radiant-blocks/arrows` is imported.
	 */
	previousLabel?: string;
	/** Name of the button that scrolls on, such as "Next". */
	nextLabel?: string;
};

type TrackProps = RbTrackProps & { block: string; items: JsxRenderable[] };

/** A list in a region that scrolls sideways, which takes focus so the arrow keys scroll it. */
export function Track({ block, items, label, previousLabel, nextLabel }: TrackProps) {
	return (
		<div class={`rb-${block}__viewport`}>
			{previousLabel && nextLabel ? (
				<div class={`rb-${block}__buttons`} data-rb-arrows hidden>
					<button type="button" class={`rb-${block}__button`} aria-label={previousLabel}>
						&#8249;
					</button>
					<button type="button" class={`rb-${block}__button`} aria-label={nextLabel}>
						&#8250;
					</button>
				</div>
			) : null}
			<RuiScrollArea label={label} orientation="horizontal" class={`rb-${block}__track`}>
				<ul class={`rb-${block}__items`} role="list">
					{items.map((item) => (
						<li class={`rb-${block}__item`}>{item}</li>
					))}
				</ul>
			</RuiScrollArea>
		</div>
	);
}
