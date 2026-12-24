import type { JsxElementProps, JsxRenderable } from '@ecopages/jsx';

/** The level of a block's title, chosen by the page the block is on. */
export type RbTitleLevel = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p';

export type RbAlign = 'start' | 'center';

/** Native props of a block's root element. The content comes from the block's own props. */
export type RbRootProps<Root extends HTMLElement = HTMLElement> = Omit<JsxElementProps<Root>, 'children' | 'title'>;

/** The heading most blocks open with. Every part is optional but the title. */
export type RbIntroProps = {
	title: JsxRenderable;
	/** Level of the title. */
	titleAs?: RbTitleLevel;
	/** A few words above the title. */
	eyebrow?: JsxRenderable;
	/** Text under the title. */
	description?: JsxRenderable;
	/** Side the text and actions line up on. Default: `start`. */
	align?: RbAlign;
};

/** Native props of one part of a block, its content included. */
export type RbPartProps<Part extends HTMLElement = HTMLElement> = Omit<JsxElementProps<Part>, 'title'>;

/**
 * Native props of a block's intro part, which go to its `RuiHeading`, beside the words of the intro.
 *
 * @remarks
 * To put the words in another order, or to add to them, write a `RuiHeading` with its parts in place of the intro.
 */
export type RbIntroPartProps = Partial<RbIntroProps> &
	Omit<RbPartProps<HTMLDivElement>, 'align' | 'children'> & {
		/** `id` of the title, for `aria-labelledby` on the block. */
		titleId?: string;
	};

/** A link of a list. Other attributes go to its `<a>`. */
export type RbLink = Omit<JsxElementProps<HTMLAnchorElement>, 'children' | 'href'> & {
	href: string;
	label: JsxRenderable;
	rel?: string;
	target?: string;
	/** The page the reader is on. */
	current?: boolean;
};
