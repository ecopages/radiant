import { describe, expect, it } from 'vitest';
import { createRoot } from '@ecopages/jsx';
import { highlightText, splitHighlight } from './highlight';

const marked = (text: string, query: string) =>
	splitHighlight(text, query)
		.filter((segment) => segment.match)
		.map((segment) => segment.text);

describe('splitHighlight', () => {
	it('returns the whole text unmarked for an empty query, a query with no token or no match', () => {
		expect(splitHighlight('Dialog', '')).toEqual([{ text: 'Dialog', match: false }]);
		expect(splitHighlight('Dialog', ' -- ')).toEqual([{ text: 'Dialog', match: false }]);
		expect(splitHighlight('Dialog', 'xyz')).toEqual([{ text: 'Dialog', match: false }]);
		expect(splitHighlight('', 'a')).toEqual([{ text: '', match: false }]);
	});

	it('marks only the matched characters, keeping the original case', () => {
		expect(splitHighlight('Configuration guide', 'CONF')).toEqual([
			{ text: 'Conf', match: true },
			{ text: 'iguration guide', match: false },
		]);
	});

	it('marks a token at the start of any word and not inside one', () => {
		expect(marked('Popover for dialogs', 'o')).toEqual([]);
		expect(marked('Open the old door', 'o')).toEqual(['O', 'o']);
	});

	it('marks every token of the query and prefers the longer token', () => {
		expect(marked('Date range picker', 'range date')).toEqual(['Date', 'range']);
		expect(marked('Dialog', 'd dialog')).toEqual(['Dialog']);
	});

	it('tokenizes on anything that is not a Unicode letter or number', () => {
		expect(marked('Rendez-vous café', 'café')).toEqual(['café']);
		expect(marked('東京タワー 東', '東')).toEqual(['東', '東']);
		expect(marked('البحث سريع', 'سر')).toEqual(['سر']);
		expect(marked('Chapter 12: setup', '12')).toEqual(['12']);
	});

	it('treats regular expression characters in the query as text', () => {
		expect(marked('C++ (guide) [draft]', 'c++ (guide')).toEqual(['C', 'guide']);
		expect(marked('a.b a_b', '.*')).toEqual([]);
	});

	it('is a lossless split: the segments join back into the text', () => {
		const text = 'Date range picker, date field';
		expect(
			splitHighlight(text, 'date')
				.map((segment) => segment.text)
				.join(''),
		).toBe(text);
	});
});

describe('highlightText', () => {
	it('renders a mark around each match and plain text elsewhere', () => {
		const host = document.createElement('p');
		document.body.append(host);
		try {
			createRoot(host).render(<>{highlightText('Date range', 'ra')}</>);

			expect(host.innerHTML).toContain('<mark>ra</mark>');
			expect(host.textContent).toBe('Date range');
			expect(host.querySelectorAll('mark')).toHaveLength(1);
		} finally {
			host.remove();
		}
	});
});
