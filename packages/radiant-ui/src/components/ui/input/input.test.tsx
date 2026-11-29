import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { createRoot } from '@ecopages/jsx';
import { RuiInput, type RuiInputProps } from './input';

function mount(props: RuiInputProps): HTMLInputElement {
	const host = document.createElement('div');
	document.body.append(host);
	createRoot(host).render(<RuiInput {...props} />);
	return host.querySelector('input') as HTMLInputElement;
}

async function focusAt(input: HTMLInputElement, caret: number): Promise<void> {
	input.focus();
	input.setSelectionRange(caret, caret);
}

/**
 * Inserts text through the browser's own editing path, which fires the same `beforeinput` and `input`
 * events a paste does, without the clipboard permission a real paste needs.
 */
function insertText(text: string): void {
	document.execCommand('insertText', false, text);
}

afterEach(() => {
	document.body.replaceChildren();
});

describe('RuiInput mask editing', () => {
	const phone = '(000) 000-0000';
	const shown = '(555) 123-4567';

	it('keeps every digit and the caret when one is typed in the middle', async () => {
		const input = mount({ mask: phone, value: shown });
		await focusAt(input, '(55'.length);
		await userEvent.keyboard('9');
		expect(input.value).toBe('(559) 512-3456');
		expect(input.selectionStart).toBe('(559'.length);
	});

	it('deletes the digit before a literal on Backspace over it', async () => {
		const input = mount({ mask: phone, value: shown });
		await focusAt(input, '(555) '.length);
		await userEvent.keyboard('{Backspace}');
		expect(input.value).toBe('(551) 234-567');
		expect(input.selectionStart).toBe('(55'.length);
	});

	it('deletes the digit after a literal on Delete before it', async () => {
		const input = mount({ mask: phone, value: shown });
		await focusAt(input, '(555) 123'.length);
		await userEvent.keyboard('{Delete}');
		expect(input.value).toBe('(555) 123-567');
		expect(input.selectionStart).toBe('(555) 123'.length);
	});

	it('deletes the digit before the caret on Backspace as usual', async () => {
		const input = mount({ mask: phone, value: shown });
		await focusAt(input, '(555'.length);
		await userEvent.keyboard('{Backspace}');
		expect(input.value).toBe('(551) 234-567');
		expect(input.selectionStart).toBe('(55'.length);
	});

	it('formats pasted text and puts the caret at the end', async () => {
		const input = mount({ mask: phone });
		await focusAt(input, 0);
		insertText('555-123-4567');
		expect(input.value).toBe(shown);
		expect(input.selectionStart).toBe(shown.length);
	});

	it('drops the overflow of a paste', async () => {
		const input = mount({ mask: phone });
		await focusAt(input, 0);
		insertText('5551234567999');
		expect(input.value).toBe(shown);
		expect(input.selectionStart).toBe(shown.length);
	});

	it('keeps the case of letter slots', async () => {
		const input = mount({ mask: 'aa00 0000' });
		await focusAt(input, 0);
		await userEvent.keyboard('es121234');
		expect(input.value).toBe('es12 1234');
		expect(input.selectionStart).toBe('es12 1234'.length);
	});

	it('takes definitions and ignores characters no slot accepts', async () => {
		const input = mount({ mask: 'XX-00', definitions: { X: /[A-F]/ } });
		await focusAt(input, 0);
		await userEvent.keyboard('G1A2B34');
		expect(input.value).toBe('AB-34');
		expect(input.selectionStart).toBe('AB-34'.length);
	});
});

describe('RuiInput mask with fixed text', () => {
	const prefixed = '+{7} 000';

	it('shows the fixed prefix when its character is typed into an empty field', async () => {
		const input = mount({ mask: prefixed });
		await focusAt(input, 0);
		await userEvent.keyboard('7');
		expect(input.value).toBe('+7');
		expect(input.selectionStart).toBe('+7'.length);
		await userEvent.keyboard('1');
		expect(input.value).toBe('+7 1');
		expect(input.selectionStart).toBe('+7 1'.length);
	});

	it('shows the fixed text of a prefix that is not a slot character as typed', async () => {
		const input = mount({ mask: '{AB}-00' });
		await focusAt(input, 0);
		await userEvent.keyboard('A');
		expect(input.value).toBe('AB');
		await userEvent.keyboard('12');
		expect(input.value).toBe('AB-12');
		expect(input.selectionStart).toBe('AB-12'.length);
	});

	it('reads a slot digit equal to the prefix character as a digit after the prefix', async () => {
		const input = mount({ mask: prefixed });
		await focusAt(input, 0);
		await userEvent.keyboard('777');
		expect(input.value).toBe('+7 77');
		expect(input.selectionStart).toBe('+7 77'.length);
	});

	it('clears the field with Backspace from the end, without putting the prefix back', async () => {
		const input = mount({ mask: prefixed, value: '+7 123' });
		await focusAt(input, '+7 123'.length);
		const seen: string[] = [];
		for (let step = 0; step < 6 && input.value !== ''; step += 1) {
			await userEvent.keyboard('{Backspace}');
			seen.push(input.value);
		}
		expect(input.value).toBe('');
		expect(seen).toEqual(['+7 12', '+7 1', '']);
		expect(input.selectionStart).toBe(0);
	});

	it.each([
		{ pasted: '+7 123', shown: '+7 123' },
		{ pasted: '7 123', shown: '+7 123' },
		{ pasted: '123', shown: '+7 123' },
	])('formats a pasted $pasted as $shown', async ({ pasted, shown }) => {
		const input = mount({ mask: prefixed });
		await focusAt(input, 0);
		insertText(pasted);
		expect(input.value).toBe(shown);
		expect(input.selectionStart).toBe(shown.length);
	});

	it('keeps the caret in place when Backspace over a literal deletes nothing', async () => {
		const input = mount({ mask: '+{7}(000)000-00-00', value: '+7(9' });
		await focusAt(input, '+7('.length);
		await userEvent.keyboard('{Backspace}');
		expect(input.value).toBe('+7(9');
		expect(input.selectionStart).toBe('+7'.length);
	});
});

describe('RuiInput mask attributes', () => {
	it('shows the authored placeholder over the mask placeholder', () => {
		expect(mount({ mask: '00-00', placeholder: 'Code' }).placeholder).toBe('Code');
	});

	it('derives the placeholder from the mask when none is authored', () => {
		expect(mount({ mask: '00-00' }).placeholder).toBe('__-__');
	});

	it('shows the numeric keyboard only when every slot is a digit', () => {
		expect(mount({ mask: '00-00' }).getAttribute('inputmode')).toBe('numeric');
		expect(mount({ mask: 'aa00' }).hasAttribute('inputmode')).toBe(false);
	});

	it('keeps an explicit inputmode, with or without a mask', () => {
		expect(mount({ mask: '00-00', inputmode: 'text' }).getAttribute('inputmode')).toBe('text');
		expect(mount({ inputmode: 'decimal' }).getAttribute('inputmode')).toBe('decimal');
	});
});
