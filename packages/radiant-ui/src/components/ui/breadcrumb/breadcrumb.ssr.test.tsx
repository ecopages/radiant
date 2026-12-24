import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import {
	RuiBreadcrumbItem,
	RuiBreadcrumbList,
	RuiBreadcrumbNav,
	RuiBreadcrumbPage,
	RuiBreadcrumbSeparator,
} from './breadcrumb-parts';

describe('RuiBreadcrumbNav SSR', () => {
	it('draws a named trail with no custom element', () => {
		const html = renderToString(
			<RuiBreadcrumbNav label="You are here" separator=">" class="own" id="trail">
				<RuiBreadcrumbList>
					<RuiBreadcrumbSeparator />
					<RuiBreadcrumbItem>
						<RuiBreadcrumbPage>Here</RuiBreadcrumbPage>
					</RuiBreadcrumbItem>
				</RuiBreadcrumbList>
			</RuiBreadcrumbNav>,
		);

		expect(html).not.toContain('<rui-');
		expect(html).toMatch(/^<nav[^>]*class="rui-breadcrumb own"/);
		expect(html).toMatch(/^<nav[^>]*id="trail"/);
		expect(html).toMatch(/^<nav[^>]*aria-label="You are here"/);
		expect(html).toContain('--rui-breadcrumb-separator');
		expect(html).toMatch(/aria-current="page"[^>]*>Here</);
	});

	it('names the trail and keeps a style written as text', () => {
		const html = renderToString(<RuiBreadcrumbNav style="color: red" />);

		expect(html).toContain('aria-label="Breadcrumb"');
		expect(html).toContain('--rui-breadcrumb-separator');
		expect(html).toContain('color: red');
	});
});
