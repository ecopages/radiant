import { expect, it } from 'vitest';
import { formatFileSize } from './file-size';

it.each([
	[0, '0 bytes'],
	[999, '999 bytes'],
	[1000, '1 kB'],
	[1_540_000, '1.5 MB'],
	[3e15, '3,000 TB'],
])('formats %d bytes as %s', (bytes, expected) => {
	expect(formatFileSize(bytes, 'en')).toBe(expected);
});
