import type { RuiSidebarMatchMode } from './sidebar.script';

export const MENU_LINK_SELECTOR = '[data-ref="menu-button"]';

const ACTIVE_CLASS = 'rui-sidebar__menu-button--active';

function isLinkActive(link: HTMLAnchorElement, path: string, mode: RuiSidebarMatchMode): boolean {
	return path === link.pathname || (mode === 'prefix' && path.startsWith(`${link.pathname}/`));
}

/** Marks the menu links in `sidebar` that match the current URL, and returns the first of them. */
export function markActiveLinks(sidebar: HTMLElement, mode: RuiSidebarMatchMode): HTMLAnchorElement | undefined {
	let first: HTMLAnchorElement | undefined;
	for (const link of sidebar.querySelectorAll<HTMLAnchorElement>(MENU_LINK_SELECTOR)) {
		const active = isLinkActive(link, window.location.pathname, mode);
		link.classList.toggle(ACTIVE_CLASS, active);
		if (active) {
			link.setAttribute('aria-current', 'page');
			first ??= link;
		} else {
			link.removeAttribute('aria-current');
		}
	}
	return first;
}
