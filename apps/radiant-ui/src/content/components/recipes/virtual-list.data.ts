/** How many lines the log has. */
export const LINE_COUNT = 10_000;

/** The height in px of a one-line row, which the virtualizer assumes until a row is measured. */
export const LINE_ESTIMATE = 32;

const STEPS = [
	'resolved dependencies',
	'compiled 48 modules',
	'type-checked the workspace',
	'bundled the client entry',
	'ran 1,204 tests, all passing, across the controllers, helpers and components suites in Chromium, Firefox and WebKit',
	'wrote the server bundle',
	'copied static assets',
];

/** The text of line `index`. One line in seven is long enough to wrap, so the rows differ in height. */
export function lineText(index: number): string {
	return `Line ${index + 1}: ${STEPS[index % STEPS.length]}`;
}
