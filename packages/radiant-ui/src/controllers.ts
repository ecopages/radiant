/**
 * Stateful behaviors a component composes, each attached to a host element, plus the DOM utilities
 * they are built from.
 *
 * @remarks
 * Pure logic with no DOM is in `@ecopages/radiant-ui/helpers`. The module is named `controllers.ts`,
 * not `index.ts`, so the package `sideEffects` entry for built `index.js` files does not match the built
 * entry and a bundler can drop what a consumer does not import. Controllers that read catalog components
 * (`ListboxHost`, the listbox and calendar popover controllers) are internal in `components/ui/shared` and not exported.
 */
export { bindController, type Controller, type ControllerHost } from './controllers/controller';
export {
	DeferredContentController,
	createDeferredContentController,
	type DeferredContentControllerConfig,
} from './controllers/deferred-content-controller';
export {
	FrameLoopController,
	createFrameLoopController,
	type FrameLoopControllerConfig,
} from './controllers/frame-loop-controller';
export {
	IntersectionController,
	createIntersectionController,
	type IntersectionControllerConfig,
} from './controllers/intersection-controller';
export {
	AnnouncerController,
	DEFAULT_ANNOUNCER_GAP_MS,
	createAnnouncerController,
	type AnnounceOptions,
	type AnnouncerControllerConfig,
} from './controllers/announcer-controller';
export {
	AttachmentsController,
	createAttachmentsController,
	type Attachment,
	type AttachmentLimits,
	type AttachmentStartOptions,
	type AttachmentState,
	type AttachmentUpload,
	type AttachmentUploadOptions,
	type AttachmentsControllerConfig,
	type RuiFileRejection,
	type RuiFileRejectionReason,
} from './controllers/attachments-controller';
export {
	CaptionsController,
	createCaptionsController,
	type CaptionCue,
	type CaptionsControllerConfig,
	type CaptionsState,
	type CaptionTrackInfo,
	type CaptionTrackSource,
} from './controllers/captions-controller';
export {
	clearCollectionActive,
	getVisibleCollectionOptions,
	setCollectionActive,
} from './controllers/collection-navigation';
export {
	AudioVisualizerController,
	createAudioVisualizerController,
	type AudioFrame,
	type AudioVisualizerControllerConfig,
	type AudioVisualizerPreset,
	type AudioVisualizerSource,
	type AudioVisualizerState,
} from './controllers/audio-visualizer-controller';
export {
	bars,
	type BarsCanvasOptions,
	type BarsDomOptions,
	type BarsOptions,
} from './controllers/audio-visualizer-bars';
export {
	bandPeak,
	litSegments,
	logBands,
	segmentBounds,
	stepPeak,
	type FrequencyBand,
	type Peak,
	type PeakTiming,
} from './controllers/audio-visualizer-bands';
export { createCanvasSurface, type CanvasSurface } from './controllers/audio-visualizer-canvas';
export { wave, type WaveOptions } from './controllers/audio-visualizer-wave';
export {
	ColorSchemeController,
	createColorSchemeController,
	type ColorSchemeControllerConfig,
	type ColorSchemeState,
} from './controllers/color-scheme-controller';
export {
	COPY_STATE_ATTRIBUTE,
	CopyController,
	createCopyController,
	type CopyControllerConfig,
	type CopyOutcome,
	type CopyState,
} from './controllers/copy-controller';
export {
	DismissController,
	createDismissController,
	type DismissControllerConfig,
	type DismissReason,
} from './controllers/dismiss-controller';
export {
	HotkeyController,
	createHotkeyController,
	type Hotkey,
	type HotkeyControllerConfig,
} from './controllers/hotkey-controller';
export {
	EventListenerController,
	createEventListenerController,
	type EventListenerControllerConfig,
	type EventOf,
} from './controllers/event-listener-controller';
export { isRtl, logicalArrowKey } from './controllers/direction';
export {
	applyFloatingPosition,
	attachFloating,
	type AttachFloatingOptions,
	type FloatingAnchor,
	type FloatingPoint,
} from './controllers/floating-position';
export { ModalController, type ModalControllerConfig } from './controllers/modal-controller';
export {
	FocusTrapController,
	createFocusTrapController,
	type FocusTrapControllerConfig,
} from './controllers/focus-trap-controller';
export {
	FocusWithinController,
	createFocusWithinController,
	type FocusWithinControllerConfig,
} from './controllers/focus-within-controller';
export {
	MediaRecorderController,
	createMediaRecorderController,
	type MediaRecorderControllerConfig,
	type MediaRecorderSnapshot,
	type MediaRecorderStatus,
	type MediaRecordingResult,
} from './controllers/media-recorder-controller';
export {
	MenuTreeController,
	createMenuTreeController,
	type MenuTreeControllerConfig,
} from './controllers/menu-tree-controller';
export {
	MutationController,
	createMutationController,
	type MutationControllerConfig,
} from './controllers/mutation-controller';
export type { RuiPhysicalPlacement, RuiPlacement } from './controllers/placement';
export {
	PreferenceController,
	createPreferenceController,
	type PreferenceChange,
	type PreferenceChangeReason,
	type PreferenceControllerConfig,
	type PreferenceSetOptions,
} from './controllers/preference-controller';
export {
	PointerDragController,
	createPointerDragController,
	type PointerDragControllerConfig,
	type PointerDragEnd,
	type PointerDragEndReason,
	type PointerDragInfo,
} from './controllers/pointer-drag-controller';
export {
	PopoverController,
	createPopoverController,
	type PopoverControllerConfig,
} from './controllers/popover-controller';
export { PortalController, createPortalController, type PortalControllerConfig } from './controllers/portal-controller';
export { ResizeController, createResizeController, type ResizeControllerConfig } from './controllers/resize-controller';
export {
	RovingController,
	createRovingController,
	type RovingControllerConfig,
	type RovingTypeaheadConfig,
} from './controllers/roving-controller';
export {
	ScrollLockController,
	createScrollLockController,
	type ScrollLockControllerConfig,
} from './controllers/scroll-lock-controller';
export {
	SelectionController,
	createSelectionController,
	type SelectionChangeDetail,
	type SelectionChangeReason,
	type SelectionControllerConfig,
} from './controllers/selection-controller';
export {
	SORTABLE_ACTIVE_ATTRIBUTE,
	SORTABLE_DROP_ATTRIBUTE,
	SORTABLE_OFFSET_PROPERTIES,
	SORTABLE_OVER_ATTRIBUTE,
	SORTABLE_PLACEHOLDER_ATTRIBUTE,
	SORTABLE_STATE_ATTRIBUTE,
	SortableController,
	createSortableController,
	type SortableChange,
	type SortableControllerConfig,
	type SortableSource,
	type SortableState,
} from './controllers/sortable-controller';
export { SortableGroup, type SortableMember } from './controllers/sortable-group';
export {
	DEFAULT_SORTABLE_MESSAGES,
	type SortableMessageContext,
	type SortableMessages,
} from './controllers/sortable-messages';
export {
	StickToBottomController,
	createStickToBottomController,
	type StickToBottomControllerConfig,
	type StickToBottomState,
} from './controllers/stick-to-bottom-controller';
export { SwipeController, createSwipeController, type SwipeControllerConfig } from './controllers/swipe-controller';
export {
	VirtualizerController,
	createVirtualizerController,
	type VirtualFindable,
	type VirtualizerControllerConfig,
	type VirtualRange,
} from './controllers/virtualizer-controller';
export type { VirtualAlign, VirtualItem } from './controllers/virtual-range';
export {
	HoldController,
	createHoldController,
	type HoldControllerConfig,
	type HoldEnd,
	type HoldEndReason,
} from './controllers/hold-controller';
export {
	HoverIntentController,
	createHoverIntentController,
	type HoverIntentControllerConfig,
	type HoverIntentReason,
} from './controllers/hover-intent-controller';
export { RepeatController, createRepeatController, type RepeatControllerConfig } from './controllers/repeat-controller';
export type { SortableAxis, SortableRect } from './controllers/sortable-order';
export type {
	SwipeAxis,
	SwipeDecisionOptions,
	SwipeDirection,
	SwipeOptions,
	SwipeVelocity,
} from './controllers/swipe-direction';
export {
	findFirstFocusableCandidate,
	getFocusableElements,
	queryFocusableCandidates,
	queryRovingTabindexItems,
} from './controllers/focusable-elements';
export {
	applyRovingTabindex,
	focusRovingItem,
	isRovingKeyIgnored,
	navigateRovingTabindex,
	type RovingNavResult,
	type RovingOrientation,
} from './controllers/roving-tabindex';
export {
	readTreeHierarchy,
	syncTreeExpanded,
	visibleTreeItems,
	type TreeHierarchyRoles,
} from './controllers/tree-hierarchy';
export {
	MediaController,
	createMediaController,
	type MediaControllerConfig,
	type MediaLoadOptions,
	type MediaState,
	type MediaStatus,
} from './controllers/media-controller';
