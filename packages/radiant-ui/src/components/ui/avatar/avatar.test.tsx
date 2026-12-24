import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import './avatar.css';
import { RuiAvatar } from './avatar';

const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

describe('RuiAvatar', () => {
	afterEach(() => document.body.replaceChildren());

	function render(view: Parameters<ReturnType<typeof createRoot>['render']>[0]) {
		const container = document.createElement('div');
		container.style.setProperty('--space-10', '40px');
		document.body.append(container);
		createRoot(container).render(view);
		return container.querySelector<HTMLElement>('.rui-avatar')!;
	}

	it('keeps the initials behind an image that fails, under one accessible name', async () => {
		const avatar = render(<RuiAvatar src="data:image/png;base64,broken" alt="Jane Doe" />);
		const image = avatar.querySelector('img')!;
		await new Promise((resolve) => image.addEventListener('error', resolve, { once: true }));

		expect(avatar.querySelector('.rui-avatar__fallback')!.textContent).toBe('JD');
		expect(image.alt).toBe('');
		expect(avatar.getAttribute('role')).toBe('img');
		expect(avatar.getAttribute('aria-label')).toBe('Jane Doe');
	});

	it('covers the fallback with an image the caller made, whatever its shape', () => {
		const avatar = render(<RuiAvatar image={<img src={PIXEL} width={90} height={30} alt="" />} alt="Jane Doe" />);

		expect(avatar.querySelector('img')!.getBoundingClientRect()).toEqual(avatar.getBoundingClientRect());
	});

	it('looks the same with an image that fails as with none', async () => {
		const picture = async (view: Parameters<typeof render>[0]) => {
			const avatar = render(view);
			const image = avatar.querySelector('img');
			if (image && !image.complete) {
				await new Promise((resolve) => image.addEventListener('error', resolve, { once: true }));
			}
			const pixels = await page.screenshot({ element: avatar, save: false });
			document.body.replaceChildren();
			return pixels;
		};
		const broken = 'data:image/png;base64,broken';
		const none = await picture(<RuiAvatar alt="Jane Doe" />);

		expect(none.length).toBeGreaterThan(100);
		expect(await picture(<RuiAvatar alt="John Smith" />)).not.toBe(none);
		expect(await picture(<RuiAvatar src={broken} alt="Jane Doe" />)).toBe(none);
		expect(
			await picture(<RuiAvatar image={<img src={broken} width={90} height={30} alt="" />} alt="Jane Doe" />),
		).toBe(none);
	});

	it('stays silent when the image has no name of its own', () => {
		const avatar = render(<RuiAvatar src={PIXEL} fallback="JD" />);

		expect(avatar.hasAttribute('role')).toBe(false);
		expect(avatar.hasAttribute('aria-label')).toBe(false);
	});
});
