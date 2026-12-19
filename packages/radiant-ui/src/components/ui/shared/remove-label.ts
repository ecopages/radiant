/** Names a chip's remove button from a template, where `{label}` stands for the chip's label. */
export function formatRemoveLabel(template: string | null | undefined, label: string): string {
	return (template || 'Remove {label}').replaceAll('{label}', () => label).trim();
}
