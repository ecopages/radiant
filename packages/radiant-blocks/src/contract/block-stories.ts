import type { JsxRenderable } from '@ecopages/jsx';

type StoryModule = {
	default: {
		title: string;
		component: (props: Record<string, unknown>) => JsxRenderable;
		args?: Record<string, unknown>;
		argTypes?: Record<string, unknown>;
	};
} & Record<string, { args?: Record<string, unknown> }>;

export type BlockCase = {
	block: string;
	name: string;
	/** The block takes an `align` prop. */
	alignable: boolean;
	render: (args?: Record<string, unknown>) => JsxRenderable;
};

const modules = import.meta.glob<StoryModule>('../blocks/*/*.stories.tsx', { eager: true });

/** The names of the block folders that have stories. */
export const blockNames = Object.keys(modules).map((file) => file.split('/').at(-2)!);

/** Every story of every block, as something to render: a block's stories are the cases its contract is tested on. */
export const blockCases: BlockCase[] = Object.entries(modules).flatMap(([file, { default: meta, ...stories }]) =>
	Object.entries(stories).map(([name, story]) => ({
		block: file.split('/').at(-2)!,
		name,
		/** A composed story sets `align` on each part, so turning the root alone proves nothing. */
		alignable: meta.argTypes !== undefined && 'align' in meta.argTypes && !story.args?.children,
		render: (args) => meta.component({ ...meta.args, ...story.args, ...args }),
	})),
);
