import { cx } from '@/lib/cx';
import { RUI_CONTROL_ATTR } from '@/lib/form/control-protocol';
import type { NativeInputProps } from '@/lib/native-element-props';
import { RuiOneTimeCode as RuiOneTimeCodeElement, type RuiOneTimeCodeCharacters } from './one-time-code.script';

export type RuiOneTimeCodeProps = NativeInputProps & {
	name?: string;
	value?: string;
	disabled?: boolean;
	/** Number of characters in the code. Default: `6`. */
	length?: number;
	/** Which characters the code can have. Default: `digits`. */
	characters?: RuiOneTimeCodeCharacters;
};

/**
 * Asks for the code from a message or an authenticator app.
 *
 * @remarks
 * It is one native `<input autocomplete="one-time-code">` drawn as cells, so the browser offers the code from a message,
 * a whole code can be pasted, and a screen reader meets one field. Attributes go to the input, and `class` to the root.
 * An incomplete code fails native validation.
 *
 * @cssclass rui-one-time-code - Root.
 * @cssclass rui-one-time-code__cells - Row of cells behind the text.
 * @cssclass rui-one-time-code__cell - One cell; `data-active` marks the current one.
 * @cssclass rui-one-time-code__input - The native input.
 *
 * @cssprop --rui-one-time-code-size - Side of one cell. Default: `2.75rem`.
 * @cssprop --rui-one-time-code-gap - Space between cells. Default: `--space-2`.
 * @cssprop --rui-one-time-code-border - Border color of a cell. Default: `--border`.
 */
export function RuiOneTimeCode({ length = 6, characters = 'digits', class: className, ...props }: RuiOneTimeCodeProps) {
	const digits = characters === 'digits';

	return (
		<RuiOneTimeCodeElement characters={characters}>
			<span class={cx('rui-one-time-code', className)} style={{ '--rui-one-time-code-length': `${length}` }}>
				<span class="rui-one-time-code__cells" aria-hidden="true">
					{Array.from({ length }, () => (
						<span class="rui-one-time-code__cell" data-code-cell />
					))}
				</span>
				<input
					autocomplete="one-time-code"
					autocapitalize="off"
					spellcheck={false}
					{...{ [RUI_CONTROL_ATTR]: '' }}
					{...props}
					data-ref="input"
					class="rui-one-time-code__input"
					type="text"
					dir="ltr"
					inputmode={digits ? 'numeric' : 'text'}
					maxlength={length}
					minlength={length}
					pattern={`${digits ? '[0-9]' : '[A-Za-z0-9]'}{${length}}`}
				/>
			</span>
		</RuiOneTimeCodeElement>
	);
}
