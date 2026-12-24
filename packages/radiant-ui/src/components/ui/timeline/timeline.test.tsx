import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import './timeline.css';
import { RuiTimeline, RuiTimelineContent, RuiTimelineItem, RuiTimelineTime } from './timeline';

describe('RuiTimeline', () => {
	afterEach(() => document.body.replaceChildren());

	it('lines up the dots with the markers that have content', () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiTimeline>
				<RuiTimelineItem marker={<svg viewBox="0 0 16 16" />}>
					<RuiTimelineContent>Opened</RuiTimelineContent>
				</RuiTimelineItem>
				<RuiTimelineItem>
					<RuiTimelineTime dateTime="2026-03-14">14 March</RuiTimelineTime>
				</RuiTimelineItem>
			</RuiTimeline>,
		);
		const middle = (element: Element) => {
			const { left, width } = element.getBoundingClientRect();
			return left + width / 2;
		};
		const [icon, dot] = container.querySelectorAll('.rui-timeline__marker');
		const [first, second] = container.querySelectorAll('.rui-timeline__body');

		expect(middle(dot)).toBeCloseTo(middle(icon), 0);
		expect(second.getBoundingClientRect().left).toBe(first.getBoundingClientRect().left);
		expect(container.querySelector('time')!.dateTime).toBe('2026-03-14');
	});
});
