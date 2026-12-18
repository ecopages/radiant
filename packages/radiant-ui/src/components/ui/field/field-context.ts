import { createContext } from '@ecopages/radiant/context';
import type { FieldRules } from '@/lib/form/types';

export type FieldContextValue = {
	controlId: string;
	descriptionId: string;
	errorId: string;
	/** Id of the visible label, or `''` when the field has none. */
	labelId: string;
	/** Space-separated ids for `aria-describedby`: the description, plus the error while there is a message. */
	describedBy: string;
	error?: string;
	invalid: boolean;
	required: boolean;
	/**
	 * The field's own rules, carried across a real SSR round-trip — `prop:rules` doesn't
	 * survive that boundary, so `RuiField` republishes them on its own context, hydrated
	 * client-side from the `<script>` this provider emits. Never carries `validate`, and a
	 * hydrated `pattern` is `{ source, flags }`, not a `RegExp`; see `fieldProvider`'s
	 * `serialize` option.
	 */
	rules?: FieldRules;
};

export const fieldContext = createContext<FieldContextValue>(Symbol.for('rui-field-context'));
