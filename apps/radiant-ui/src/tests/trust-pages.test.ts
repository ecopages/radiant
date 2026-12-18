import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import type { JsxRenderable } from '@ecopages/jsx';
import { describe, expect, test } from 'vitest';
import { docs } from '@/docs.config';
import { RADIANT_GITHUB, RADIANT_ISSUES } from '@/lib/docs/site-meta';
import about from '@/pages/about';
import contact from '@/pages/contact';
import privacy from '@/pages/privacy';

type RenderedPage = {
	(props: Record<string, never>): JsxRenderable;
	metadata: (context: { props: Record<string, never> }) => { title: string; description: string; url?: string };
};

const pages: Record<'about' | 'contact' | 'privacy', RenderedPage> = {
	about: about as unknown as RenderedPage,
	contact: contact as unknown as RenderedPage,
	privacy: privacy as unknown as RenderedPage,
};

function textOf(page: RenderedPage): string {
	return renderToString(page({}))
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

describe('site identity', () => {
	test('names the organization with its contact address and repository', () => {
		expect(docs.site.organization).toEqual({
			name: 'Radiant UI',
			url: '/',
			logo: '/favicon/apple-touch-icon.png',
			sameAs: [RADIANT_GITHUB],
		});
		expect(docs.site.organization).not.toHaveProperty('address');
		expect(docs.site.organization).not.toHaveProperty('telephone');
	});

	test('links the three trust pages, spelled as the Page URLs the build writes', () => {
		expect(docs.site.trust).toEqual({ about: '/about/', contact: '/contact/', privacy: '/privacy/' });
	});
});

describe.each(Object.entries(pages))('/%s', (name, page) => {
	test('is served at the path the footer links', () => {
		expect(page.metadata({ props: {} }).url).toBe(docs.site.trust?.[name as keyof typeof pages]);
	});

	test('has a heading and more than 500 characters of prose', () => {
		const html = renderToString(page({}));
		expect(html).toContain('<h1>');
		expect(textOf(page).length).toBeGreaterThan(500);
	});
});

test('the privacy page tells the truth about analytics and the contact page points to the issues', () => {
	expect(textOf(pages.privacy)).toContain('Umami');
	expect(textOf(pages.privacy)).toContain(RADIANT_ISSUES.replace('https://', ''));
	expect(textOf(pages.contact)).toContain(RADIANT_ISSUES.replace('https://', ''));
	expect(textOf(pages.contact)).toContain('github.com/ecopages/radiant/issues');
});
