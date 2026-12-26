/**
 * Pure logic that components are built on, with no DOM at import time and none in the call path
 * except where a function says so. Usable on the server and in tests.
 *
 * @remarks
 * Stateful, element-bound behavior is in `@ecopages/radiant-ui/controllers`. The module is named
 * `helpers.ts`, not `index.ts`, so the package `sideEffects` entry for built `index.js` files does not
 * match the built entry and a bundler can drop what a consumer does not import.
 */
export * from './lib/intl-date';
export { resolveLocale } from './lib/intl/locale';
export * from './lib/mask';
export { textContains, textStartsWith, type TextFilterSensitivity } from './lib/text-filter';
export {
	DEFAULT_TYPEAHEAD_TIMEOUT_MS,
	createTypeahead,
	isTypeaheadKey,
	type Typeahead,
	type TypeaheadOptions,
} from './lib/typeahead';
export { cycleValue } from './lib/cycle-value';
export {
	extendSelection,
	selectAllState,
	toggleSelection,
	type ExtendSelectionOptions,
	type SelectionMode,
	type SelectionOptions,
} from './lib/selection';
export {
	createTreeCollection,
	toggleTreeChecked,
	treeCheckedStates,
	treeFromNested,
	type NestedTreeItem,
	type NestedTreeNode,
	type ToggleTreeCheckedOptions,
	type TreeCheckedState,
	type TreeCheckedStrategy,
	type TreeCollection,
	type TreeNode,
	type TreePosition,
} from './lib/tree-collection';
export {
	COLOR_SCHEME_PREFERENCES,
	DEFAULT_COLOR_SCHEME_ATTRIBUTE,
	DEFAULT_COLOR_SCHEME_CLASSES,
	DEFAULT_COLOR_SCHEME_STORAGE_KEY,
	colorSchemeBootScript,
	colorSchemeValue,
	resolveColorScheme,
	type ColorSchemeBootOptions,
	type ColorSchemeMarkers,
	type ColorSchemePreference,
	type ResolvedColorScheme,
} from './lib/color-scheme';
export {
	inputHints,
	type EnterKeyHint,
	type InputHintKind,
	type InputHints,
	type InputHintsOptions,
} from './lib/input-hints';
export { isCssSafeId, uniqueId } from './lib/unique-id';
export { powerScale, type RuiValueRange, type RuiValueScale, type RuiValueScaleOption } from './lib/value-scale';
export {
	MAX_VALUE_FRACTION_DIGITS,
	SLIDER_PAGE_STEP_MULTIPLIER,
	createNumericRange,
	formatNumericValue,
	fractionDigitsFromStep,
	resolveValuePrecision,
	valueFromSliderKey,
	valuesAlignOnStep,
	type NumericRange,
} from './lib/numeric-range';
export { wrapCollectionIndex } from './controllers/collection-index';
export {
	computeFloatingCoords,
	computeFloatingPosition,
	type FloatingCoords,
	type FloatingDirection,
	type FloatingPositionResult,
	type FloatingSize,
	type FloatingViewport,
} from './controllers/floating-geometry';
export type { RuiPhysicalPlacement, RuiPlacement } from './controllers/placement';
export { pickReturnTarget, resolveTrapEdge, resolveTrapMove, type TrapMove } from './controllers/focus-trap-order';
export {
	findRectIndex,
	reorder,
	resolveContainerKeyIndex,
	resolveGrabOffset,
	resolveInsertIndex,
	resolvePlaceholderSlot,
	resolvePreviewPosition,
	resolveSortIndex,
	resolveSortKeyIndex,
	type SortableAxis,
	type SortableRect,
} from './controllers/sortable-order';
export {
	DEFAULT_SWIPE_THRESHOLD_PX,
	MIN_FLICK_TRAVEL_PX,
	resolveSwipeDirection,
	type SwipeAxis,
	type SwipeDecisionOptions,
	type SwipeDirection,
	type SwipeOptions,
	type SwipeVelocity,
} from './controllers/swipe-direction';
export {
	alignVirtualOffset,
	findVirtualRange,
	virtualOffsets,
	type VirtualAlign,
	type VirtualItem,
	type VirtualView,
} from './controllers/virtual-range';
export {
	createVelocityTracker,
	projectDistance,
	rubberBand,
	type VelocityTracker,
	type VelocityTrackerOptions,
} from './controllers/momentum';
export {
	bufferedEnd,
	clampSeek,
	formatMediaTime,
	type FormatMediaTimeOptions,
	type TimeRangesLike,
} from './controllers/media-time';
