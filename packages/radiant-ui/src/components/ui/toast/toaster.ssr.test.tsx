import '@ecopages/radiant/server/install-ssr-runtime';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { renderToString } from '@ecopages/jsx/server';
import { expect, it, vi } from 'vitest';
import { keepAboveModals } from '../../../controllers/top-layer';
import { RuiToaster } from './index';

vi.mock('../../../controllers/top-layer', { spy: true });

it('renders on the server without holding on to the toaster', () => {
	const html = withRadiantServerCustomElementRenderBridge(() =>
		renderToString(<RuiToaster closeButton position="top-center" />),
	);

	expect(html).toContain('data-y-position="top"');
	expect(keepAboveModals).not.toHaveBeenCalled();
});
