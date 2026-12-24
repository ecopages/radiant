import type { JsxCustomElementAttributes } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import { RuiRadioGroupControl } from '../radio-group/radio-group';
import { RuiRadioGroup as RuiRadioGroupElement, type RuiRadioGroupProps } from '../radio-group/radio-group.script';

export type RuiRatingInputSize = 'sm' | 'md' | 'lg';

export type RuiRatingInputProps = Omit<RuiRadioGroupProps, 'value'> & {
	/** The chosen rating, from `1` to `max`. Omit it while there is none. */
	value?: number;
	/** Number of stars. Default: `5`. */
	max?: number;
	/** The name of each star. Default: `1 star`, `2 stars`, and so on. */
	optionLabel?: (rating: number) => string;
	size?: RuiRatingInputSize;
};

/**
 * Asks for a rating with a row of stars. It is a radio group, so one star is one native radio.
 *
 * @remarks
 * It renders `<rui-radio-group>`, which brings the arrow keys, native submission, `RuiField` and events. The form value
 * is the number as a string, as for any radio group. Stars up to the chosen one, or the one under the pointer, are
 * filled in CSS. Use `RuiRating` to show a rating: it needs no script.
 *
 * @cssclass rui-rating-input - Row of stars (`role="radiogroup"`).
 * @cssclass rui-rating-input--sm - Small.
 * @cssclass rui-rating-input--md - Default size.
 * @cssclass rui-rating-input--lg - Large.
 * @cssclass rui-rating-input__option - One star, the label of its radio.
 * @cssclass rui-rating-input__radio - The native radio, hidden but focusable.
 * @cssclass rui-rating-input__label - Hidden name of the star.
 *
 * @cssprop --rui-rating-size - Side of one star. Default: `2rem`.
 * @cssprop --rui-rating-color - Filled stars. Default: `--primary`.
 * @cssprop --rui-rating-empty-color - The rest. Default: a 20% tint of `--on-background`.
 */
export function RuiRatingInput({
	value,
	max = 5,
	optionLabel = (rating) => (rating === 1 ? '1 star' : `${rating} stars`),
	size = 'md',
	class: className,
	...props
}: Omit<JsxCustomElementAttributes<RuiRadioGroupElement, RuiRatingInputProps>, 'children'>) {
	return (
		<RuiRadioGroupElement {...props} value={value === undefined ? '' : String(value)}>
			<RuiRadioGroupControl class={cx('rui-rating-input', `rui-rating-input--${size}`, className)}>
				{Array.from({ length: max }, (_, index) => (
					<label class="rui-rating-input__option">
						<input type="radio" class="rui-rating-input__radio" value={String(index + 1)} />
						<span class="rui-rating-input__label">{optionLabel(index + 1)}</span>
					</label>
				))}
			</RuiRadioGroupControl>
		</RuiRadioGroupElement>
	);
}
