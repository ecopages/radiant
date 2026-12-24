import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiTimeline, RuiTimelineItem, RuiTimelineTime, RuiTimelineTitle } from './timeline';

describe('RuiTimeline SSR', () => {
	it('renders an ordered list with times and headings, and no custom element', () => {
		const html = renderToString(
			<RuiTimeline reversed>
				<RuiTimelineItem>
					<RuiTimelineTime dateTime="2026-03">March 2026</RuiTimelineTime>
					<RuiTimelineTitle as="h2">Moved to Rome</RuiTimelineTitle>
				</RuiTimelineItem>
			</RuiTimeline>,
		);

		expect(html).toMatch(/^<ol[^>]*reversed/);
		expect(html).toMatch(/<time[^>]*datetime="2026-03"/);
		expect(html).toMatch(/<h2[^>]*>Moved to Rome<\/h2>/);
		expect(html).not.toContain('<rui-');
	});
});
