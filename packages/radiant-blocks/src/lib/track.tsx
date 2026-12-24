import type { JsxRenderable } from '@ecopages/jsx';
import { RuiButton } from '@ecopages/radiant-ui/button';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiIconChevronLeft, RuiIconChevronRight } from '@ecopages/radiant-ui/icons';
import { RuiScrollArea } from '@ecopages/radiant-ui/scroll-area';
import type { RbPartProps } from './block-props';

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

/** Native props of a slider's track part, which go to the element around the region and its buttons. */
export type RbTrackPartProps = RbTrackProps & RbPartProps<HTMLDivElement> & { children: JsxRenderable };

type TrackProps = RbTrackPartProps & { block: string };

/** A list in a region that scrolls sideways, which takes focus so the arrow keys scroll it. */
export function Track({ block, children, label, previousLabel, nextLabel, class: className, ...props }: TrackProps) {
	return (
		<div {...props} class={cx(`rb-${block}__viewport`, className)}>
			{previousLabel && nextLabel ? (
				<div class={`rb-${block}__buttons`} data-rb-arrows hidden>
					<RuiButton
						variant="outline"
						size="lg"
						square
						class={`rb-${block}__button`}
						aria-label={previousLabel}
					>
						<RuiIconChevronLeft size="md" />
					</RuiButton>
					<RuiButton variant="outline" size="lg" square class={`rb-${block}__button`} aria-label={nextLabel}>
						<RuiIconChevronRight size="md" />
					</RuiButton>
				</div>
			) : null}
			<RuiScrollArea label={label} orientation="horizontal" class={`rb-${block}__track`}>
				<ul class={`rb-${block}__items`} role="list">
					{children}
				</ul>
			</RuiScrollArea>
		</div>
	);
}
