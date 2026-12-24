import { Fragment, type JsxFragment, type JsxRenderable } from '../../src/index.ts';
import { jsx } from '../../src/jsx-runtime.ts';

declare const terms: { id: number; name: string; text: string }[];

export const keyed: JsxRenderable = (
	<dl>
		{terms.map((term) => (
			<Fragment key={term.id}>
				<dt>{term.name}</dt>
				<dd>{term.text}</dd>
			</Fragment>
		))}
	</dl>
);
export const several = (
	<Fragment>
		Text {1} {null} {terms.length > 0 && <b>Bold</b>}
		{terms.map(({ name }) => name)}
	</Fragment>
);
export const empty = <Fragment key="none" />;

// It is a symbol at runtime, and a direct call takes it like any other type.
export const marker: symbol = Fragment;
export const typed: JsxFragment = Fragment;
export const direct = jsx(Fragment, { children: 'Text' }, 'key');
export const short = <>{() => 'Text'}</>;
export const unchecked = jsx(Fragment, { children: () => 'Text' });

// @ts-expect-error a fragment has no element to put attributes on
export const attribute = <Fragment class="note">Text</Fragment>;

// @ts-expect-error a key is a string or a number
export const objectKey = <Fragment key={{}}>Text</Fragment>;
