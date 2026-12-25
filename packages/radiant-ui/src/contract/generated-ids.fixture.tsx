import type { JsxRenderable } from '@ecopages/jsx';
import { RuiAttachment } from '../components/ui/attachment';
import { RuiAttachmentInput, RuiAttachmentList } from '../components/ui/attachment-list';
import { RuiButton } from '../components/ui/button';
import { RuiCarousel } from '../components/ui/carousel';
import { RuiCheckboxGroup } from '../components/ui/checkbox-group';
import { RuiCombobox } from '../components/ui/combobox';
import { RuiCommandPalette } from '../components/ui/command-palette';
import { RuiComposer } from '../components/ui/composer';
import { RuiConversation } from '../components/ui/conversation';
import { RuiDateField } from '../components/ui/date-field';
import { RuiDateInput } from '../components/ui/date-input';
import { RuiDateRangePicker } from '../components/ui/date-range-picker';
import { RuiDialog } from '../components/ui/dialog';
import { RuiDisclosure } from '../components/ui/disclosure';
import { RuiDrawer, RuiDrawerBody, RuiDrawerTitle } from '../components/ui/drawer';
import { RuiField, RuiFieldDescription, RuiFieldError } from '../components/ui/field';
import { RuiFileUpload } from '../components/ui/file-upload';
import { RuiForm } from '../components/ui/form';
import { RuiHoverCard, RuiHoverCardContent, RuiHoverCardTrigger } from '../components/ui/hover-card';
import { RuiInput } from '../components/ui/input';
import { RuiLabel } from '../components/ui/label';
import { RuiListbox } from '../components/ui/listbox';
import {
	RuiMenuButton,
	RuiMenuButtonContent,
	RuiMenuButtonItem,
	RuiMenuButtonSubmenuContent,
	RuiMenuButtonTrigger,
} from '../components/ui/menu-button';
import { RuiMenubar } from '../components/ui/menubar';
import { RuiMessage, RuiMessageBubble } from '../components/ui/message';
import {
	RuiNavigationMenu,
	RuiNavigationMenuBar,
	RuiNavigationMenuPanel,
	RuiNavigationMenuPanels,
	RuiNavigationMenuTrigger,
} from '../components/ui/navigation-menu';
import { RuiNumberField } from '../components/ui/number-field';
import { RuiPopover, RuiPopoverContent, RuiPopoverTrigger } from '../components/ui/popover';
import { RuiRadioGroup } from '../components/ui/radio-group';
import { RuiSelect } from '../components/ui/select';
import { RuiTagGroup } from '../components/ui/tag-group';
import { RuiToggleGroup, RuiToggleGroupItem } from '../components/ui/toggle-group';
import { RuiTooltip } from '../components/ui/tooltip';

const options = [
	{ value: 'free', label: 'Free', description: 'One project' },
	{ value: 'pro', label: 'Pro' },
];
const tags = [
	{ value: 'news', label: 'News' },
	{ value: 'travel', label: 'Travel' },
];

const toggles = [
	<RuiToggleGroupItem value="free">Free</RuiToggleGroupItem>,
	<RuiToggleGroupItem value="pro">Pro</RuiToggleGroupItem>,
];

const inField = (control: JsxRenderable) => (
	<RuiField error="Choose one" invalid required>
		<RuiLabel>Plan</RuiLabel>
		{control}
		<RuiFieldDescription>You can change it later.</RuiFieldDescription>
		<RuiFieldError />
	</RuiField>
);

const afterLabel = (control: JsxRenderable) => (
	<div>
		<label>Plan</label>
		{control}
	</div>
);

/** The clock of both tests, in local time: a calendar marks today, so the markup would change every day. */
export const renderedAt = new Date(2026, 0, 8, 12);

/**
 * A view of each part that generates ids. The SSR test renders them, and writes the markup the hydration test loads for
 * those with ids in it. `chat` generates none: it shows only that its markup is the same in each render.
 */
export const viewsWithGeneratedIds: Record<string, () => JsxRenderable> = {
	carousel: () => (
		<RuiCarousel
			label="Products"
			showIndicators
			slides={[
				{ id: 'one', children: <p>One</p> },
				{ id: 'two', children: <p>Two</p> },
			]}
		/>
	),
	chat: () => (
		<div>
			<RuiConversation label="Studio">
				<RuiMessage own>
					<RuiMessageBubble>Here is the plan.</RuiMessageBubble>
					<RuiAttachment name="plan.pdf" state="done" />
					<RuiAttachment name="map.png" state="uploading" progress={40} />
				</RuiMessage>
			</RuiConversation>
			<RuiComposer
				label="Message"
				attachments={<RuiAttachmentList />}
				tools={<RuiAttachmentInput label="Add files" name="files" multiple />}
			/>
		</div>
	),
	combobox: () => <RuiCombobox label="Plan" options={options} />,
	'combobox-multiple': () => (
		<RuiCombobox label="Plan" selectionMode="multiple" value={['free', 'pro']} options={options} />
	),
	'command-palette': () => <RuiCommandPalette label="Search" />,
	'date-field': () => <RuiDateField label="Date" value="2026-01-08" locale="en-US" />,
	'date-input': () => <RuiDateInput label="Date" value="2026-01-08" locale="en-US" />,
	'date-range-picker': () => <RuiDateRangePicker locale="en-US" />,
	dialog: () => (
		<RuiDialog open title="Delete it?">
			<p>This cannot be undone.</p>
		</RuiDialog>
	),
	disclosure: () => (
		<RuiDisclosure trigger="Shipping">
			<p>Two days.</p>
		</RuiDisclosure>
	),
	drawer: () => (
		<RuiDrawer>
			<RuiDrawerTitle>Filters</RuiDrawerTitle>
			<RuiDrawerBody>Narrow the list.</RuiDrawerBody>
		</RuiDrawer>
	),
	'field-checkbox-group': () => inField(<RuiCheckboxGroup name="plan" options={options} />),
	'field-combobox': () => inField(<RuiCombobox name="plan" options={options} />),
	'field-date-input': () => inField(<RuiDateInput name="plan" locale="en-US" />),
	'field-file-upload': () => inField(<RuiFileUpload name="plan" multiple />),
	'field-input': () => inField(<RuiInput name="plan" />),
	'field-listbox': () => inField(<RuiListbox name="plan" options={options} />),
	'field-number-field': () => inField(<RuiNumberField name="plan" />),
	'field-radio-group': () => inField(<RuiRadioGroup name="plan" options={options} />),
	'field-select': () => inField(<RuiSelect name="plan" options={options} />),
	'field-tag-group': () => inField(<RuiTagGroup name="plan" tags={tags} value={['news']} />),
	'field-toggle-group': () => inField(<RuiToggleGroup name="plan">{toggles}</RuiToggleGroup>),
	form: () => (
		<RuiForm>
			<RuiField>
				<RuiLabel>Email</RuiLabel>
				<RuiInput name="email" />
				<RuiFieldError />
			</RuiField>
			<RuiButton type="submit">Save</RuiButton>
		</RuiForm>
	),
	'hover-card': () => (
		<RuiHoverCard>
			<RuiHoverCardTrigger>
				<RuiButton>Jane</RuiButton>
			</RuiHoverCardTrigger>
			<RuiHoverCardContent>Designer</RuiHoverCardContent>
		</RuiHoverCard>
	),
	'label-combobox': () => afterLabel(<RuiCombobox options={options} />),
	'label-date-field': () => afterLabel(<RuiDateField locale="en-US" />),
	'label-listbox': () => afterLabel(<RuiListbox options={options} />),
	'label-number-field': () => afterLabel(<RuiNumberField value={2} />),
	'label-select': () => afterLabel(<RuiSelect options={options} />),
	'label-toggle-group': () => afterLabel(<RuiToggleGroup>{toggles}</RuiToggleGroup>),
	listbox: () => <RuiListbox label="Plan" options={options} />,
	'menu-button': () => (
		<RuiMenuButton>
			<RuiMenuButtonTrigger>Actions</RuiMenuButtonTrigger>
			<RuiMenuButtonContent>
				<RuiMenuButtonItem value="share" hasSubmenu>
					Share
				</RuiMenuButtonItem>
				<RuiMenuButtonSubmenuContent>
					<RuiMenuButtonItem value="email">Email</RuiMenuButtonItem>
				</RuiMenuButtonSubmenuContent>
			</RuiMenuButtonContent>
		</RuiMenuButton>
	),
	menubar: () => (
		<RuiMenubar
			label="Main"
			items={[
				{
					id: 'file',
					label: 'File',
					items: [{ value: 'share', label: 'Share', items: [{ value: 'email', label: 'Email' }] }],
				},
			]}
		/>
	),
	'navigation-menu': () => (
		<RuiNavigationMenu label="Main">
			<RuiNavigationMenuBar>
				<RuiNavigationMenuTrigger value="learn">Learn</RuiNavigationMenuTrigger>
			</RuiNavigationMenuBar>
			<RuiNavigationMenuPanels>
				<RuiNavigationMenuPanel value="learn">
					<a href="/guides">Guides</a>
				</RuiNavigationMenuPanel>
			</RuiNavigationMenuPanels>
		</RuiNavigationMenu>
	),
	'number-field': () => <RuiNumberField label="Quantity" value={2} />,
	popover: () => (
		<RuiPopoverTrigger trigger={<RuiButton>Extras</RuiButton>}>
			<RuiPopover>
				<RuiPopoverContent>Ham</RuiPopoverContent>
			</RuiPopover>
		</RuiPopoverTrigger>
	),
	select: () => <RuiSelect label="Plan" value="pro" options={options} />,
	'select-multiple': () => (
		<RuiSelect label="Plan" selectionMode="multiple" value={['free', 'pro']} options={options} />
	),
	'tag-group': () => <RuiTagGroup label="Topics" tags={tags} value={['news']} />,
	'toggle-group': () => <RuiToggleGroup label="Plan">{toggles}</RuiToggleGroup>,
	tooltip: () => (
		<RuiTooltip content="Save your changes">
			<button type="button">Save</button>
		</RuiTooltip>
	),
};
