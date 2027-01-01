import { reuseMountedSource } from './reusable-source.ts';
import type { JsxKey, KeyedJsxValue, TemplateResultLike } from '../types/index.ts';
import { isEmptyChild } from '../warnings/dev-warnings.ts';
import { isKeyedJsxValue } from '../types/renderable-guards.ts';
import { clearRange, getRangeFirstNode, getRangeParent, insertIntoRange } from './child-range.ts';
import { moveRangeBefore } from './dom-operations.ts';
import { disposeMountedRangeContent, releaseMountedSubscription } from './mounted-disposal.ts';
import { bracketNodes, createRangeRecord } from './range-records.ts';
import { getCompiledTemplate } from './template-compiler.ts';
import { getTemplateTree, mountBracketedTemplateTree, mountPlainElementTree } from './template-tree.ts';
import { createTemplateInstance, retargetTemplateInstance, updateTemplateInstance } from './template-instance.ts';
import {
	canRenderAsTextNode,
	createNodesFromValue,
	getIterableChildren,
	getKeyedChildren,
	hasSameKeys,
	isIterableRenderable,
	isReactiveChildSource,
	isTemplateResultLike,
	readKeys,
	runPassOf,
	runRangePass,
	subscribeToReactiveChildSource,
	unwrapKeyedValue,
	unwrapListEntry,
	withKeys,
} from './runtime-helpers.ts';
import type {
	ChildRange,
	DeferredPropertyBinding,
	MountedRangeContent,
	MountedRangeRecord,
	MountedMixedList,
	MountedMixedListEntry,
	MountedSubscription,
	ReactiveChildSource,
	TemplateInstance,
} from './types.ts';

/**
 * Reconciles the content of a child range against the next child value.
 *
 * This is the main child-part update engine. It handles subscriptions, keyed
 * iterables, mixed iterables, nested template instances, primitive text, and
 * generic node content through a single structural state machine.
 *
 * @remarks A value whose keys differ from those of the current content, or that gained or lost a key, replaces it, as
 * a changed key does in a list.
 */
export function updateRangeContent(
	range: ChildRange,
	value: unknown,
	current: MountedRangeContent,
	rootTarget: HTMLElement,
	deferredProperties: DeferredPropertyBinding[],
): MountedRangeContent {
	if (
		current.kind === 'template' &&
		current.keys === undefined &&
		!isKeyedJsxValue(value) &&
		isTemplateResultLike(value) &&
		patchTemplate(current.instance, value, deferredProperties)
	) {
		return current;
	}

	const keys = readKeys(value);
	const content = hasSameKeys(current.keys, keys) ? current : resetRange(range, current);
	const nextContent = updateMatchedContent(range, unwrapKeyedValue(value), content, rootTarget, deferredProperties);
	return withKeys(nextContent, keys);
}

/**
 * Reconciles content whose keys are those of the next value.
 *
 * @remarks The content of a subscription has the keys of the value that its source emitted. They do not match those of
 * a value outside the source, so keyed content is replaced when the subscription ends.
 */
function updateMatchedContent(
	range: ChildRange,
	nextValue: unknown,
	current: MountedRangeContent,
	rootTarget: HTMLElement,
	deferredProperties: DeferredPropertyBinding[],
): MountedRangeContent {
	if (keepsSubscription(current, nextValue)) return current;
	const released = current.kind === 'subscription' ? releaseMountedSubscription(current) : undefined;
	if (isReactiveChildSource(nextValue)) {
		if (!released && current.keys) current.keys = undefined;
		return mountReactiveChildSource(range, nextValue, released ?? current, rootTarget);
	}
	const currentContent = released?.keys ? resetRange(range, released) : (released ?? current);
	const nextKind = classifyChildValue(nextValue);

	if (nextKind === 'iterable') {
		const iterableChildren = getIterableChildren(nextValue)!;
		const keyedChildren = getKeyedChildren(iterableChildren);
		if (keyedChildren) {
			const keyedCurrent =
				currentContent.kind === 'mixed-list' ? migrateMixedListToKeyed(currentContent) : currentContent;

			return updateKeyedChildren(range, keyedChildren, keyedCurrent, rootTarget, deferredProperties);
		}

		return updateMixedChildren(range, iterableChildren, currentContent, rootTarget, deferredProperties);
	}

	return updateSingleChildContent(range, nextValue, nextKind, currentContent, rootTarget, deferredProperties);
}

/** Whether `current` is a subscription that `nextValue`, a reactive child, can keep in place. */
function keepsSubscription(current: MountedRangeContent, nextValue: unknown): boolean {
	return (
		current.kind === 'subscription' &&
		isReactiveChildSource(nextValue) &&
		(current.source === nextValue || reuseMountedSource(current.source, nextValue))
	);
}

/** Keeps the keyed entries of a mixed list as a keyed list's records and removes the positional ones. */
function migrateMixedListToKeyed(current: MountedMixedList): MountedRangeContent {
	const keyedRecords = new Map<JsxKey, MountedRangeRecord>();

	for (const entry of current.entries) {
		if (entry.key === undefined) {
			removeRangeRecord(entry.record);
		} else {
			keyedRecords.set(entry.key, entry.record);
		}
	}

	return { kind: 'keyed-list', records: keyedRecords };
}

function updateSingleChildContent(
	range: ChildRange,
	nextValue: unknown,
	nextKind: 'empty' | 'nodes' | 'template' | 'text',
	currentContent: MountedRangeContent,
	rootTarget: HTMLElement,
	deferredProperties: DeferredPropertyBinding[],
): MountedRangeContent {
	if (nextKind === 'template' && isTemplateResultLike(nextValue)) {
		if (currentContent.kind === 'template') {
			if (patchTemplate(currentContent.instance, nextValue, deferredProperties)) return currentContent;
		}

		const instance = createTemplateInstance(nextValue, rootTarget, deferredProperties, getRangeParent(range));
		return replaceMountedRangeWithTemplate(range, currentContent, instance);
	}

	if (nextKind === 'empty') {
		return resetRange(range, currentContent);
	}

	if (nextKind === 'text' && currentContent.kind === 'text') {
		const nextText = String(nextValue);

		if ((currentContent.text ?? currentContent.node.data) !== nextText) {
			currentContent.node.data = nextText;
		}
		currentContent.text = nextText;

		return currentContent;
	}

	if (nextKind === 'text') {
		const textNode = document.createTextNode(String(nextValue));
		return replaceMountedRangeWithText(range, currentContent, textNode);
	}

	const nodes = createNodesFromValue(
		nextValue,
		rootTarget,
		deferredProperties,
		createTemplateInstance,
		getRangeParent(range),
	);
	return replaceMountedRangeWithNodes(range, currentContent, nodes);
}

/**
 * @remarks Uses {@link isIterableRenderable} rather than materializing the value.
 * {@link getIterableChildren} then snapshots one-shot iterators by identity.
 */
function classifyChildValue(value: unknown): 'empty' | 'iterable' | 'template' | 'text' | 'nodes' {
	if (isIterableRenderable(value)) return 'iterable';
	if (isTemplateResultLike(value)) return 'template';
	if (isEmptyChild(value)) return 'empty';
	return canRenderAsTextNode(value) ? 'text' : 'nodes';
}

/**
 * Disposes and removes a range's content.
 *
 * @remarks An empty range is not cleared: whatever it holds by then was put there by other code, such as a custom
 * element painting into an element its view left empty.
 */
function resetRange(range: ChildRange, current: MountedRangeContent): MountedRangeContent {
	if (current.kind === 'empty') return current;
	disposeMountedRangeContent(current);
	clearRange(range);
	return { kind: 'empty' };
}

function replaceMountedRangeWithTemplate(
	range: ChildRange,
	current: MountedRangeContent,
	instance: TemplateInstance,
): MountedRangeContent {
	disposeMountedRangeContent(current);
	clearRange(range);
	insertIntoRange(range, instance.rootNodes);
	return { instance, kind: 'template' };
}

function replaceMountedRangeWithText(
	range: ChildRange,
	current: MountedRangeContent,
	textNode: Text,
): MountedRangeContent {
	disposeMountedRangeContent(current);
	clearRange(range);
	insertIntoRange(range, [textNode]);
	return { kind: 'text', node: textNode };
}

function replaceMountedRangeWithNodes(
	range: ChildRange,
	current: MountedRangeContent,
	nodes: readonly Node[],
): MountedRangeContent {
	disposeMountedRangeContent(current);
	clearRange(range);
	insertIntoRange(range, nodes);
	return { kind: 'nodes', nodes };
}

/**
 * @remarks Keeps the longest run of existing rows that are already in order and moves only the others, so swapping
 * two rows moves two ranges rather than every row between them. The previous order is read from the DOM between the
 * markers, so the state needs no extra field. Walks the children from last to first, placing each record before the
 * one that follows it; a new record is created at that insertion point, so creating or appending rows moves no nodes.
 * A key that appears twice is rendered once, at its first position.
 */
function updateKeyedChildren(
	range: ChildRange,
	children: readonly KeyedJsxValue[],
	current: MountedRangeContent,
	rootTarget: HTMLElement,
	deferredProperties: DeferredPropertyBinding[],
): MountedRangeContent {
	const keyedState =
		current.kind === 'keyed-list'
			? current
			: {
					kind: 'keyed-list' as const,
					records: new Map<JsxKey, MountedRangeRecord>(),
				};

	if (current.kind !== 'keyed-list') {
		disposeMountedRangeContent(current);
		clearRange(range);
	}

	const nextKeys = new Set<JsxKey>();
	const uniqueChildren: KeyedJsxValue[] = [];

	for (const child of children) {
		if (child && !nextKeys.has(child.key)) {
			nextKeys.add(child.key);
			uniqueChildren.push(child);
		}
	}

	if (keyedState.records.size > 0 && !keepsAnyRecord(keyedState.records, nextKeys)) {
		for (const record of keyedState.records.values()) disposeMountedRangeContent(record.mounted);
		keyedState.records.clear();
		clearRange(range);
	}

	const previousIndices = readKeyedOrder(range, keyedState.records);
	const keep = markLongestIncreasingRun(uniqueChildren.map((child) => previousIndices.get(child.key) ?? -1));
	const parent = getRangeParent(range);
	let insertionPoint: ChildNode | null = range.end;

	if (!parent) {
		return keyedState;
	}

	for (let index = uniqueChildren.length - 1; index >= 0; index -= 1) {
		const child = uniqueChildren[index]!;
		let record = keyedState.records.get(child.key);

		if (!record) {
			record = mountRangeRecord(child.value, parent, insertionPoint, rootTarget, deferredProperties, (mounted) =>
				keyedState.records.set(child.key, mounted),
			);
		} else {
			if (!keep[index]) placeRecordBefore(record, insertionPoint, parent);
			updateKeyedRecord(record, child.value, parent, insertionPoint, rootTarget, deferredProperties);
		}

		insertionPoint = nextInsertionPoint(record, insertionPoint, parent);
	}

	for (const [key, record] of [...keyedState.records]) {
		if (nextKeys.has(key)) {
			continue;
		}

		removeRangeRecord(record);
		keyedState.records.delete(key);
	}

	return keyedState;
}

/**
 * Creates a list record that holds `value` before `referenceNode`, or at the end of `parent` when it is `null`.
 *
 * @param register Adds the record to its list. Called before the record's content enters the page, because a custom
 * element in it can render the same list again from its `connectedCallback`, which must find the record.
 *
 * @remarks A template is cloned and inserted once, together with the record's markers when it needs them.
 */
function mountRangeRecord(
	value: unknown,
	parent: ParentNode,
	referenceNode: ChildNode | null,
	rootTarget: HTMLElement,
	deferredProperties: DeferredPropertyBinding[],
	register: (record: MountedRangeRecord) => void,
): MountedRangeRecord {
	const template = unwrapKeyedValue(value);

	if (isTemplateResultLike(template)) {
		const tree = getTemplateTree(template, parent);

		if (tree.plainElement) {
			const { element, instance } = mountPlainElementTree(
				tree,
				tree.plainElement,
				template,
				rootTarget,
				deferredProperties,
			);
			const record: MountedRangeRecord = {
				end: element,
				mounted: withKeys({ instance, kind: 'template' }, readKeys(value)),
				start: element,
				value,
			};
			register(record);
			parent.insertBefore(element, referenceNode);
			return record;
		}

		const { end, fragment, instance, start } = mountBracketedTemplateTree(
			tree,
			template,
			rootTarget,
			deferredProperties,
		);
		const mounted = withKeys<MountedRangeContent>({ instance, kind: 'template' }, readKeys(value));
		const record: MountedRangeRecord = { end, mounted, start, value };
		register(record);
		parent.insertBefore(fragment, referenceNode);
		return record;
	}

	const record = createRangeRecord(parent, referenceNode);
	register(record);
	record.mounted = updateRangeContent(record, value, record.mounted, rootTarget, deferredProperties);
	record.value = value;
	return record;
}

/**
 * @remarks A record that receives the same value object it rendered last is left alone: a template result does not
 * change after creation, so rendering it again would change nothing. A new object with equal values is applied in
 * full, which re-applies property bindings and keeps controlled inputs in sync.
 */
function updateKeyedRecord(
	record: MountedRangeRecord,
	value: unknown,
	parent: ParentNode,
	referenceNode: ChildNode | null,
	rootTarget: HTMLElement,
	deferredProperties: DeferredPropertyBinding[],
): void {
	if (record.value === value && value !== undefined) return;
	updateRecordContent(record, value, parent, referenceNode, rootTarget, deferredProperties);
	record.value = value;
}

/**
 * Renders `value` into a record.
 *
 * @remarks A record that is one element takes a value of the same shape and keys in place. Any other value replaces the
 * element, so the record gets markers first: around the element, or before `referenceNode` when other code moved the
 * element out of `parent`.
 */
function updateRecordContent(
	record: MountedRangeRecord,
	value: unknown,
	parent: ParentNode,
	referenceNode: ChildNode | null,
	rootTarget: HTMLElement,
	deferredProperties: DeferredPropertyBinding[],
): void {
	const { mounted, start } = record;

	if (start === record.end && mounted.kind === 'template') {
		const template = unwrapKeyedValue(value);

		const isPatched =
			isTemplateResultLike(template) &&
			hasSameKeys(mounted.keys, readKeys(value)) &&
			patchTemplate(mounted.instance, template, deferredProperties);
		if (isPatched) return;
		Object.assign(record, bracketNodes(parent, start.parentNode === parent ? [start] : [], referenceNode));
	}

	record.mounted = updateRangeContent(record, value, mounted, rootTarget, deferredProperties);
}

/** Applies `template` to `instance` and returns `true`, or returns `false` when their shapes differ. */
function patchTemplate(
	instance: TemplateInstance,
	template: TemplateResultLike,
	deferredProperties: DeferredPropertyBinding[],
): boolean {
	const compiled = getCompiledTemplate(template);

	if (instance.compiled !== compiled && !retargetTemplateInstance(instance, compiled, deferredProperties)) {
		return false;
	}

	updateTemplateInstance(instance, template.values, deferredProperties);
	return true;
}

/**
 * Moves a record before `referenceNode`, or to the end of `parent` when it is `null`.
 *
 * @remarks A record that is one element stays where it is when other code moved it out of `parent`, as an open popup
 * or a dragged item is.
 */
function placeRecordBefore(record: MountedRangeRecord, referenceNode: ChildNode | null, parent: ParentNode): void {
	const { end, start } = record;

	if (start !== end) {
		moveRangeBefore(start, end, referenceNode, parent);
	} else if (start.parentNode === parent && start.nextSibling !== referenceNode) {
		parent.insertBefore(start, referenceNode);
	}
}

/** The node the record before `record` goes in front of: `record`, or what follows it when `record` left `parent`. */
function nextInsertionPoint(
	record: MountedRangeRecord,
	referenceNode: ChildNode | null,
	parent: ParentNode,
): ChildNode | null {
	return record.start.parentNode === parent ? record.start : referenceNode;
}

/**
 * @remarks When no record survives, as on a clear or a full replace, the caller empties the whole range at once
 * rather than removing each record and its markers.
 */
function keepsAnyRecord(records: ReadonlyMap<JsxKey, MountedRangeRecord>, nextKeys: ReadonlySet<JsxKey>): boolean {
	for (const key of records.keys()) {
		if (nextKeys.has(key)) return true;
	}
	return false;
}

/** Maps each key to its record's current position within `range`. */
function readKeyedOrder(range: ChildRange, records: ReadonlyMap<JsxKey, MountedRangeRecord>): Map<JsxKey, number> {
	const indices = new Map<JsxKey, number>();

	if (records.size === 0) {
		return indices;
	}

	const keysByStart = new Map<Node, JsxKey>();
	for (const [key, record] of records) keysByStart.set(record.start, key);

	let position = 0;
	for (let node = getRangeFirstNode(range); node && node !== range.end; node = node.nextSibling) {
		const key = keysByStart.get(node);
		if (key !== undefined) indices.set(key, position++);
	}

	return indices;
}

/**
 * Marks the positions of one longest strictly increasing run of `values`, skipping negative entries.
 *
 * @remarks Patience sorting with back-pointers, `O(n log n)`. An already sorted input marks every non-negative entry.
 */
function markLongestIncreasingRun(values: readonly number[]): boolean[] {
	const keep = new Array<boolean>(values.length).fill(false);
	const tails: number[] = [];
	const previous = new Array<number>(values.length).fill(-1);

	for (let index = 0; index < values.length; index += 1) {
		const value = values[index]!;

		if (value < 0) {
			continue;
		}

		let low = 0;
		let high = tails.length;

		while (low < high) {
			const middle = (low + high) >> 1;
			if (values[tails[middle]!]! < value) low = middle + 1;
			else high = middle;
		}

		previous[index] = low > 0 ? tails[low - 1]! : -1;
		tails[low] = index;
	}

	for (let index = tails.length > 0 ? tails[tails.length - 1]! : -1; index >= 0; index = previous[index]!) {
		keep[index] = true;
	}

	return keep;
}

/**
 * Reconciles a list that is not all keyed: unkeyed entries by position, keyed entries by key.
 *
 * @remarks A keyed entry keeps its record whatever unkeyed siblings come and go around it. As in a keyed list, a
 * key that appears twice is rendered once, at its first position. A list with no keyed entry, now or before, takes
 * the positional path, which updates its records in place. There, an item that is one element is not placed
 * again: moving it for a node other code put beside it would drop its focus.
 */
function updateMixedChildren(
	range: ChildRange,
	children: readonly unknown[],
	current: MountedRangeContent,
	rootTarget: HTMLElement,
	deferredProperties: DeferredPropertyBinding[],
): MountedMixedList {
	if (current.kind !== 'mixed-list' && current.kind !== 'keyed-list') {
		disposeMountedRangeContent(current);
		clearRange(range);
	}

	const state: MountedMixedList = current.kind === 'mixed-list' ? current : { entries: [], kind: 'mixed-list' };

	if (current.kind === 'keyed-list' || state.keyed || children.some(isKeyedJsxValue)) {
		return updateKeyedMixedChildren(range, children, current, state.entries, rootTarget, deferredProperties);
	}

	const entries = state.entries;
	const parent = getRangeParent(range);
	let insertionPoint: ChildNode | null = range.end;

	if (!parent) {
		return state;
	}

	for (let index = children.length - 1; index >= 0; index -= 1) {
		const value = children[index];
		const entry = entries[index];

		if (entry) {
			const { record } = entry;
			if (record.start !== record.end) placeRecordBefore(record, insertionPoint, parent);
			updateRecordContent(record, value, parent, insertionPoint, rootTarget, deferredProperties);
			insertionPoint = nextInsertionPoint(record, insertionPoint, parent);
			continue;
		}

		const record = mountRangeRecord(value, parent, insertionPoint, rootTarget, deferredProperties, (mounted) => {
			entries[index] = { record: mounted };
		});
		insertionPoint = record.start;
	}

	while (entries.length > children.length) {
		removeRangeRecord(entries.pop()!.record);
	}

	return state;
}

function updateKeyedMixedChildren(
	range: ChildRange,
	children: readonly unknown[],
	current: MountedRangeContent,
	previousEntries: MountedMixedListEntry[],
	rootTarget: HTMLElement,
	deferredProperties: DeferredPropertyBinding[],
): MountedMixedList {
	const keyedRecords =
		current.kind === 'keyed-list'
			? current.records
			: new Map(previousEntries.flatMap((entry) => (entry.key === undefined ? [] : [[entry.key, entry.record]])));
	const entries: MountedMixedListEntry[] = [];
	const values: unknown[] = [];
	const usedKeys = new Set<JsxKey>();
	const parent = getRangeParent(range);

	if (!parent) {
		return { entries: [], keyed: false, kind: 'mixed-list' };
	}

	for (const child of children) {
		const key = isKeyedJsxValue(child) ? child.key : undefined;
		let record: MountedRangeRecord | undefined;

		if (key === undefined) {
			const previousEntry = previousEntries[entries.length];
			record = previousEntry?.key === undefined ? previousEntry?.record : undefined;
		} else if (usedKeys.has(key)) {
			continue;
		} else {
			usedKeys.add(key);
			record = keyedRecords.get(key);
		}

		entries.push({ key, record: record ?? createRangeRecord(parent, range.end) });
		values.push(unwrapListEntry(child));
	}

	let insertionPoint: ChildNode | null = range.end;

	for (let index = entries.length - 1; index >= 0; index -= 1) {
		insertionPoint = updateRecordBefore(
			entries[index]!.record,
			values[index],
			insertionPoint,
			parent,
			rootTarget,
			deferredProperties,
		);
	}

	const usedRecords = new Set(entries.map((entry) => entry.record));
	const previousRecords =
		current.kind === 'keyed-list' ? current.records.values() : previousEntries.map((entry) => entry.record);

	for (const record of previousRecords) {
		if (!usedRecords.has(record)) {
			removeRangeRecord(record);
		}
	}

	return { entries, keyed: usedKeys.size > 0, kind: 'mixed-list' };
}

/** Moves `record` before `insertionPoint`, renders `value` into it, and returns its start as the next point. */
function updateRecordBefore(
	record: MountedRangeRecord,
	value: unknown,
	insertionPoint: ChildNode | null,
	parent: ParentNode,
	rootTarget: HTMLElement,
	deferredProperties: DeferredPropertyBinding[],
): ChildNode | null {
	placeRecordBefore(record, insertionPoint, parent);
	updateRecordContent(record, value, parent, insertionPoint, rootTarget, deferredProperties);
	return nextInsertionPoint(record, insertionPoint, parent);
}

function removeRangeRecord(record: MountedRangeRecord): void {
	disposeMountedRangeContent(record.mounted);
	if (record.start !== record.end) {
		clearRange(record);
		record.end.remove();
	}
	record.start.remove();
}

/**
 * Mounts a signal-like child source and keeps the range in sync with it.
 *
 * @remarks The mount joins the queue of the render or hydrate pass that is running, so a `ref` or property inside
 * the source is applied with the rest of that pass, once the DOM is in place. Joining the pass queue instead of
 * flushing it keeps a list whose rows each hold a signal child linear. A change of the source during that same pass
 * appends to the same queue, after the first mount's writes. Any other change is independent of whatever pass happens
 * to be running: it flushes by itself, so it is applied when `set()` returns.
 */
export function mountReactiveChildSource(
	range: ChildRange,
	source: ReactiveChildSource,
	current: MountedRangeContent,
	rootTarget: HTMLElement,
): MountedSubscription {
	return openReactiveChildSubscription(range, source, current, rootTarget, (value, mounted, deferredProperties) =>
		updateRangeContent(range, value, mounted, rootTarget, deferredProperties),
	);
}

/**
 * Mounts a signal-like child source over server nodes: `hydrate` reconnects its first value to them, then the range
 * follows the source as {@link mountReactiveChildSource} does.
 *
 * @remarks The first value can come from a notification the source sends while it is being subscribed, or from the
 * read that follows; whichever comes first is hydrated, so the server nodes are adopted rather than replaced.
 */
export function hydrateReactiveChildSource(
	range: ChildRange,
	source: ReactiveChildSource,
	current: MountedRangeContent,
	rootTarget: HTMLElement,
	hydrate: (value: unknown) => MountedRangeContent,
): MountedSubscription {
	return openReactiveChildSubscription(range, source, current, rootTarget, (value) => hydrate(value));
}

type RangeUpdate = (
	value: unknown,
	mounted: MountedRangeContent,
	deferredProperties: DeferredPropertyBinding[],
) => MountedRangeContent;

let nextSubscriptionSerial = 1;

/** Writes to its own source a range may make while applying, in a row, before it is taken for a cycle. */
const MAX_QUEUED_APPLIES = 100;

/**
 * Subscribes a range to `source`, then applies the source's current value.
 *
 * @remarks `applyFirst` applies the first value the range receives, whether a notification sent while subscribing
 * or the read that follows, and any value the source emits while that first application runs; every later value
 * reconciles with {@link updateRangeContent}. The first application
 * joins the pass that is running, and later ones join only that pass's queue, flushing by themselves otherwise.
 *
 * Text that follows text is written straight to the node: it queues nothing, so it needs no pass. The last text
 * written that way is remembered, which saves reading the node back.
 */
function openReactiveChildSubscription(
	range: ChildRange,
	source: ReactiveChildSource,
	current: MountedRangeContent,
	rootTarget: HTMLElement,
	applyFirst: RangeUpdate,
): MountedSubscription {
	const subscriptionSerial = nextSubscriptionSerial;
	nextSubscriptionSerial += 1;
	const mountedSubscription: MountedSubscription = {
		kind: 'subscription',
		mounted: current,
		source,
		subscriptionSerial,
	};

	let mountQueue: DeferredPropertyBinding[] | undefined;
	let nextUpdate: RangeUpdate = applyFirst;
	let shownText: unknown;
	let applying = false;
	let pendingValue: unknown;
	let hasPendingValue = false;
	let textNode: Text | undefined;
	let subscription: ReturnType<typeof subscribeToReactiveChildSource> | undefined;

	const ownsSubscription = (): boolean =>
		mountedSubscription.subscriptionSerial === subscriptionSerial && mountedSubscription.source === source;

	const syncHandler = (): void => {
		if (!subscription || !ownsSubscription()) return;

		const { mounted } = mountedSubscription;

		if (mounted.kind === 'text' && nextUpdate !== applyFirst) {
			textNode = mounted.node;
			subscription.replaceNotify(handleFastText);
		} else {
			textNode = undefined;
			subscription.replaceNotify(handleValue);
		}
	};

	const handleFastText = (nextValue: unknown): void => {
		if (mountedSubscription.subscriptionSerial !== subscriptionSerial) return;

		if (applying) {
			pendingValue = nextValue;
			hasPendingValue = true;
			return;
		}

		const node = textNode;

		if (node && typeof nextValue === 'string') {
			if (nextValue !== shownText) {
				shownText = nextValue;
				node.data = nextValue;
			}
			return;
		}

		if (node && (typeof nextValue === 'number' || typeof nextValue === 'bigint')) {
			if (nextValue !== shownText) {
				shownText = nextValue;
				node.data = String(nextValue);
			}
			return;
		}

		subscription?.replaceNotify(handleValue);
		applyValue(nextValue);
	};

	const handleValue = (nextValue: unknown): void => {
		if (mountedSubscription.subscriptionSerial !== subscriptionSerial) return;

		if (applying) {
			pendingValue = nextValue;
			hasPendingValue = true;
			return;
		}

		const { mounted } = mountedSubscription;

		if (mounted.kind !== 'text' || nextUpdate === applyFirst || !canRenderAsTextNode(nextValue)) {
			applyValue(nextValue);
			return;
		}

		if (nextValue !== shownText) {
			shownText = nextValue;
			mounted.node.data = mounted.text = String(nextValue);
		}
	};

	const applyValue = (nextValue: unknown): void => {
		if (applying) {
			pendingValue = nextValue;
			hasPendingValue = true;
			return;
		}

		applying = true;

		try {
			let currentValue = nextValue;

			for (let queued = 0; ; queued += 1) {
				const queue = mountQueue;
				const runPass = queue
					? (mount: (deferredProperties: DeferredPropertyBinding[]) => void) => runPassOf(queue, mount)
					: runRangePass;

				shownText = undefined;
				runPass((deferredProperties) => {
					mountQueue ??= deferredProperties;
					mountedSubscription.mounted = nextUpdate(
						currentValue,
						mountedSubscription.mounted,
						deferredProperties,
					);
					nextUpdate = (value, mounted, queued) =>
						updateRangeContent(range, value, mounted, rootTarget, queued);
				});

				if (!hasPendingValue || !ownsSubscription()) break;

				if (queued === MAX_QUEUED_APPLIES) {
					throw new Error(
						`[Radiant JSX] A reactive child wrote a new value to its own source on each of ${MAX_QUEUED_APPLIES} updates in a row, so it never settles.`,
					);
				}

				currentValue = pendingValue;
				pendingValue = undefined;
				hasPendingValue = false;
			}

			shownText =
				mountedSubscription.mounted.kind === 'text' && canRenderAsTextNode(currentValue)
					? currentValue
					: undefined;
		} finally {
			applying = false;
			pendingValue = undefined;
			hasPendingValue = false;
			syncHandler();
		}
	};

	subscription = subscribeToReactiveChildSource(source, handleValue, rootTarget);
	mountedSubscription.subscription = subscription;
	applyValue(subscription.read());
	syncHandler();

	return mountedSubscription;
}
