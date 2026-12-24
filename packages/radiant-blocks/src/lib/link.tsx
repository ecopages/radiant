import type { RbLink } from './block-props';

/** The `<a>` of a link, which tells a screen reader when it leads to the page it is on. */
export function Link({ label, current, ...props }: RbLink) {
	return (
		<a {...props} aria-current={current ? 'page' : undefined}>
			{label}
		</a>
	);
}
