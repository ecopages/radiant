/** @jsxImportSource @ecopages/jsx */
import { createRoot, Loading, type JsxRenderable } from '@ecopages/jsx';
import { renderToStream, renderToString, renderToStringAsync } from '@ecopages/jsx/server';

const Reviews = async ({ id }: { id: string }) => <p>{id}</p>;

const view: JsxRenderable = (
	<Loading fallback={<p>Loading</p>} error="failed">
		<Reviews id="42" />
	</Loading>
);

void renderToStringAsync(() => view);
void renderToStringAsync(() => Reviews({ id: '42' }));
void renderToStream(() => <Reviews id="42" />, { idPrefix: 'a-', onError: (_error, id: string) => id });

// @ts-expect-error -- props of an async component are checked
void (<Reviews />);

// @ts-expect-error -- a boundary needs a fallback
void (<Loading>text</Loading>);

// @ts-expect-error -- a view is a function, so its components run inside the render
void renderToStream(<Reviews id="42" />);

// @ts-expect-error -- the synchronous render takes no promise
void renderToString(Reviews({ id: '42' }));

// @ts-expect-error -- nor does the browser
createRoot(document.body).render(Reviews({ id: '42' }));
