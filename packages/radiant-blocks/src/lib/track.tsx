import type { JsxRenderable } from '@ecopages/jsx';
import { RuiScrollArea } from '@ecopages/radiant-ui/scroll-area';

export type RbTrackProps = {
	/** What is in the track; its accessible name, read when focus reaches it. */
	label: string;
	/**
	 * Name of the button that scrolls back, such as "Previous". The buttons show when both names are given, in a browser
	 * that draws them (`::scroll-button`).
	 */
	previousLabel?: string;
	/** Name of the button that scrolls on, such as "Next". */
	nextLabel?: string;
};

type TrackProps = RbTrackProps & { block: string; items: JsxRenderable[] };

/** A list in a region that scrolls sideways, which takes focus so the arrow keys scroll it. */
export function Track({ block, items, label, previousLabel, nextLabel }: TrackProps) {
	const buttons = previousLabel && nextLabel;
	return (
		<div class={`rb-${block}__viewport`}>
			<RuiScrollArea
				label={label}
				orientation="horizontal"
				class={`rb-${block}__track`}
				data-previous={buttons ? previousLabel : undefined}
				data-next={buttons ? nextLabel : undefined}
			>
				<ul class={`rb-${block}__items`} role="list">
					{items.map((item) => (
						<li class={`rb-${block}__item`}>{item}</li>
					))}
				</ul>
			</RuiScrollArea>
		</div>
	);
}
