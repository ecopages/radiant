import { RuiButton } from '@ecopages/radiant-ui/button';
import { RuiField, RuiFieldDescription } from '@ecopages/radiant-ui/field';
import { RuiHeading, RuiHeadingDescription, RuiHeadingTitle } from '@ecopages/radiant-ui/heading';
import { RuiInput } from '@ecopages/radiant-ui/input';
import { RuiLabel } from '@ecopages/radiant-ui/label';
import { RuiSelect } from '@ecopages/radiant-ui/select';
import { RuiSwitch } from '@ecopages/radiant-ui/switch';

export const SettingsCard = () => (
	<form class="settings-card">
		<RuiHeading size="sm">
			<RuiHeadingTitle as="h2">Preferences</RuiHeadingTitle>
			<RuiHeadingDescription>Choose how the app looks and what reaches your inbox.</RuiHeadingDescription>
		</RuiHeading>
		<RuiField>
			<RuiLabel>Theme</RuiLabel>
			<RuiSelect name="theme" value="rui-default" options={THEME_OPTIONS} />
		</RuiField>
		<RuiField>
			<RuiLabel>Email</RuiLabel>
			<RuiInput name="email" type="email" placeholder="you@example.com" />
		</RuiField>
		<RuiField>
			<RuiLabel>Digest</RuiLabel>
			<RuiSelect name="digest" value="weekly" options={DIGEST_OPTIONS} />
			<RuiFieldDescription>A summary of activity you missed.</RuiFieldDescription>
		</RuiField>
		<RuiSwitch name="mentions" checked>
			Notify me about mentions
		</RuiSwitch>
		<div class="settings-card__actions">
			<RuiButton type="submit">Save</RuiButton>
			<RuiButton type="reset" variant="ghost">
				Cancel
			</RuiButton>
		</div>
	</form>
);

const THEME_OPTIONS = [
	{ value: 'rui-default', label: 'Radiant Default' },
	{ value: 'github', label: 'GitHub' },
	{ value: 'material', label: 'Material Design' },
	{ value: 'macos', label: 'macOS' },
	{ value: 'windows95', label: 'Windows 95' },
	{ value: 'high-contrast', label: 'High Contrast' },
];

const DIGEST_OPTIONS = [
	{ value: 'daily', label: 'Daily' },
	{ value: 'weekly', label: 'Weekly' },
	{ value: 'never', label: 'Never' },
];
