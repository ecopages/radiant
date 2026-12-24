import { cx } from '@/lib/cx';
import { RUI_CONTROL_ATTR } from '@/lib/form/control-protocol';
import type { NativeInputProps } from '@/lib/native-element-props';
import type { RuiOneTimeCodeCharacters } from './one-time-code.script';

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
 * The one-time code field with no element around it: one native input drawn as cells, which needs no script.
 *
 * @remarks Without the element the cell being typed in is not marked; the focus ring is on all of them.
 */
export function RuiOneTimeCodeInput({
	length = 6,
	characters = 'digits',
	class: className,
	...props
}: RuiOneTimeCodeProps) {
	const digits = characters === 'digits';

	return (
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
	);
}
