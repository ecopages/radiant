import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { expect, it } from 'vitest';
import { views } from './hydrate-after-use.fixture';

it.each(Object.entries(views))('writes the server markup of %s for the browser test', async (name, view) => {
	const html = withRadiantServerCustomElementRenderBridge(() => renderToString(view(), { mode: 'hydrate' }));
	await expect(html).toMatchFileSnapshot(`./__snapshots__/hydrate-after-use/${name}.html`);
});
