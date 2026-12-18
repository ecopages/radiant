import { OPTION_DESCRIPTION_SELECTOR } from './option-description';

const NOT_LABEL_SELECTOR = `[data-listbox-option-indicator], ${OPTION_DESCRIPTION_SELECTOR}`;

/** Returns an option label without its selection indicator or its description. */
export function getListboxOptionLabel(option: HTMLElement): string {
	const label = option.getAttribute('data-label');
	if (label) {
		return label;
	}

	return collectLabelText(option).trim();
}

/** Returns the explicit option value or its visible label. */
export function getListboxOptionValue(option: HTMLElement): string {
	return option.getAttribute('data-value') || getListboxOptionLabel(option);
}

function collectLabelText(node: Node): string {
	if (node instanceof HTMLElement && node.matches(NOT_LABEL_SELECTOR)) {
		return '';
	}
	if (node.nodeType === Node.TEXT_NODE) {
		return node.textContent ?? '';
	}

	let text = '';
	for (const child of node.childNodes) {
		text += collectLabelText(child);
	}
	return text;
}
