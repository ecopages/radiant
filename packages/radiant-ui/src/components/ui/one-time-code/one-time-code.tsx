import { RuiOneTimeCodeInput, type RuiOneTimeCodeProps } from './one-time-code-input';
import { RuiOneTimeCode as RuiOneTimeCodeElement } from './one-time-code.script';

export type { RuiOneTimeCodeProps };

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
export function RuiOneTimeCode(props: RuiOneTimeCodeProps) {
	return (
		<RuiOneTimeCodeElement characters={props.characters ?? 'digits'}>
			<RuiOneTimeCodeInput {...props} />
		</RuiOneTimeCodeElement>
	);
}
