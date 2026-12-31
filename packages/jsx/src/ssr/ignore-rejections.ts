import { materializeIterableChildren } from '../hydration/iterable-snapshot.ts';
import { getLoadingProps, isPromiseObject } from '../loading.ts';
import {
	isIterableRenderable,
	isKeyedJsxValue,
	isTemplateResultLike,
	resolveReactiveSnapshot,
} from '../types/renderable-guards.ts';

/**
 * Gives the promises in `value`, and those in what they resolve to, a rejection handler, for content that may never
 * be rendered.
 *
 * @remarks A render that throws stops at the first error, so it never reaches the promises after it. One of them
 * failing later would end a server process with an unhandled rejection, although the caller handled the render's error.
 * Other thenables are left alone: they raise no such rejection, and calling one may start its work.
 *
 * @param readsLazyValues Also reads signals and iterables. Leave it off for content that may still render: reading a
 * generator early would fix its output, and a computed would run for nothing.
 */
export function ignoreRejections(value: unknown, readsLazyValues: boolean): void {
	const ignore = (child: unknown): void => ignoreRejections(child, readsLazyValues);

	if (isKeyedJsxValue(value)) {
		ignore(value.value);
		return;
	}

	const content = readsLazyValues ? readLazyValue(value) : value;

	if (isPromiseObject(content)) {
		content.then(ignore, () => undefined);
		return;
	}

	const loading = getLoadingProps(content);

	if (loading) {
		ignore(loading.children);
		ignore(loading.fallback);
		ignore(loading.error);
	} else if (isTemplateResultLike(content)) {
		content.values.forEach((part, index) => {
			if (content.parts[index]?.type === 'child' || !isIterableRenderable(part)) ignore(part);
		});
	} else if (Array.isArray(content)) {
		content.forEach(ignore);
	}
}

/** @remarks A computed or a generator that throws is a reason for the render to fail, so it has no content to read. */
function readLazyValue(value: unknown): unknown {
	try {
		const content = resolveReactiveSnapshot(value);
		return isIterableRenderable(content) && !isTemplateResultLike(content)
			? materializeIterableChildren(content)
			: content;
	} catch {
		return undefined;
	}
}
