/** One message in the conversation. */
export type ChatMessage = { from: 'me' | 'them'; text: string };

/** Older messages, oldest first, that "Load earlier messages" prepends in pages of `EARLIER_PAGE`. */
export const EARLIER: readonly ChatMessage[] = [
	{ from: 'them', text: 'Morning! The release branch is cut.' },
	{ from: 'me', text: 'Great. Anything blocking?' },
	{ from: 'them', text: 'One flaky test in the media suite.' },
	{ from: 'me', text: 'I will look at it after lunch.' },
	{ from: 'them', text: 'Thanks. The changelog is drafted too.' },
	{ from: 'me', text: 'Send it over when you can.' },
];

export const EARLIER_PAGE = 3;

/** The incoming messages, used in turn and streamed in a word at a time. */
export const INCOMING: readonly string[] = [
	'The build finished and every check is green.',
	'I tagged the release candidate, so the preview deploy is running now.',
	'Docs are live on the preview URL if you want to read them before we publish.',
	'Two people approved the version bump.',
];

/** How long each streamed word waits, in ms. */
export const WORD_DELAY = 40;
