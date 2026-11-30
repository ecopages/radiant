import { describe, expect, it } from 'vitest';
import { applyMaskEdit } from './mask-edit';

describe('applyMaskEdit with an existing display', () => {
	it.each([
		{ mask: '+{34}(00', value: '+34(12', start: 2, end: 2, typed: 'x', shown: '+34(12', caret: 4 },
		{ mask: '+{34}(00', value: '+34(12', start: 1, end: 2, typed: 'x', shown: '+34(12', caret: 4 },
		{ mask: '+{34}(000', value: '+34(7', start: 2, end: 2, typed: '0', shown: '+34(07', caret: 5 },
		{ mask: '+{34}(000', value: '+34(12', start: 1, end: 3, typed: '5', shown: '+34(512', caret: 5 },
		{ mask: '{AB}-00', value: 'AB-1', start: 1, end: 1, typed: '5', shown: 'AB-51', caret: 4 },
		{ mask: '{AB}-00', value: 'AB', start: 1, end: 1, typed: '5', shown: 'AB-5', caret: 4 },
	])(
		'reads $typed typed at $start-$end inside the fixed text of $value as typed after it',
		({ mask, value, start, end, typed, shown, caret }) => {
			expect(
				applyMaskEdit(
					{
						raw: `${value.slice(0, start)}${typed}${value.slice(end)}`,
						caret: start + typed.length,
						insertion: true,
						before: { value, start, end },
					},
					mask,
				),
			).toEqual({ value: shown, caret });
		},
	);

	it.each([
		{ start: 4, end: 5, shown: 'AB-1', caret: 4 },
		{ start: 3, end: 4, shown: 'AB-2', caret: 3 },
		{ start: 0, end: 4, shown: 'AB-2', caret: 3 },
		{ start: 1, end: 4, shown: 'AB-2', caret: 3 },
	])('keeps digits after the fixed text when deleting offsets $start to $end', ({ start, end, shown, caret }) => {
		const previous = 'AB-12';
		expect(
			applyMaskEdit(
				{
					raw: `${previous.slice(0, start)}${previous.slice(end)}`,
					caret: start,
					deletion: { direction: 'forward', previous },
					before: { value: previous, start, end },
				},
				'[0]{AB}-00',
			),
		).toEqual({ value: shown, caret });
	});

	it('keeps generated literals out of the slots after an insertion', () => {
		expect(
			applyMaskEdit(
				{ raw: 'AXB-CD', caret: 2, insertion: true, before: { value: 'AB-CD', start: 1, end: 1 } },
				'**-**',
			),
		).toEqual({ value: 'AX-BC', caret: 2 });
	});

	it('keeps all slot characters when Delete selects only a literal', () => {
		expect(
			applyMaskEdit(
				{
					raw: '1234',
					caret: 2,
					deletion: { direction: 'forward', previous: '12/34' },
					before: { value: '12/34', start: 2, end: 3 },
				},
				'00/00',
			),
		).toEqual({ value: '12/34', caret: 2 });
	});

	it('deletes the next slot after an astral literal using DOM offsets', () => {
		expect(
			applyMaskEdit({ raw: '1🟢3', caret: 3, deletion: { direction: 'forward', previous: '1🟢23' } }, '0🟢00'),
		).toEqual({ value: '1🟢3', caret: 1 });
	});
});

describe('applyMaskEdit deleting part of an astral slot character', () => {
	it('removes the whole character when the range covers one of its halves', () => {
		expect(
			applyMaskEdit(
				{
					raw: 'a\uD83D-bc',
					caret: 2,
					deletion: { direction: 'backward', previous: 'a😀-bc' },
					before: { value: 'a😀-bc', start: 2, end: 3 },
				},
				'**-**',
			),
		).toEqual({ value: 'ab-c', caret: 1 });
	});
});

describe('applyMaskEdit typing the fixed text of a prefix', () => {
	it('leaves an empty field empty when only its leading literal is typed', () => {
		expect(applyMaskEdit({ raw: '(', caret: 1, insertion: true }, '(000) 000-0000')).toEqual({
			value: '',
			caret: 0,
		});
	});

	it.each([
		{ mask: '+{7} 000', typed: '7', shown: '+7' },
		{ mask: '+{7} 000', typed: '+', shown: '' },
		{ mask: '{AB}-00', typed: 'A', shown: 'A' },
	])('shows $shown for $typed typed into an empty $mask', ({ mask, typed, shown }) => {
		expect(applyMaskEdit({ raw: typed, caret: typed.length, insertion: true }, mask)).toEqual({
			value: shown,
			caret: shown.length,
		});
	});

	it('keeps reading after the prefix it showed', () => {
		expect(applyMaskEdit({ raw: '+71', caret: 3, insertion: true }, '+{7} 000')).toEqual({
			value: '+7 1',
			caret: '+7 1'.length,
		});
		expect(applyMaskEdit({ raw: 'AB1', caret: 3, insertion: true }, '{AB}-00')).toEqual({
			value: 'AB-1',
			caret: 'AB-1'.length,
		});
	});

	it.each([
		{ raw: 'AB', shown: 'AB' },
		{ raw: 'A1', shown: 'AB-1' },
	])('continues a partial fixed prefix with $raw', ({ raw, shown }) => {
		expect(
			applyMaskEdit({ raw, caret: 2, insertion: true, before: { value: 'A', start: 1, end: 1 } }, '{AB}-00'),
		).toEqual({ value: shown, caret: shown.length });
	});

	it('reads a slot digit equal to the prefix character as a digit after the prefix', () => {
		expect(applyMaskEdit({ raw: '+77', caret: 3, insertion: true }, '+{7} 000')).toEqual({
			value: '+7 7',
			caret: '+7 7'.length,
		});
		expect(applyMaskEdit({ raw: '+7 777', caret: 6, insertion: true }, '+{7} 000')).toEqual({
			value: '+7 777',
			caret: '+7 777'.length,
		});
	});

	it('does not show a prefix for a character that is neither the prefix nor a slot character', () => {
		expect(applyMaskEdit({ raw: 'x', caret: 1, insertion: true }, '+{7} 000')).toEqual({ value: '', caret: 0 });
	});

	it('does not put a prefix back after a deletion, so Backspace clears the field', () => {
		let value = '+7 123';
		const steps: string[] = [];
		while (value) {
			const raw = value.slice(0, -1);
			const result = applyMaskEdit(
				{ raw, caret: raw.length, deletion: { direction: 'backward', previous: value } },
				'+{7} 000',
			);
			steps.push(result.value);
			expect(result.value.length).toBeLessThan(value.length);
			value = result.value;
		}
		expect(steps.at(-1)).toBe('');
		expect(steps).toContain('+7 1');
	});

	it('clears the field from the shown prefix on Backspace', () => {
		expect(
			applyMaskEdit({ raw: '+', caret: 1, deletion: { direction: 'backward', previous: '+7' } }, '+{7} 000'),
		).toEqual({ value: '', caret: 0 });
		expect(
			applyMaskEdit({ raw: 'A', caret: 1, deletion: { direction: 'backward', previous: 'AB' } }, '{AB}-00'),
		).toEqual({ value: '', caret: 0 });
	});

	it.each([
		{ raw: '+7 123', shown: '+7 123' },
		{ raw: '7 123', shown: '+7 123' },
		{ raw: '123', shown: '+7 123' },
		{ raw: '+7123', shown: '+7 123' },
	])('formats a pasted $raw as $shown', ({ raw, shown }) => {
		expect(applyMaskEdit({ raw, caret: raw.length, insertion: true }, '+{7} 000')).toEqual({
			value: shown,
			caret: shown.length,
		});
	});
});

describe('applyMaskEdit when a deletion changes nothing', () => {
	it('keeps the caret at the first editable position for a Backspace over a literal with no slot before it', () => {
		expect(
			applyMaskEdit(
				{ raw: '+79', caret: 2, deletion: { direction: 'backward', previous: '+7(9' } },
				'+{7}(000)000-00-00',
			),
		).toEqual({ value: '+7(9', caret: 3 });
	});

	it('keeps the caret at the first editable position for a Backspace over the fixed text', () => {
		expect(
			applyMaskEdit(
				{ raw: '+(9', caret: 1, deletion: { direction: 'backward', previous: '+7(9' } },
				'+{7}(000)000-00-00',
			),
		).toEqual({ value: '+7(9', caret: 3 });
	});
});

describe('applyMaskEdit Backspace inside a fixed prefix', () => {
	const spanish = '+{34}(00';

	it('does not turn an undeleted prefix digit into a slot digit', () => {
		expect(
			applyMaskEdit({ raw: '+3(1', caret: 2, deletion: { direction: 'backward', previous: '+34(1' } }, spanish),
		).toEqual({ value: '+34(1', caret: 4 });
	});

	it.each([1, 2, 3])('leaves the value alone for a Backspace at caret %i of the prefix', (caret) => {
		const previous = '+34(1';
		const raw = `${previous.slice(0, caret - 1)}${previous.slice(caret)}`;
		expect(
			applyMaskEdit({ raw, caret: caret - 1, deletion: { direction: 'backward', previous } }, spanish),
		).toEqual({ value: previous, caret: 4 });
	});

	it('removes only the slot characters of a selection that spans the prefix and a slot', () => {
		expect(
			applyMaskEdit({ raw: '+3', caret: 2, deletion: { direction: 'backward', previous: '+34(12' } }, spanish),
		).toEqual({ value: '', caret: 0 });
		expect(
			applyMaskEdit({ raw: '+34(2', caret: 4, deletion: { direction: 'backward', previous: '+34(12' } }, spanish),
		).toEqual({ value: '+34(2', caret: 4 });
	});
});

describe('applyMaskEdit inserting where an optional section meets a later token', () => {
	it('closes an empty optional section on Backspace over its separator', () => {
		expect(
			applyMaskEdit({ raw: '123', caret: 3, deletion: { direction: 'backward', previous: '123-' } }, '000[-00]'),
		).toEqual({ value: '123', caret: 3 });
	});

	it.each([
		{ previous: '123-4', start: 3, end: 5, shown: '123' },
		{ previous: '123-45', start: 3, end: 6, shown: '123' },
		{ previous: '123-45', start: 3, end: 5, shown: '123-5' },
	])(
		'deletes the separator a selection covers from $previous when it empties the section',
		({ previous, start, end, shown }) => {
			expect(
				applyMaskEdit(
					{
						raw: `${previous.slice(0, start)}${previous.slice(end)}`,
						caret: start,
						deletion: { direction: 'backward', previous },
						before: { value: previous, start, end },
					},
					'000[-00]',
				),
			).toEqual({ value: shown, caret: 3 });
		},
	);

	it('drops a character an optional slot would take from the end of a full value', () => {
		expect(applyMaskEdit({ raw: '12a', caret: 3, insertion: true }, '0[a]0')).toEqual({ value: '12', caret: 2 });
	});

	it('reads fixed text after an optional slot as the fixed text', () => {
		expect(applyMaskEdit({ raw: 'AB1', caret: 3, insertion: true }, '[0]{AB}-00')).toEqual({
			value: 'AB-1',
			caret: 4,
		});
		expect(applyMaskEdit({ raw: '1AB1', caret: 4, insertion: true }, '[0]{AB}-00')).toEqual({
			value: '1AB-1',
			caret: 5,
		});
	});

	it('ends a partial fixed prefix at the character that does not continue it', () => {
		expect(applyMaskEdit({ raw: '1-9', caret: 3, insertion: true }, '{17}-00')).toEqual({
			value: '17-9',
			caret: 4,
		});
	});

	it('shows a fixed prefix inside an optional section', () => {
		expect(applyMaskEdit({ raw: '7', caret: 1, insertion: true }, '[{7}]00')).toEqual({ value: '7', caret: 1 });
		expect(applyMaskEdit({ raw: '71', caret: 2, insertion: true }, '[{7}]00')).toEqual({ value: '71', caret: 2 });
	});
});

describe('applyMaskEdit with an assigned value that has a foreign separator', () => {
	const run = (previous: string, start: number, end: number, direction: 'forward' | 'backward') =>
		applyMaskEdit(
			{
				raw: `${previous.slice(0, start)}${previous.slice(end)}`,
				caret: start,
				deletion: { direction, previous },
				before: { value: previous, start, end },
			},
			'00/00',
		);

	it.each(['forward', 'backward'] as const)(
		'keeps the digits after the separator when %s deletes the 2',
		(direction) => {
			expect(run('12-34', 1, 2, direction)).toEqual({ value: '13/4', caret: 1 });
		},
	);

	it.each([
		{ start: 0, end: 2, direction: 'forward' as const },
		{ start: 3, end: 4, direction: 'forward' as const },
		{ start: 4, end: 5, direction: 'backward' as const },
		{ start: 1, end: 4, direction: 'forward' as const },
	])('reads offsets $start to $end of 12-34 as it reads 12/34', ({ start, end, direction }) => {
		expect(run('12-34', start, end, direction)).toEqual(run('12/34', start, end, direction));
	});

	it('inserts before a foreign separator without losing the digits after it', () => {
		expect(
			applyMaskEdit(
				{ raw: '192-3', caret: 2, insertion: true, before: { value: '12-3', start: 1, end: 1 } },
				'00/00',
			),
		).toEqual({ value: '19/23', caret: 2 });
	});
});

describe('applyMaskEdit refusing an insertion inside fixed text', () => {
	it('puts the caret at the first slot after the fixed text when earlier slots are filled', () => {
		expect(
			applyMaskEdit(
				{ raw: '12AxB-34', caret: 5, insertion: true, before: { value: '12AB-34', start: 3, end: 3 } },
				'00{AB}-00',
			),
		).toEqual({ value: '12AB-34', caret: 5 });
	});
});

describe('applyMaskEdit typing part of optional fixed text', () => {
	it('shows only the typed characters of the partial match', () => {
		expect(
			applyMaskEdit(
				{ raw: '1A', caret: 2, insertion: true, before: { value: '1', start: 1, end: 1 } },
				'0[{AB}]00',
			),
		).toEqual({ value: '1A', caret: 2 });
	});

	it('shows the whole fixed text once it is typed', () => {
		expect(
			applyMaskEdit(
				{ raw: '1AB', caret: 3, insertion: true, before: { value: '1A', start: 2, end: 2 } },
				'0[{AB}]00',
			),
		).toEqual({ value: '1AB', caret: 3 });
	});
});

describe('applyMaskEdit selecting an empty optional section with a multi-literal separator', () => {
	it.each([
		{ direction: 'forward' as const, start: 3, end: 5 },
		{ direction: 'backward' as const, start: 3, end: 5 },
	])('clears the section when the $direction deletion covers both dashes', ({ direction, start, end }) => {
		expect(
			applyMaskEdit(
				{
					raw: '123',
					caret: start,
					deletion: { direction, previous: '123--' },
					before: { value: '123--', start, end },
				},
				'000[--00]',
			),
		).toEqual({ value: '123', caret: 3 });
	});
});

describe('applyMaskEdit Backspace over a separator of several literals', () => {
	it('closes the empty optional section from its last literal', () => {
		expect(
			applyMaskEdit(
				{ raw: '123-', caret: 4, deletion: { direction: 'backward', previous: '123--' } },
				'000[--00]',
			),
		).toEqual({ value: '123', caret: 3 });
	});
});

describe('applyMaskEdit completing partly typed optional fixed text', () => {
	it('keeps the typed part and reads the rest of the fixed text after a paste', () => {
		const mask = '0[{AB}]-00';
		const pasted = applyMaskEdit(
			{ raw: '1A', caret: 2, insertion: true, before: { value: '', start: 0, end: 0 } },
			mask,
		);
		expect(pasted).toEqual({ value: '1A', caret: 2 });
		expect(
			applyMaskEdit(
				{ raw: '1AB', caret: 3, insertion: true, before: { value: pasted.value, start: 2, end: 2 } },
				mask,
			),
		).toEqual({ value: '1AB-', caret: 4 });
	});
});

describe('applyMaskEdit deleting one of two adjacent optional separators', () => {
	it('keeps the separator of the preceding optional section', () => {
		expect(
			applyMaskEdit(
				{
					raw: '123--',
					caret: 5,
					deletion: { direction: 'forward', previous: '123--++' },
					before: { value: '123--++', start: 5, end: 7 },
				},
				'000[--00][++00]',
			),
		).toEqual({ value: '123--', caret: 5 });
	});

	it('still closes the section whose separator is deleted, and the ones after it', () => {
		expect(
			applyMaskEdit(
				{
					raw: '123++',
					caret: 3,
					deletion: { direction: 'forward', previous: '123--++' },
					before: { value: '123--++', start: 3, end: 5 },
				},
				'000[--00][++00]',
			),
		).toEqual({ value: '123', caret: 3 });
	});
});

describe('applyMaskEdit deleting a nested optional separator', () => {
	it('closes the nested section and keeps the literals of the section around it', () => {
		expect(
			applyMaskEdit(
				{
					raw: '123---',
					caret: 4,
					deletion: { direction: 'forward', previous: '123-++--' },
					before: { value: '123-++--', start: 4, end: 6 },
				},
				'000[-[++00]--00]',
			),
		).toEqual({ value: '123---', caret: 6 });
	});
});
