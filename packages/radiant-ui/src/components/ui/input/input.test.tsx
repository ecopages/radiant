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
	it('keeps a generated literal out of the slots after a mid-value insertion', async () => {
		const input = mount({ mask: '**-**', value: 'AB-CD' });
		await focusAt(input, 1);
		await userEvent.keyboard('X');
		expect(input.value).toBe('AX-BC');
		expect(input.selectionStart).toBe(2);
	});

	it('keeps all slot characters when Delete selects only a literal', async () => {
		const input = mount({ mask: '00/00', value: '12/34' });
		input.focus();
		input.setSelectionRange(2, 3);
		await userEvent.keyboard('{Delete}');
		expect(input.value).toBe('12/34');
		expect(input.selectionStart).toBe(2);
	});

	it('deletes the next slot after an astral literal', async () => {
		const input = mount({ mask: '0🟢00', value: '1🟢23' });
		await focusAt(input, '1🟢'.length);
		await userEvent.keyboard('{Delete}');
		expect(input.value).toBe('1🟢3');
		expect(input.selectionStart).toBe(1);
	});

	it('leaves provisional composition untouched and publishes the formatted commit', async () => {
		const edits: Array<{ type: string; value: string }> = [];
		const input = mount({
			mask: 'aa-aa',
			'on:input': (event: Event) => edits.push({ type: event.type, value: input.value }),
		});
		await focusAt(input, 0);
		input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
		input.setRangeText('ni', 0, 0, 'end');
		const options = { bubbles: true, data: 'ni' };
		input.dispatchEvent(
			new InputEvent('input', { ...options, isComposing: true, inputType: 'insertCompositionText' }),
		);

		expect(input.value).toBe('ni');
		expect(edits).toEqual([]);

		input.dispatchEvent(new CompositionEvent('compositionend', options));

		expect(input.value).toBe('ni-');
		expect(input.selectionStart).toBe(3);
		expect(edits).toEqual([{ type: 'compositionend', value: 'ni-' }]);
	});

	it('keeps a generated literal out of the slots when a composition ends mid-value', async () => {
		const input = mount({ mask: '**-**', value: 'AB-CD' });
		await focusAt(input, 1);
		input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
		input.setRangeText('X', 1, 1, 'end');
		input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: 'X' }));

		expect(input.value).toBe('AX-BC');
		expect(input.selectionStart).toBe(2);
	});

	it('removes the slot characters a cut selection covers and keeps the literals', async () => {
		const input = mount({ mask: '**-**', value: 'AB-CD' });
		input.focus();
		input.setSelectionRange(1, 2);
		await userEvent.cut();
		expect(input.value).toBe('AC-D');
		expect(input.selectionStart).toBe(1);
	});

	it('keeps the composition selection when the input re-renders before the composition ends', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const root = createRoot(host);
		root.render(<RuiInput mask="**-**" value="AB-CD" placeholder="one" />);
		const input = host.querySelector('input') as HTMLInputElement;
		await focusAt(input, 1);
		input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
		root.render(<RuiInput mask="**-**" value="AB-CD" placeholder="two" />);
		await Promise.resolve();
		expect(host.querySelector('input')).toBe(input);
		input.setRangeText('X', 1, 1, 'end');
		input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: 'X' }));

		expect(input.value).toBe('AX-BC');
		expect(input.selectionStart).toBe(2);
	});

	it.each([
		{ mask: 'aa-aa', composed: 'ni', shown: 'ni-', edited: 'ni-x' },
		{ mask: '0[0]5*', composed: '1', shown: '15', edited: '15x' },
	])(
		'publishes a composition once when Safari fires a trailing input for $mask',
		async ({ mask, composed, shown, edited }) => {
			const edits: string[] = [];
			const input = mount({ mask, 'on:input': () => edits.push(input.value) });
			await focusAt(input, 0);
			input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
			input.setRangeText(composed, 0, 0, 'end');
			input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: composed }));
			input.dispatchEvent(
				new InputEvent('input', {
					bubbles: true,
					data: composed,
					isComposing: false,
					inputType: 'insertFromComposition',
				}),
			);

			expect(input.value).toBe(shown);
			expect(edits).toEqual([shown]);

			await userEvent.keyboard('x');

			expect(edits).toEqual([shown, edited]);
		},
	);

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

	it('shows only the typed part of a fixed prefix until a slot is filled', async () => {
		const input = mount({ mask: '{AB}-00' });
		await focusAt(input, 0);
		await userEvent.keyboard('A');
		expect(input.value).toBe('A');
		expect(input.selectionStart).toBe(1);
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
		expect(input.selectionStart).toBe('+7('.length);
	});

	it('keeps an undeleted prefix digit when Backspace is pressed inside the prefix', async () => {
		const input = mount({ mask: '+{34}(00', value: '+34(1' });
		await focusAt(input, '+34'.length);
		await userEvent.keyboard('{Backspace}');
		expect(input.value).toBe('+34(1');
		expect(input.selectionStart).toBe('+34('.length);
	});

	it.each([
		{ typed: '0', shown: '+34(07', caret: '+34(0'.length },
		{ typed: 'x', shown: '+34(7', caret: '+34('.length },
	])('reads $typed typed inside the fixed text as typed after it', async ({ typed, shown, caret }) => {
		const input = mount({ mask: '+{34}(000', value: '+34(7' });
		await focusAt(input, '+3'.length);
		await userEvent.keyboard(typed);
		expect(input.value).toBe(shown);
		expect(input.selectionStart).toBe(caret);
	});
});

describe('RuiInput mask with an optional section', () => {
	it('shows the optional literal as soon as it is typed', async () => {
		const input = mount({ mask: '000[-00]' });
		await focusAt(input, 0);
		await userEvent.keyboard('123-');
		expect(input.value).toBe('123-');
		expect(input.selectionStart).toBe(4);
		await userEvent.keyboard('45');
		expect(input.value).toBe('123-45');
	});

	it('drops a character an optional slot would take from the end of a full value', async () => {
		const input = mount({ mask: '0[a]0', value: '12' });
		await focusAt(input, 2);
		await userEvent.keyboard('a');
		expect(input.value).toBe('12');
		expect(input.selectionStart).toBe(2);
	});

	it('reads pasted fixed text after an optional slot as the fixed text', async () => {
		const input = mount({ mask: '[0]{AB}-00' });
		await focusAt(input, 0);
		insertText('AB1');
		expect(input.value).toBe('AB-1');
		expect(input.selectionStart).toBe('AB-1'.length);
	});

	it('ends a partial fixed prefix at the character that does not continue it', async () => {
		const input = mount({ mask: '{17}-00' });
		await focusAt(input, 0);
		insertText('1-9');
		expect(input.value).toBe('17-9');
		expect(input.selectionStart).toBe('17-9'.length);
	});

	it('shows a fixed prefix inside an optional section', async () => {
		const input = mount({ mask: '[{7}]00' });
		await focusAt(input, 0);
		insertText('7');
		expect(input.value).toBe('7');
		expect(input.selectionStart).toBe(1);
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

describe('RuiInput key handlers', () => {
	it('passes on:keydown through, with and without a mask', async () => {
		for (const mask of [undefined, '00-00']) {
			const keys: string[] = [];
			const input = mount({ mask, 'on:keydown': (event: KeyboardEvent) => void keys.push(event.key) });
			input.focus();
			await userEvent.keyboard('{ArrowDown}');
			expect(keys).toEqual(['ArrowDown']);
		}
	});

	it('passes on:keyup through, with and without a mask', async () => {
		for (const mask of [undefined, '00-00']) {
			const keys: string[] = [];
			const input = mount({ mask, 'on:keyup': (event: KeyboardEvent) => void keys.push(event.key) });
			input.focus();
			await userEvent.keyboard('{ArrowDown}');
			expect(keys).toEqual(['ArrowDown']);
		}
	});

	it('lets a keydown handler prevent the default so the key does not edit the field', async () => {
		const input = mount({ 'on:keydown': (event: KeyboardEvent) => event.preventDefault() });
		input.focus();
		await userEvent.keyboard('a');
		expect(input.value).toBe('');
	});
});
