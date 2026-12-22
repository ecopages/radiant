import { afterEach, describe, expect, test } from 'vitest';
import { renderReveal } from '../src/ssr/render-reveal.ts';

let frame: HTMLIFrameElement;

/** Opens a page that is still loading, so its inline scripts run as the parser reaches them. */
function openPage(shell: string): Document {
	frame = document.createElement('iframe');
	document.body.append(frame);
	const page = frame.contentDocument as Document;
	page.open();
	page.write(`<!doctype html><body>${shell}`);
	return page;
}

const placeholder = (id: string, fallback: string) =>
	`<template id="${id}"></template>${fallback}<template id="/${id}"></template>`;

function send(page: Document, id: string, html: string): void {
	const { before, after } = renderReveal(id);
	page.write(`${before}${html}${after}`);
}

describe('renderReveal in a page that is loading', () => {
	afterEach(() => frame.remove());

	test('replaces the fallback and leaves nothing else behind', () => {
		const page = openPage(`<main><p>a</p>${placeholder('b0', '<i>x</i>text<i>y</i>')}<p>z</p></main>`);
		send(page, 'b0', '<b>1</b><b>2</b>');

		expect(page.body.innerHTML).toBe('<main><p>a</p><b>1</b><b>2</b><p>z</p></main>');
		page.close();
	});

	test('fills nested boundaries and ids that need escaping', () => {
		const page = openPage(`<main>${placeholder('r:1.b0', 'outer')}</main>`);
		send(page, 'r:1.b0', `<section>${placeholder('r:1.b1', 'inner')}</section>`);
		send(page, 'r:1.b1', '<b>in</b>');

		expect(page.body.innerHTML).toBe('<main><section><b>in</b></section></main>');
		page.close();
	});

	test('keeps table rows and options', () => {
		const page = openPage(
			`<table><tbody>${placeholder('b0', '<tr><td>wait</td></tr>')}</tbody></table><select>${placeholder('b1', '<option>wait</option>')}</select>`,
		);
		send(page, 'b0', '<tr><td>1</td></tr>');
		send(page, 'b1', '<option>one</option>');

		expect(page.body.innerHTML).toBe(
			'<table><tbody><tr><td>1</td></tr></tbody></table><select><option>one</option></select>',
		);
		page.close();
	});

	test('fills a boundary inside an inert template, and drops content whose boundary is gone', () => {
		const page = openPage(`<div><template data-kept>${placeholder('b0', 'wait')}</template></div>`);
		send(page, 'b0', '<b>1</b>');
		send(page, 'b9', '<b>lost</b>');

		expect(page.body.innerHTML).toBe('<div><template data-kept=""><b>1</b></template></div>');
		page.close();
	});
});
