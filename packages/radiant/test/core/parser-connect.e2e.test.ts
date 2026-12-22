import { afterEach, describe, expect, test } from 'vitest';
import type { ParsedFrame } from '../fixtures/parser-connect/hosts';

const HOSTS_URL = new URL('../fixtures/parser-connect/hosts.tsx', import.meta.url).href;

const SERVER_HOST = [
	'<parsed-frame-e2e data-radiant-slotted data-radiant-ssr><section data-radiant-jsx-bind-0="attr:title" title="0">',
	'<!--radiant-slotted--><p>Body</p><!--/radiant-slotted--></section></parsed-frame-e2e>',
] as const;

let frame: HTMLIFrameElement;

/** Opens a page whose hosts are defined before the parser reaches their markup, and returns its open document. */
async function openPage(): Promise<Document> {
	frame = document.createElement('iframe');
	document.body.append(frame);
	const page = frame.contentDocument as Document;
	page.open();
	page.write('<!doctype html><body>');
	const script = page.createElement('script');
	script.type = 'module';
	script.src = HOSTS_URL;
	page.head.append(script);
	await frame.contentWindow!.customElements.whenDefined('parsed-frame-e2e');
	return page;
}

/** Lets the hosts the parser has connected run the work they queued. */
const settle = () => new Promise((resolve) => setTimeout(resolve));

const hostIn = (page: Document) => page.querySelector('parsed-frame-e2e') as ParsedFrame;

describe('a host defined before the parser reaches it', () => {
	afterEach(() => frame.remove());

	test('hydrates its server view once its content is parsed, instead of rendering a second one', async () => {
		const page = await openPage();
		page.write(SERVER_HOST[0]);
		await settle();
		const section = page.querySelector('section');
		page.write(`${SERVER_HOST[1]}<footer></footer>`);
		await settle();

		const host = hostIn(page);
		expect(page.readyState).toBe('loading');
		expect(host.querySelectorAll('section')).toHaveLength(1);
		expect(host.querySelector('section')).toBe(section);
		expect(host.innerHTML).toBe('<section title="0"><p>Body</p></section>');

		host.count = 5;
		await host.updateComplete;
		expect(host.innerHTML).toBe('<section title="5"><p>Body</p></section>');
		page.close();
	});

	test('captures children written in HTML that the parser adds after it connects', async () => {
		const page = await openPage();
		page.write('<div><parsed-frame-e2e>');
		await settle();
		page.write('<p>One</p>');
		await settle();
		page.write('<p>Two</p></parsed-frame-e2e></div><footer></footer>');
		await settle();

		const host = hostIn(page);
		expect(host.innerHTML).toBe('<section title="0"><p>One</p><p>Two</p></section>');
		expect(host.connectedText).toBe('OneTwo');
		page.close();
	});

	test('connects when the document ends, when nothing follows it', async () => {
		const page = await openPage();
		page.write('<parsed-frame-e2e><p>Last</p></parsed-frame-e2e>');
		await settle();
		const host = hostIn(page);
		let completed = false;
		const complete = host.updateComplete.then(() => (completed = true));
		await settle();
		expect(completed).toBe(false);
		expect(host.connectedText).toBeNull();

		page.close();
		await complete;
		expect(host.innerHTML).toBe('<section title="0"><p>Last</p></section>');
	});
});
