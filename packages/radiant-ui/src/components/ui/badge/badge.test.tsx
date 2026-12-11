import { createRoot } from '@ecopages/jsx';
import { afterEach, describe, expect, it } from 'vitest';
import '../../../styles/radiant-ui.css';
import { RuiBadge, type RuiBadgeVariant } from './badge';
import './badge.css';

type StatusVariant = Extract<RuiBadgeVariant, 'info' | 'success' | 'warning'>;

function colors(element: Element): string {
	const style = getComputedStyle(element);
	return `${style.backgroundColor} on ${style.color}`;
}

/** Colors of a badge and of a probe painted straight from the status container roles, in one color scheme. */
function mount(variant: StatusVariant, scheme: 'light' | 'dark') {
	const container = document.createElement('div');
	container.style.colorScheme = scheme;
	document.body.append(container);
	createRoot(container).render(
		<>
			<RuiBadge variant={variant}>Status</RuiBadge>
			<i style={`background-color: var(--${variant}-container); color: var(--on-${variant}-container);`} />
		</>,
	);
	return {
		badge: colors(container.querySelector('.rui-badge')!),
		roles: colors(container.querySelector('i')!),
	};
}

describe('RuiBadge status variants', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	for (const variant of ['info', 'success', 'warning'] as const) {
		for (const scheme of ['light', 'dark'] as const) {
			it(`paints ${variant} with the ${variant} container roles in ${scheme}`, () => {
				const { badge, roles } = mount(variant, scheme);
				expect(badge).toBe(roles);
			});
		}
	}

	it('gives each status its own colors', () => {
		const painted = new Set(
			(['info', 'success', 'warning'] as const).map((variant) => mount(variant, 'light').badge),
		);
		expect(painted.size).toBe(3);
	});
});
