import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { expect, it } from 'vitest';
import { RuiComposer } from '../composer';
import { RuiForm } from '../form';
import { RuiAttachmentInput, RuiAttachmentList } from './index';

it('renders a file input that works without the script, and an empty list', () => {
	const html = renderToString(
		<>
			<RuiAttachmentInput label="Add files" name="files" multiple accept="image/*" />
			<RuiAttachmentList />
		</>,
	);
	const input = html.match(/<input[^>]*>/)![0];
	for (const attribute of ['type="file"', 'name="files"', 'multiple', 'accept="image/*"', 'aria-label="Add files"']) {
		expect(input).toContain(attribute);
	}
	expect(input).not.toContain('hidden');
	expect(html).toMatch(/<ul[^>]*data-ref="list"[^>]*><\/ul>/);
});

it('lets a form send files without the script', () => {
	const enctype = 'multipart/form-data';
	const form = /<form[^>]*enctype="multipart\/form-data"/;
	expect(renderToString(<RuiComposer label="Message" enctype={enctype} />)).toMatch(form);
	expect(renderToString(<RuiForm enctype={enctype}>{null}</RuiForm>)).toMatch(form);
});
