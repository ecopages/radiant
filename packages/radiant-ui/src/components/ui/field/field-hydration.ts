import type { FieldRules } from '@/lib/form/types';

/** A `pattern` as the hydration script carries it: JSON turns a `RegExp` into `{}`. */
type PatternData = Pick<RegExp, 'source' | 'flags'>;

/**
 * The JSON-safe form of `FieldRules` in the hydration script, with the `pattern` beside the rules: the provider merges
 * the script into {@link fieldContext} as it is, so no read of `rules` finds a pattern as data.
 */
type HydrationRules = {
	rules?: Omit<FieldRules, 'validate' | 'pattern'>;
	hydrationPattern?: PatternData | { value: PatternData; message: string };
};

/** The hydration script of this field's own {@link fieldContext}. */
const HYDRATION_SCRIPT = ':scope > script[data-hydration-key="fieldProvider"]';

/**
 * Swaps the `RegExp` of a `pattern` rule, bare or with a message, or swaps it back.
 *
 * @remarks The message of `{ value, message }` is kept, and a bare pattern stays bare.
 */
function mapPattern<From extends object, To>(
	pattern: From | { value: From; message: string },
	convert: (from: From) => To,
): To | { value: To; message: string } {
	return 'value' in pattern ? { value: convert(pattern.value), message: pattern.message } : convert(pattern);
}

/** A `validate` function can't survive serialization and is dropped, same as any function crossing that boundary. */
export function toHydrationRules(rules: FieldRules | undefined): HydrationRules {
	if (!rules) {
		return {};
	}
	const { validate: _validate, pattern, ...serializable } = rules;
	return {
		rules: serializable,
		hydrationPattern: pattern && mapPattern(pattern, ({ source, flags }: RegExp) => ({ source, flags })),
	};
}

function fromHydrationRules({ rules, hydrationPattern }: HydrationRules): FieldRules | undefined {
	return (
		rules && {
			...rules,
			pattern:
				hydrationPattern &&
				mapPattern(hydrationPattern, ({ source, flags }: PatternData) => new RegExp(source, flags)),
		}
	);
}

/** The value `raw` holds, or `undefined` when there is none or it is not JSON. */
export function parseJson(raw: string | null | undefined): unknown {
	if (!raw) {
		return undefined;
	}
	try {
		return JSON.parse(raw);
	} catch {
		return undefined;
	}
}

/** The rules in the hydration script of `field`, or `undefined` while the script is not there. */
export function readServerRules(field: HTMLElement): { rules: FieldRules | undefined } | undefined {
	const payload = parseJson(field.querySelector(HYDRATION_SCRIPT)?.textContent) as HydrationRules | undefined;
	return payload ? { rules: fromHydrationRules(payload) } : undefined;
}
