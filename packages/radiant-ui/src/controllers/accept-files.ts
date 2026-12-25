/** Why a file was not taken. */
export type RuiFileRejectionReason = 'type' | 'size' | 'count';

export type RuiFileRejection = { file: File; reason: RuiFileRejectionReason };

export type AcceptFilesOptions = {
	/** The `accept` attribute of a file input. */
	accept: string;
	multiple: boolean;
	/** Largest size in bytes; `0` for no limit. */
	maxSize: number;
	/** Most files; `0` for no limit. */
	maxFiles: number;
};

/**
 * Whether a file matches an `accept` list of extensions, types and type groups.
 *
 * @remarks Browsers apply `accept` to their dialog, where the user can still turn it off, and not to a drop.
 */
export function matchesAccept(file: File, accept: string): boolean {
	const tokens = accept
		.split(',')
		.map((token) => token.trim().toLowerCase())
		.filter(Boolean);
	const name = file.name.toLowerCase();
	const type = file.type.toLowerCase();
	return (
		tokens.length === 0 ||
		tokens.some((token) => {
			if (token.startsWith('.')) return name.endsWith(token);
			return token.endsWith('/*') ? type.startsWith(token.slice(0, -1)) : type === token;
		})
	);
}

function isSameFile(a: File, b: File): boolean {
	return a === b || (a.name === b.name && a.size === b.size && a.lastModified === b.lastModified);
}

/** The selection after the user picks or drops `incoming`: added to `current` with `multiple`, else in its place. */
export function acceptFiles(
	current: readonly File[],
	incoming: readonly File[],
	{ accept, multiple, maxSize, maxFiles }: AcceptFilesOptions,
): { files: File[]; rejected: RuiFileRejection[] } {
	const files = multiple ? [...current] : [];
	const rejected: RuiFileRejection[] = [];
	const limit = multiple ? maxFiles || Number.POSITIVE_INFINITY : 1;

	for (const file of incoming) {
		if (files.some((other) => isSameFile(other, file))) continue;
		if (!matchesAccept(file, accept)) rejected.push({ file, reason: 'type' });
		else if (maxSize > 0 && file.size > maxSize) rejected.push({ file, reason: 'size' });
		else if (files.length >= limit) rejected.push({ file, reason: 'count' });
		else files.push(file);
	}

	return { files: files.length === 0 && !multiple ? [...current] : files, rejected };
}
