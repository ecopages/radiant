import { describe, expect, it } from 'vitest';
import { acceptFiles, matchesAccept, type AcceptFilesOptions } from './accept-files';

const file = (name: string, type = '', size = 1) => new File(['x'.repeat(size)], name, { type, lastModified: 1 });
const anything: AcceptFilesOptions = { accept: '', multiple: true, maxSize: 0, maxFiles: 0 };

describe('matchesAccept', () => {
	it.each([
		['', 'a.exe', '', true],
		['.pdf, .TXT', 'notes.txt', '', true],
		['image/*', 'a.png', 'image/png', true],
		['image/*', 'a.pdf', 'application/pdf', false],
		['application/pdf', 'a.pdf', 'application/pdf', true],
		['.pdf', 'pdf', '', false],
	])('accept "%s" and %s of type "%s": %s', (accept, name, type, expected) => {
		expect(matchesAccept(file(name, type), accept)).toBe(expected);
	});
});

describe('acceptFiles', () => {
	it('adds to the selection without repeating a file', () => {
		const first = file('a.txt');
		const { files } = acceptFiles([first], [file('a.txt'), file('b.txt')], anything);
		expect(files.map(({ name }) => name)).toEqual(['a.txt', 'b.txt']);
		expect(files[0]).toBe(first);
	});

	it('says why each refused file was refused', () => {
		const { files, rejected } = acceptFiles(
			[],
			[file('a.exe'), file('big.txt', '', 20), file('b.txt'), file('c.txt')],
			{ ...anything, accept: '.txt', maxSize: 10, maxFiles: 1 },
		);
		expect(files.map(({ name }) => name)).toEqual(['b.txt']);
		expect(rejected.map(({ file: { name }, reason }) => [name, reason])).toEqual([
			['a.exe', 'type'],
			['big.txt', 'size'],
			['c.txt', 'count'],
		]);
	});

	it('replaces a single file, and keeps it when the new one is refused', () => {
		const single = { ...anything, multiple: false, accept: '.txt' };
		const current = [file('a.txt')];
		expect(acceptFiles(current, [file('b.txt')], single).files[0].name).toBe('b.txt');
		expect(acceptFiles(current, [file('b.exe')], single).files).toEqual(current);
	});
});
