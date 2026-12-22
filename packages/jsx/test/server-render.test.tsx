import { describe, expect, test } from 'vitest';

async function loadModule<T>(path: string): Promise<T> {
	return import(/* @vite-ignore */ path) as Promise<T>;
}

const loadJsxRuntime = async () => loadModule<typeof import('../src/jsx-runtime.ts')>('../src/jsx-runtime.ts');
const loadServerRender = async () =>
	loadModule<typeof import('../src/ssr/server-render.ts')>('../src/ssr/server-render.ts');

const forceServerCustomElementRenderSymbol = Symbol.for('@ecopages/jsx.force-server-custom-element-render');

describe('Radiant JSX server render', () => {
	test('serializes intrinsic elements and escapes text content', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('div', {
			class: 'counter',
			children: 'Hello <Radiant>',
		});

		expect(renderToString(template)).toBe('<div class="counter">Hello &lt;Radiant&gt;</div>');
	});

	test('serializes comment nodes, except one whose data would end the comment early', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const comment = (textContent: string) => ({ nodeType: 8, childNodes: [], textContent }) as unknown as Node;
		const render = (data: string) => renderToString(jsx('p', { children: comment(data) }));

		expect(render('layout-children')).toBe('<p><!--layout-children--></p>');
		expect(render('<b>&')).toBe('<p><!--<b>&--></p>');
		for (const data of ['>x', '->x', 'a-->x', 'a--!>x']) expect(render(data)).toBe('<p></p>');
	});

	test('serializes script text children as raw element content', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('script', {
			type: 'application/json',
			children: '{"count":5}',
		});

		expect(renderToString(template)).toBe('<script type="application/json">{"count":5}</script>');
	});

	test('leaves comparison operators in script text intact', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('script', {
			children: 'if (a < b && c > d) { go(); }',
		});

		expect(renderToString(template)).toBe('<script>if (a < b && c > d) { go(); }</script>');
	});

	test('escapes closing tag sequences that would terminate script text early', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('script', {
			children: 'const marker = "</script>";',
		});

		const html = renderToString(template);

		expect(html).toBe('<script>const marker = "<\\/script>";</script>');
		expect(html.indexOf('</script>')).toBe(html.length - '</script>'.length);
	});

	test('String SSR keeps style text as raw text', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('style', { children: '.a > .b { color: red; }' });

		expect(renderToString(template)).toBe('<style>.a > .b { color: red; }</style>');
	});

	test('String SSR cannot close a style element early', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('style', { children: '.a{}</style><script>x</script>' });
		const html = renderToString(template);

		expect(html).toBe('<style>.a{}<\\/style><script>x</script></style>');
		expect(html.indexOf('</style>')).toBe(html.length - '</style>'.length);
	});

	test('String SSR joins style children before escaping closing tags', async () => {
		const [{ jsxs }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsxs('style', { children: ['.a{}</', 'style><script>alert(1)</script>'] });
		const html = renderToString(template);

		expect(html).toBe('<style>.a{}<\\/style><script>alert(1)</script></style>');
		expect(html.indexOf('</style>')).toBe(html.length - '</style>'.length);
	});

	test.each(['script', 'style', 'xmp', 'iframe', 'noembed', 'noframes'] as const)(
		'String SSR cannot close a %s element early',
		async (tag) => {
			const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
			const template = jsx(tag, { children: `.a{}</${tag}><script>x</script>` });
			const html = renderToString(template);
			const close = `</${tag}>`;

			expect(html.includes(`<\\/${tag}>`)).toBe(true);
			expect(html.indexOf(close)).toBe(html.length - close.length);
		},
	);

	test.each([
		['</STYLE>', '<\\/STYLE>'],
		['</style\t>', '<\\/style\t>'],
		['</style/>', '<\\/style/>'],
		['</styles>', '</styles>'],
	])('String SSR rewrites the style closing sequence %j only', async (input, expected) => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		expect(renderToString(jsx('style', { children: `a${input}` }))).toBe(`<style>a${expected}</style>`);
	});

	test('String SSR keeps CSS range queries byte-identical', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const css = '@media (width < 600px) and (1px <= height <= 9px) { .a::before { content: "\\<" } }';

		expect(renderToString(jsx('style', { children: css }))).toBe(`<style>${css}</style>`);
	});

	test.each(['svg', 'math'] as const)('String SSR entity-escapes raw-text tags inside %s', async (root) => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const html = renderToString(jsx(root, { children: jsx('style', { children: 'a<b>&' }) }));

		expect(html).toBe(`<${root}><style>a&lt;b&gt;&amp;</style></${root}>`);
	});

	test('String SSR treats foreignObject content as HTML again', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const tree = jsx('svg', {
			children: jsx('foreignObject', { children: jsx('style', { children: '@media (width < 1px) {}' }) }),
		});

		expect(renderToString(tree)).toBe(
			'<svg><foreignObject><style>@media (width < 1px) {}</style></foreignObject></svg>',
		);
	});

	test.each(['style', 'script', 'xmp'] as const)('String SSR reads %s signal children', async (tag) => {
		const [{ jsx }, { renderToString }, { state }] = await Promise.all([
			loadJsxRuntime(),
			loadServerRender(),
			import('@ecopages/signals'),
		]);
		const signal = state('live');

		expect(renderToString(jsx(tag, { children: signal }))).toBe(`<${tag}>live</${tag}>`);
	});

	test('serializes unsafeHtml content without escaping it again', async () => {
		const [{ jsx, unsafeHtml }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('div', {
			children: ['safe ', unsafeHtml('<strong>trusted</strong>')],
		});

		expect(renderToString(template)).toBe('<div>safe <strong>trusted</strong></div>');
	});

	test('serializes nested components and iterable children', async () => {
		const [{ jsx, jsxs }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		const Label = ({ text }: { text: string }) => jsx('strong', { children: text });
		const Card = ({
			title,
			children,
		}: {
			title: string;
			children: import('../src/jsx-runtime.ts').JsxRenderable;
		}) =>
			jsxs('section', {
				children: ['Hello ', jsx(Label, { text: title }), ' ', children],
			});

		const template = jsx(Card, {
			title: 'SSR',
			children: [jsx('span', { children: 'ready' }), '!'],
		});

		expect(renderToString(template)).toBe('<section>Hello <strong>SSR</strong> <span>ready</span>!</section>');
	});

	test('serializes transported template payloads without leaking object coercions', async () => {
		const [{ jsx, toTemplateResultLike }, { renderToString }] = await Promise.all([
			loadJsxRuntime(),
			loadServerRender(),
		]);
		const deferredTemplate = {
			strings: ['<div class=', ' ?data-ready=', '>', '</div>'],
			values: ['shell-stack', true, ['Hello ', jsx('strong', { children: 'transport' })]],
		} as const;

		expect(renderToString(toTemplateResultLike(deferredTemplate))).toBe(
			'<div class="shell-stack" data-ready>Hello <strong>transport</strong></div>',
		);
	});

	test('escapes dynamic values in transported templates while treating strings as trusted HTML', async () => {
		const [{ toTemplateResultLike }, { renderToString }] = await Promise.all([
			loadJsxRuntime(),
			loadServerRender(),
		]);
		const deferredTemplate = {
			strings: ['<div>', '</div><img src=x onerror=alert(1)//'],
			values: ['Hello <script>'],
		} as const;

		expect(renderToString(toTemplateResultLike(deferredTemplate))).toBe(
			'<div>Hello &lt;script&gt;</div><img src=x onerror=alert(1)//',
		);
	});

	test('escapes script closing tags split across transported static and dynamic content', async () => {
		const [{ toTemplateResultLike }, { renderToString }] = await Promise.all([
			loadJsxRuntime(),
			loadServerRender(),
		]);
		const deferredTemplate = {
			rootLocalName: 'script',
			strings: ['<script></scr', 'ipt></script>'],
			values: ['ipt>alert(1)'],
		} as const;

		expect(renderToString(toTemplateResultLike(deferredTemplate))).toBe('<script><\\/script>alert(1)ipt></script>');
	});

	test('escapes script closing tags split across dynamic and transported static content', async () => {
		const [{ toTemplateResultLike }, { renderToString }] = await Promise.all([
			loadJsxRuntime(),
			loadServerRender(),
		]);
		const deferredTemplate = {
			rootLocalName: 'script',
			strings: ['<script>', 'ipt></script>'],
			values: ['before</scr'],
		} as const;

		expect(renderToString(toTemplateResultLike(deferredTemplate))).toBe('<script>before<\\/script></script>');
	});

	test('does not treat an unbranded object with a strings array as a template', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		// An application object that merely happens to carry `strings` must never
		// reach the raw-HTML path; branding via toTemplateResultLike is required.
		const lookalike = { strings: ['<img src=x onerror=alert(1)//'], values: [] };

		expect(renderToString(jsx('div', { children: lookalike }))).not.toContain('<img');
	});

	test('escapes unbranded outerHTML node-like objects as text', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('div', {
			children: {
				nodeType: 1,
				outerHTML: '<img src=x onerror=alert(1)>',
			} as unknown as import('../src/jsx-runtime.ts').JsxRenderable,
		});

		expect(renderToString(template)).toBe('<div>&lt;img src=x onerror=alert(1)&gt;</div>');
	});

	test('emits live DOM node outerHTML without requiring a markup brand', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		class FakeNode {}
		const globalWithOptionalNode = globalThis as unknown as { Node?: unknown };
		const previousNode = globalWithOptionalNode.Node;
		globalWithOptionalNode.Node = FakeNode;

		try {
			const element = Object.assign(new FakeNode(), {
				nodeType: 1,
				outerHTML: '<span data-live="yes">Live</span>',
			});

			const template = jsx('div', {
				children: element as unknown as import('../src/jsx-runtime.ts').JsxRenderable,
			});

			expect(renderToString(template)).toBe('<div><span data-live="yes">Live</span></div>');
		} finally {
			if (previousNode === undefined) {
				Reflect.deleteProperty(globalThis, 'Node');
			} else {
				globalWithOptionalNode.Node = previousNode;
			}
		}
	});

	test('emits branded unsafeHtml markup without escaping it again', async () => {
		const [{ jsx, unsafeHtml }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('div', {
			children: unsafeHtml('<em>trusted</em>'),
		});

		expect(renderToString(template)).toBe('<div><em>trusted</em></div>');
	});

	test('escapes attribute values that contain quotes and angle brackets', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('div', {
			title: 'a"b<c>',
			children: null,
		});

		expect(renderToString(template)).toBe('<div title="a&quot;b&lt;c&gt;"></div>');
	});

	test('serializes very nested mixed trees without leaking wrapper artifacts', async () => {
		const [{ jsx, jsxs, createSubscribableJsxValue }, { renderToString }] = await Promise.all([
			loadJsxRuntime(),
			loadServerRender(),
		]);

		const DeepLeaf = ({ value }: { value: string }) => jsx('em', { children: value });
		const NestedBlock = ({
			title,
			children,
		}: {
			title: string;
			children: import('../src/jsx-runtime.ts').JsxRenderable;
		}) =>
			jsxs('article', {
				class: 'nested-block',
				children: [jsx('h2', { children: title }), jsx('div', { class: 'nested-children', children })],
			});

		const dynamicLabel = createSubscribableJsxValue({
			getValue: () => 'deep-ready',
			subscribe: () => () => undefined,
		});

		const template = jsx(NestedBlock, {
			title: 'Outer',
			children: [
				jsxs('section', {
					children: [
						'Level 1 ',
						jsx('span', { children: ['Level 2 ', jsx(DeepLeaf, { value: 'Level 3' })] }),
						jsx('footer', {
							children: ['Label: ', dynamicLabel, [' / ', jsx('strong', { children: 'done' })]],
						}),
					],
				}),
			],
		});

		const html = renderToString(template, { mode: 'hydrate' });

		expect(html).toContain('class="nested-block"');
		expect(html).toContain('<h2>Outer</h2>');
		expect(html).toContain('Level 1 <span>Level 2 <em>Level 3</em></span>');
		expect(html).toContain('<footer>Label: <!--[-->deep-ready<!--]--> / <strong>done</strong></footer>');
		expect(html).not.toContain('[object Object]');
		expect(html).not.toContain('radiant-jsx-child-start');
		expect(html).not.toContain('radiant-jsx-child-end');
	});

	test('serializes standard, boolean, style, data, and aria attributes', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('button', {
			hidden: true,
			style: { backgroundColor: 'tomato', paddingInline: '12px' },
			data: { tid: 'counter' },
			aria: { label: 'Increment' },
			children: '+',
		});

		expect(renderToString(template)).toBe(
			'<button hidden style="background-color: tomato; padding-inline: 12px" data-tid="counter" aria-label="Increment">+</button>',
		);
	});

	test('serializes reactive object style snapshots to a declaration string', async () => {
		const [{ jsx, createSubscribableJsxValue }, { renderToString }] = await Promise.all([
			loadJsxRuntime(),
			loadServerRender(),
		]);
		const styleBinding = createSubscribableJsxValue({
			getValue: () => ({ backgroundColor: 'tomato', paddingInline: '12px' }),
			subscribe: () => () => undefined,
		});
		const template = jsx('button', {
			style: styleBinding,
			children: '+',
		});

		expect(renderToString(template)).toBe(
			'<button style="background-color: tomato; padding-inline: 12px">+</button>',
		);
		expect(renderToString(template)).not.toContain('[object Object]');
	});

	test('escapes text and attribute values with a single-pass HTML encoder', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('div', {
			title: '5 > 4 & "quoted" < 9',
			children: 'Use <strong>carefully</strong> & stay safe',
		});

		expect(renderToString(template)).toBe(
			'<div title="5 &gt; 4 &amp; &quot;quoted&quot; &lt; 9">Use &lt;strong&gt;carefully&lt;/strong&gt; &amp; stay safe</div>',
		);
	});

	test('omits event and property bindings from serialized HTML', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('demo-card', {
			'on:click': () => undefined,
			'on-native:click': () => undefined,
			'prop:payload': { count: 2 },
			title: 'Ready',
		});

		expect(renderToString(template)).toBe('<demo-card title="Ready"></demo-card>');
	});

	test('serializes attr:name as a literal attribute in plain and hydrate modes', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('demo-card', {
			'attr:value': 'draft',
		});

		expect(renderToString(template, { mode: 'plain' })).toBe('<demo-card value="draft"></demo-card>');
		expect(renderToString(template, { mode: 'hydrate' })).toBe(
			'<demo-card data-radiant-jsx-bind-0="attr:value" value="draft"></demo-card>',
		);
	});

	test('serializes false on attribute bindings as the string "false" and keeps boolean attributes absent', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('li', {
			'aria-expanded': false,
			'aria-hidden': false,
			data: { open: false },
			hidden: false,
			children: 'Branch',
		});

		expect(renderToString(template, { mode: 'plain' })).toBe(
			'<li aria-expanded="false" aria-hidden="false" data-open="false">Branch</li>',
		);
		expect(renderToString(template, { mode: 'hydrate' })).toContain('aria-expanded="false"');
	});

	test('serializes false aria and data attributes on a custom element', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('demo-card', {
			'aria-busy': false,
			'data-active': false,
			'attr:wrap': false,
		});

		expect(renderToString(template, { mode: 'plain' })).toBe(
			'<demo-card aria-busy="false" data-active="false" wrap="false"></demo-card>',
		);
	});

	test('binds a boolean attribute by presence under attr: and keeps a string value', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		expect(renderToString(jsx('div', { 'attr:hidden': false }))).toBe('<div></div>');
		expect(renderToString(jsx('div', { 'attr:hidden': true }))).toBe('<div hidden=""></div>');
		expect(renderToString(jsx('div', { hidden: 'until-found' }))).toBe('<div hidden="until-found"></div>');
	});

	test('binds any attribute by presence with bool: on native and custom elements', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		expect(renderToString(jsx('input', { 'bool:webkitdirectory': true }))).toBe('<input webkitdirectory>');
		expect(renderToString(jsx('input', { 'bool:webkitdirectory': false }))).toBe('<input>');
		expect(renderToString(jsx('demo-panel', { 'bool:expanded': true }))).toBe('<demo-panel expanded></demo-panel>');
		expect(renderToString(jsx('demo-panel', { 'bool:expanded': false }))).toBe('<demo-panel></demo-panel>');
		expect(renderToString(jsx('demo-panel', { 'bool:expanded': true }), { mode: 'hydrate' })).toBe(
			'<demo-panel data-radiant-jsx-bind-0="bool:expanded" expanded></demo-panel>',
		);
	});

	test('serializes attr:name false on a native element in plain and hydrate modes', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('div', { 'attr:aria-pressed': false });

		expect(renderToString(template, { mode: 'plain' })).toBe('<div aria-pressed="false"></div>');
		expect(renderToString(template, { mode: 'hydrate' })).toBe(
			'<div data-radiant-jsx-bind-0="attr:aria-pressed" aria-pressed="false"></div>',
		);
	});

	test('treats nomodule and shadow root flags as boolean attributes', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		expect(renderToString(jsx('script', { nomodule: false, src: 'a.js' }))).toBe('<script src="a.js"></script>');
		expect(renderToString(jsx('script', { nomodule: true, src: 'a.js' }))).toBe(
			'<script nomodule src="a.js"></script>',
		);
		expect(renderToString(jsx('video', { disableremoteplayback: false }))).toBe('<video></video>');
	});

	test('omits nullish bindings from SSR attribute output', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('button', {
			class: null,
			hidden: false,
			'on:click': null,
			'on-native:change': undefined,
			'prop:payload': undefined,
			children: 'Ship',
		});

		expect(renderToString(template)).toBe('<button>Ship</button>');
	});

	test('serializes void elements without closing tags', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('input', {
			type: 'text',
			value: 'hello',
		});

		expect(renderToString(template)).toBe('<input type="text" value="hello">');
	});

	test('preserves hydration markers when requested', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('button', {
			class: 'action',
			hidden: true,
			'on:click': () => undefined,
			'on:change': () => undefined,
			'on-native:focusin': () => undefined,
			children: 'Ship',
		});

		expect(renderToString(template, { mode: 'hydrate' })).toBe(
			'<button data-radiant-jsx-bind-0="attr:class" class="action" data-radiant-jsx-bind-1="bool:hidden" hidden data-radiant-jsx-bind-2="event:click" data-radiant-jsx-bind-3="event:change" data-radiant-jsx-bind-4="native-event:focusin">Ship</button>',
		);
	});

	test('supports explicit SSR mode vocabulary', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('button', {
			class: 'action',
			'on:click': () => undefined,
			children: 'Ship',
		});

		expect(renderToString(template, { mode: 'plain' })).toBe('<button class="action">Ship</button>');
		expect(renderToString(template, { mode: 'hydrate' })).toBe(
			'<button data-radiant-jsx-bind-0="attr:class" class="action" data-radiant-jsx-bind-1="event:click">Ship</button>',
		);
	});

	test('does not serialize internal child markers for mixed sibling content', async () => {
		const [{ jsx, jsxs }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsxs('p', {
			class: 'component-copy',
			children: [
				'This card uses the new ',
				jsx('code', { children: 'render()' }),
				' + ',
				jsx('code', { children: 'update()' }),
				' flow instead of manual ',
				jsx('code', { children: 'render(template)' }),
				' calls.',
			],
		});

		const html = renderToString(template, { mode: 'hydrate' });

		expect(html).toContain('class="component-copy"');
		expect(html).toContain(
			'This card uses the new <code>render()</code> + <code>update()</code> flow instead of manual',
		);
		expect(html).toContain('<code>render(template)</code> calls.');
		expect(html).not.toContain('radiant-jsx-child-start');
		expect(html).not.toContain('radiant-jsx-child-end');
	});

	test('treats keyed JSX values as transparent during server rendering', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const template = jsx('ul', {
			children: [jsx('li', { children: 'alpha', key: 'a' }), jsx('li', { children: 'beta', key: 'b' })],
		});

		expect(renderToString(template)).toBe('<ul><li>alpha</li><li>beta</li></ul>');
	});

	test('serializes subscribable JSX child values from their current value', async () => {
		const [{ createSubscribableJsxValue, jsx }, { renderToString }] = await Promise.all([
			loadJsxRuntime(),
			loadServerRender(),
		]);
		let count = 28;
		const boundCount = createSubscribableJsxValue({
			getValue: () => count,
			subscribe: () => () => undefined,
		});
		const template = jsx('p', {
			class: 'component-metric',
			children: ['Count: ', boundCount],
		});

		expect(renderToString(template)).toBe('<p class="component-metric">Count: 28</p>');

		count = 29;
		expect(renderToString(template)).toBe('<p class="component-metric">Count: 29</p>');
	});

	test('serializes signal-like child values from their current value', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		let count = 11;
		const boundCount = {
			get: () => count,
			subscribe: () => () => undefined,
		};
		const template = jsx('p', {
			class: 'component-metric',
			children: ['Count: ', boundCount],
		});

		expect(renderToString(template)).toBe('<p class="component-metric">Count: 11</p>');

		count = 12;
		expect(renderToString(template)).toBe('<p class="component-metric">Count: 12</p>');
	});

	test('serializes mapped derived JSX child values from their projected value', async () => {
		const [{ createSubscribableJsxValue, jsx }, { renderToString }] = await Promise.all([
			loadJsxRuntime(),
			loadServerRender(),
		]);
		const THEME_CONFIG = {
			light: { label: 'Light', icon: 'sun' },
			dark: { label: 'Dark', icon: 'moon' },
		} as const;
		type ThemeKey = keyof typeof THEME_CONFIG;
		let preference: ThemeKey = 'light';
		const boundPreference = createSubscribableJsxValue({
			getValue: () => preference,
			subscribe: () => () => undefined,
		});
		const themeLabel = boundPreference.map((p) => THEME_CONFIG[p].label);
		const template = jsx('p', {
			children: ['Theme: ', themeLabel],
		});

		expect(renderToString(template)).toBe('<p>Theme: Light</p>');

		preference = 'dark';
		expect(renderToString(template)).toBe('<p>Theme: Dark</p>');
	});

	test('serializes mapSubscribable derived signal values from their projected value', async () => {
		const [{ jsx, mapSubscribable }, { renderToString }] = await Promise.all([
			loadJsxRuntime(),
			loadServerRender(),
		]);
		const { state } = await import('@ecopages/signals');
		const countSignal = state(3);
		const doubled = mapSubscribable(countSignal, (value) => value * 2);
		const template = jsx('p', {
			children: ['Double: ', doubled],
		});

		expect(renderToString(template)).toBe('<p>Double: 6</p>');

		countSignal.set(5);
		expect(renderToString(template)).toBe('<p>Double: 10</p>');
	});

	test('serializes signal-like attribute values from their current value', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		let status = 'idle';
		let busy = false;
		const statusSignal = {
			get: () => status,
			subscribe: () => () => undefined,
		};
		const busySignal = {
			get: () => busy,
			subscribe: () => () => undefined,
		};
		const template = jsx('button', {
			data: { status: statusSignal },
			disabled: busySignal,
			children: 'Fetch',
		});

		expect(renderToString(template)).toBe('<button data-status="idle">Fetch</button>');

		status = 'loading';
		busy = true;
		const html = renderToString(template);
		expect(html).toContain('data-status="loading"');
		expect(html).toContain('disabled');
		expect(html).toContain('Fetch');
	});

	test('a registered SSR custom element gets bool: as attribute and property, and attr:hidden false removes hidden', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		class PanelServerElement extends EventTarget {
			private attributes = new Map<string, string>();
			expanded = false;
			hidden = false;

			setAttribute(name: string, value: unknown) {
				this.attributes.set(name, String(value));
			}

			removeAttribute(name: string) {
				this.attributes.delete(name);
			}

			renderHostToString() {
				const attributes = [...this.attributes].map(([name, value]) => ` ${name}="${value}"`).join('');
				return `<demo-panel${attributes}>${this.expanded ? 'open' : 'closed'}</demo-panel>`;
			}
		}

		const previousCustomElementsDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'customElements');
		const globalScope = globalThis as typeof globalThis & Record<PropertyKey, unknown>;
		const previousForceServerCustomElementRender = globalScope[forceServerCustomElementRenderSymbol];

		Object.defineProperty(globalThis, 'customElements', {
			configurable: true,
			value: {
				get(name: string) {
					return name === 'demo-panel'
						? (PanelServerElement as unknown as CustomElementConstructor)
						: undefined;
				},
			},
		});
		globalScope[forceServerCustomElementRenderSymbol] = true;

		try {
			expect(renderToString(jsx('demo-panel', { 'bool:expanded': true }))).toBe(
				'<demo-panel expanded="">open</demo-panel>',
			);
			expect(renderToString(jsx('demo-panel', { 'bool:expanded': false }))).toBe(
				'<demo-panel>closed</demo-panel>',
			);
			expect(renderToString(jsx('demo-panel', { 'attr:hidden': false }))).toBe('<demo-panel>closed</demo-panel>');
		} finally {
			if (previousCustomElementsDescriptor) {
				Object.defineProperty(globalThis, 'customElements', previousCustomElementsDescriptor);
			} else {
				Reflect.deleteProperty(globalThis, 'customElements');
			}

			if (previousForceServerCustomElementRender === undefined) {
				delete globalScope[forceServerCustomElementRenderSymbol];
			} else {
				globalScope[forceServerCustomElementRenderSymbol] = previousForceServerCustomElementRender;
			}
		}
	});

	test('serializes registered SSR-capable custom elements from plain intrinsic tags', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		class MinimalServerElement extends EventTarget {
			private attributes = new Map<string, string>();
			count = 0;
			label = 'Counter';

			setAttribute(name: string, value: unknown) {
				this.attributes.set(name, String(value));
			}

			removeAttribute(name: string) {
				this.attributes.delete(name);
			}

			renderHostToString() {
				return `<demo-counter count="${this.count}" label="${this.label}"><p>Count: ${this.count}</p><h3>${this.label}</h3></demo-counter>`;
			}
		}

		const previousCustomElementsDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'customElements');
		const previousForceServerCustomElementRender = (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
			forceServerCustomElementRenderSymbol
		];

		Object.defineProperty(globalThis, 'customElements', {
			configurable: true,
			value: {
				get(name: string) {
					return name === 'demo-counter'
						? (MinimalServerElement as unknown as CustomElementConstructor)
						: undefined;
				},
			},
		});

		(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] = true;

		try {
			const template = jsx('demo-counter', {
				count: 2,
				label: 'SSR ready',
			});

			expect(renderToString(template)).toBe(
				'<demo-counter count="2" label="SSR ready"><p>Count: 2</p><h3>SSR ready</h3></demo-counter>',
			);
		} finally {
			if (previousCustomElementsDescriptor) {
				Object.defineProperty(globalThis, 'customElements', previousCustomElementsDescriptor);
			} else {
				Reflect.deleteProperty(globalThis, 'customElements');
			}

			if (previousForceServerCustomElementRender === undefined) {
				delete (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
					forceServerCustomElementRenderSymbol
				];
			} else {
				(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] =
					previousForceServerCustomElementRender;
			}
		}
	});

	test('preserves authored markup for registered custom elements without SSR host rendering', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		class ClientOnlyElement extends EventTarget {
			setAttribute(_name: string, _value: unknown) {}
			removeAttribute(_name: string) {}
		}

		const previousCustomElementsDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'customElements');
		const previousForceServerCustomElementRender = (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
			forceServerCustomElementRenderSymbol
		];

		Object.defineProperty(globalThis, 'customElements', {
			configurable: true,
			value: {
				get(name: string) {
					return name === 'client-only-element'
						? (ClientOnlyElement as unknown as CustomElementConstructor)
						: undefined;
				},
			},
		});

		(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] = true;

		try {
			const template = jsx('client-only-element', {
				class: 'preview',
				children: jsx('span', { children: 'Client upgrade fallback' }),
			});

			expect(renderToString(template)).toBe(
				'<client-only-element class="preview"><span>Client upgrade fallback</span></client-only-element>',
			);
		} finally {
			if (previousCustomElementsDescriptor) {
				Object.defineProperty(globalThis, 'customElements', previousCustomElementsDescriptor);
			} else {
				Reflect.deleteProperty(globalThis, 'customElements');
			}

			if (previousForceServerCustomElementRender === undefined) {
				delete (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
					forceServerCustomElementRenderSymbol
				];
			} else {
				(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] =
					previousForceServerCustomElementRender;
			}
		}
	});

	test('respects the caller hydrate mode for SSR-capable intrinsic custom elements', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		class HydrationAwareElement extends EventTarget {
			setAttribute(_name: string, _value: unknown) {}
			removeAttribute(_name: string) {}

			renderHostToString(options?: { mode?: import('../src/ssr/server-render.ts').RenderToStringMode }) {
				return options?.mode === 'hydrate'
					? '<demo-hydration-aware data-hydrated="yes"><p>Hydrated host</p></demo-hydration-aware>'
					: '<demo-hydration-aware><p>Plain host</p></demo-hydration-aware>';
			}
		}

		const previousCustomElementsDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'customElements');
		const previousForceServerCustomElementRender = (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
			forceServerCustomElementRenderSymbol
		];

		Object.defineProperty(globalThis, 'customElements', {
			configurable: true,
			value: {
				get(name: string) {
					return name === 'demo-hydration-aware'
						? (HydrationAwareElement as unknown as CustomElementConstructor)
						: undefined;
				},
			},
		});

		(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] = true;

		try {
			const template = jsx('demo-hydration-aware', {});

			expect(renderToString(template)).toBe('<demo-hydration-aware><p>Plain host</p></demo-hydration-aware>');
			expect(renderToString(template, { mode: 'hydrate' })).toBe(
				'<demo-hydration-aware data-hydrated="yes"><p>Hydrated host</p></demo-hydration-aware>',
			);
		} finally {
			if (previousCustomElementsDescriptor) {
				Object.defineProperty(globalThis, 'customElements', previousCustomElementsDescriptor);
			} else {
				Reflect.deleteProperty(globalThis, 'customElements');
			}

			if (previousForceServerCustomElementRender === undefined) {
				delete (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
					forceServerCustomElementRenderSymbol
				];
			} else {
				(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] =
					previousForceServerCustomElementRender;
			}
		}
	});

	test('serializes the children of an element that takes them as a value when no hook claims it', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		const childrenValue: unique symbol = Symbol.for('@ecopages/jsx.custom-element-children');

		class ChildrenValueElement {
			static [childrenValue] = true;
			setAttribute(_name: string, _value: unknown) {}
			removeAttribute(_name: string) {}
		}

		const previousCustomElementsDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'customElements');
		Object.defineProperty(globalThis, 'customElements', {
			configurable: true,
			value: {
				get: (name: string) =>
					name === 'children-value-element'
						? (ChildrenValueElement as unknown as CustomElementConstructor)
						: undefined,
			},
		});

		try {
			expect(renderToString(jsx('children-value-element', { children: jsx('p', { children: 'Body' }) }))).toBe(
				'<children-value-element><p>Body</p></children-value-element>',
			);
		} finally {
			if (previousCustomElementsDescriptor) {
				Object.defineProperty(globalThis, 'customElements', previousCustomElementsDescriptor);
			} else {
				Reflect.deleteProperty(globalThis, 'customElements');
			}
		}
	});

	test('invokes the server custom-element render hook during SSR intrinsic renders', async () => {
		const [{ jsx }, { renderToString, withServerCustomElementRenderHook }] = await Promise.all([
			loadJsxRuntime(),
			loadServerRender(),
		]);

		class HookAwareElement extends EventTarget {
			count = 0;

			setAttribute(_name: string, _value: unknown) {}
			removeAttribute(_name: string) {}

			renderHostToString(options?: { mode?: import('../src/ssr/server-render.ts').RenderToStringMode }) {
				return options?.mode === 'hydrate'
					? `<hook-aware-element data-hydrated="yes"><p>Count: ${this.count}</p></hook-aware-element>`
					: `<hook-aware-element><p>Count: ${this.count}</p></hook-aware-element>`;
			}
		}

		const previousCustomElementsDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'customElements');
		const previousForceServerCustomElementRender = (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
			forceServerCustomElementRenderSymbol
		];
		const observedRenders: Array<{ count: number; hydrate: boolean; tagName: string }> = [];

		Object.defineProperty(globalThis, 'customElements', {
			configurable: true,
			value: {
				get(name: string) {
					return name === 'hook-aware-element'
						? (HookAwareElement as unknown as CustomElementConstructor)
						: undefined;
				},
			},
		});

		(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] = true;

		try {
			const html = withServerCustomElementRenderHook(
				({ hydrate, instance, tagName }) => {
					observedRenders.push({
						count: (instance as unknown as HookAwareElement).count,
						hydrate,
						tagName,
					});

					return undefined;
				},
				() => {
					const template = jsx('hook-aware-element', { count: 4 });
					return renderToString(template, { mode: 'hydrate' });
				},
			);

			expect(html).toBe('<hook-aware-element data-hydrated="yes"><p>Count: 4</p></hook-aware-element>');
			expect(observedRenders).toEqual([{ count: 4, hydrate: true, tagName: 'hook-aware-element' }]);
		} finally {
			if (previousCustomElementsDescriptor) {
				Object.defineProperty(globalThis, 'customElements', previousCustomElementsDescriptor);
			} else {
				Reflect.deleteProperty(globalThis, 'customElements');
			}

			if (previousForceServerCustomElementRender === undefined) {
				delete (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
					forceServerCustomElementRenderSymbol
				];
			} else {
				(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] =
					previousForceServerCustomElementRender;
			}
		}
	});

	test('applies JSX children before the hook unless the hook owns them', async () => {
		const [{ jsx, createMarkupNodeLike }, { renderToString, withServerCustomElementRenderHook }] =
			await Promise.all([loadJsxRuntime(), loadServerRender()]);

		class ChildAwareElement extends EventTarget {
			innerHTML = '';

			setAttribute(_name: string, _value: unknown) {}
			removeAttribute(_name: string) {}

			renderHostToString() {
				return `<child-aware-element>${this.innerHTML}</child-aware-element>`;
			}
		}

		const previousCustomElementsDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'customElements');
		const previousForceServerCustomElementRender = (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
			forceServerCustomElementRenderSymbol
		];

		Object.defineProperty(globalThis, 'customElements', {
			configurable: true,
			value: {
				get(name: string) {
					return name === 'child-aware-element'
						? (ChildAwareElement as unknown as CustomElementConstructor)
						: undefined;
				},
			},
		});

		(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] = true;

		const render = () => renderToString(jsx('child-aware-element', { children: jsx('b', { children: 'x' }) }));

		try {
			const seenByDefaultHook: string[] = [];
			const defaultHtml = withServerCustomElementRenderHook(({ instance }) => {
				seenByDefaultHook.push(instance.innerHTML);
				return undefined;
			}, render);

			const seenByOwningHook: string[] = [];
			const owningHtml = withServerCustomElementRenderHook(
				({ applyChildren, children, instance }) => {
					seenByOwningHook.push(instance.innerHTML, typeof children);
					applyChildren();
					applyChildren();
					return createMarkupNodeLike(`<claimed>${instance.innerHTML}</claimed>`);
				},
				render,
				{ ownsChildren: true },
			);

			const unclaimedHtml = withServerCustomElementRenderHook(() => undefined, render, { ownsChildren: true });

			expect(seenByDefaultHook).toEqual(['<b>x</b>']);
			expect(defaultHtml).toBe('<child-aware-element><b>x</b></child-aware-element>');
			expect(seenByOwningHook).toEqual(['', 'object']);
			expect(owningHtml).toBe('<claimed><b>x</b></claimed>');
			expect(unclaimedHtml).toBe('<child-aware-element><b>x</b></child-aware-element>');
		} finally {
			if (previousCustomElementsDescriptor) {
				Object.defineProperty(globalThis, 'customElements', previousCustomElementsDescriptor);
			} else {
				Reflect.deleteProperty(globalThis, 'customElements');
			}

			if (previousForceServerCustomElementRender === undefined) {
				delete (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
					forceServerCustomElementRenderSymbol
				];
			} else {
				(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] =
					previousForceServerCustomElementRender;
			}
		}
	});

	test('lets the server custom-element render hook replace the default SSR wrapper', async () => {
		const [{ jsx, createMarkupNodeLike }, { renderToString, withServerCustomElementRenderHook }] =
			await Promise.all([loadJsxRuntime(), loadServerRender()]);

		class ReplaceableHookElement extends EventTarget {
			label = 'Original';

			setAttribute(_name: string, _value: unknown) {}
			removeAttribute(_name: string) {}

			renderHostToString() {
				return `<replaceable-hook-element><p>${this.label}</p></replaceable-hook-element>`;
			}
		}

		const previousCustomElementsDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'customElements');
		const previousForceServerCustomElementRender = (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
			forceServerCustomElementRenderSymbol
		];

		Object.defineProperty(globalThis, 'customElements', {
			configurable: true,
			value: {
				get(name: string) {
					return name === 'replaceable-hook-element'
						? (ReplaceableHookElement as unknown as CustomElementConstructor)
						: undefined;
				},
			},
		});

		(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] = true;

		try {
			const html = withServerCustomElementRenderHook(
				() =>
					createMarkupNodeLike(
						'<replaceable-hook-element data-hook="yes"><p>Hook override</p></replaceable-hook-element>',
					),
				() => {
					const template = jsx('replaceable-hook-element', { label: 'Original' });
					return renderToString(template);
				},
			);

			expect(html).toBe(
				'<replaceable-hook-element data-hook="yes"><p>Hook override</p></replaceable-hook-element>',
			);
		} finally {
			if (previousCustomElementsDescriptor) {
				Object.defineProperty(globalThis, 'customElements', previousCustomElementsDescriptor);
			} else {
				Reflect.deleteProperty(globalThis, 'customElements');
			}

			if (previousForceServerCustomElementRender === undefined) {
				delete (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
					forceServerCustomElementRenderSymbol
				];
			} else {
				(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] =
					previousForceServerCustomElementRender;
			}
		}
	});

	test('serializes nested SSR-capable custom elements from plain intrinsic tags', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		class DemoPanelElement extends EventTarget {
			headline = 'Nested shell';

			setAttribute(_name: string, _value: unknown) {}
			removeAttribute(_name: string) {}

			renderHostToString() {
				return `<demo-panel headline="${this.headline}"><section><h2>${this.headline}</h2><slot></slot></section></demo-panel>`;
			}
		}

		class DemoCounterElement extends EventTarget {
			count = 0;

			setAttribute(_name: string, _value: unknown) {}
			removeAttribute(_name: string) {}

			renderHostToString() {
				return `<demo-counter count="${this.count}"><p>Count: ${this.count}</p></demo-counter>`;
			}
		}

		const previousCustomElementsDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'customElements');
		const forceServerCustomElementRenderSymbol = Symbol.for('@ecopages/jsx.force-server-custom-element-render');
		const previousForceServerCustomElementRender = (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
			forceServerCustomElementRenderSymbol
		];

		Object.defineProperty(globalThis, 'customElements', {
			configurable: true,
			value: {
				get(name: string) {
					if (name === 'demo-panel') return DemoPanelElement as unknown as CustomElementConstructor;
					if (name === 'demo-counter') return DemoCounterElement as unknown as CustomElementConstructor;
					return undefined;
				},
			},
		});

		(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] = true;

		try {
			const template = jsx('section', {
				children: [jsx('demo-panel', { headline: 'Nested shell' }), jsx('demo-counter', { count: 9 })],
			});

			const html = renderToString(template);

			expect(html).toContain(
				'<demo-panel headline="Nested shell"><section><h2>Nested shell</h2><slot></slot></section></demo-panel>',
			);
			expect(html).toContain('<demo-counter count="9"><p>Count: 9</p></demo-counter>');
		} finally {
			if (previousCustomElementsDescriptor) {
				Object.defineProperty(globalThis, 'customElements', previousCustomElementsDescriptor);
			} else {
				Reflect.deleteProperty(globalThis, 'customElements');
			}

			if (previousForceServerCustomElementRender === undefined) {
				delete (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
					forceServerCustomElementRenderSymbol
				];
			} else {
				(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] =
					previousForceServerCustomElementRender;
			}
		}
	});

	test.each([{ mode: 'plain' as const }, { mode: 'hydrate' as const }])(
		'resolves reactive custom-element attributes before SSR in $mode mode',
		async ({ mode }) => {
			const [{ jsx, createSubscribableJsxValue }, { renderToString }] = await Promise.all([
				loadJsxRuntime(),
				loadServerRender(),
			]);

			class ReactiveAttributeElement extends EventTarget {
				private readonly attributes = new Map<string, string>();
				private currentLabel = '';
				private currentReflectedLabel = '';
				private currentOptionalLabel = 'default';

				get label() {
					return this.currentLabel;
				}

				set label(value: unknown) {
					this.currentLabel = String(value);
					this.setAttribute('label', this.currentLabel);
				}

				set reflectedLabel(value: unknown) {
					this.currentReflectedLabel = String(value);
					this.setAttribute('reflected-label', this.currentReflectedLabel);
				}

				set optionalLabel(value: unknown) {
					this.currentOptionalLabel = value === undefined ? 'undefined' : String(value);
					this.setAttribute('optional-label', this.currentOptionalLabel);
				}

				setAttribute(name: string, value: unknown) {
					this.attributes.set(name, String(value));
				}

				removeAttribute(name: string) {
					this.attributes.delete(name);
				}

				renderHostToString() {
					const disabled = this.attributes.has('disabled') ? ' disabled' : '';
					const missing = this.attributes.has('data-missing')
						? ` data-missing="${this.attributes.get('data-missing')}"`
						: '';
					const nullish = this.attributes.has('data-nullish')
						? ` data-nullish="${this.attributes.get('data-nullish')}"`
						: '';

					return `<reactive-attribute-element data-label="${this.attributes.get('data-label') ?? ''}" label="${this.attributes.get('label') ?? ''}" reflected-label="${this.attributes.get('reflected-label') ?? ''}" optional-label="${this.attributes.get('optional-label') ?? this.currentOptionalLabel}" style="${this.attributes.get('style') ?? ''}"${disabled}${missing}${nullish}></reactive-attribute-element>`;
				}
			}

			const previousCustomElementsDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'customElements');
			const previousForceServerCustomElementRender = (
				globalThis as typeof globalThis & Record<PropertyKey, unknown>
			)[forceServerCustomElementRenderSymbol];

			Object.defineProperty(globalThis, 'customElements', {
				configurable: true,
				value: {
					get(name: string) {
						return name === 'reactive-attribute-element'
							? (ReactiveAttributeElement as unknown as CustomElementConstructor)
							: undefined;
					},
				},
			});

			(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] =
				true;

			try {
				const label = createSubscribableJsxValue({
					getValue: () => 'one',
					subscribe: () => () => undefined,
				});
				const disabled = createSubscribableJsxValue({
					getValue: () => true,
					subscribe: () => () => undefined,
				});
				const missing = createSubscribableJsxValue({
					getValue: () => undefined,
					subscribe: () => () => undefined,
				});
				const nullish = createSubscribableJsxValue({
					getValue: () => null,
					subscribe: () => () => undefined,
				});
				const style = createSubscribableJsxValue({
					getValue: () => ({ color: 'red', fontSize: '12px' }),
					subscribe: () => () => undefined,
				});

				expect(
					renderToString(
						jsx('reactive-attribute-element', {
							'data-label': label,
							label,
							'prop:reflectedLabel': label,
							'prop:optionalLabel': missing,
							'attr:disabled': disabled,
							'data-missing': missing,
							'data-nullish': nullish,
							style,
						}),
						{ mode },
					),
				).toBe(
					'<reactive-attribute-element data-label="one" label="one" reflected-label="one" optional-label="undefined" style="color: red; font-size: 12px" disabled></reactive-attribute-element>',
				);
			} finally {
				if (previousCustomElementsDescriptor) {
					Object.defineProperty(globalThis, 'customElements', previousCustomElementsDescriptor);
				} else {
					Reflect.deleteProperty(globalThis, 'customElements');
				}

				if (previousForceServerCustomElementRender === undefined) {
					delete (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
						forceServerCustomElementRenderSymbol
					];
				} else {
					(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
						forceServerCustomElementRenderSymbol
					] = previousForceServerCustomElementRender;
				}
			}
		},
	);

	test('serializes light DOM children into SSR-capable intrinsic custom elements', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		class DemoPanelElement extends EventTarget {
			headline = 'Nested shell';
			children = '';

			setAttribute(_name: string, _value: unknown) {}
			removeAttribute(_name: string) {}

			renderHostToString() {
				return `<demo-panel headline="${this.headline}"><section><h2>${this.headline}</h2>${this.children}</section></demo-panel>`;
			}
		}

		const previousCustomElementsDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'customElements');
		const forceServerCustomElementRenderSymbol = Symbol.for('@ecopages/jsx.force-server-custom-element-render');
		const previousForceServerCustomElementRender = (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
			forceServerCustomElementRenderSymbol
		];

		Object.defineProperty(globalThis, 'customElements', {
			configurable: true,
			value: {
				get(name: string) {
					return name === 'demo-panel'
						? (DemoPanelElement as unknown as CustomElementConstructor)
						: undefined;
				},
			},
		});

		(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] = true;

		try {
			const template = jsx('demo-panel', {
				headline: 'Nested shell',
				children: jsx('p', { children: 'Projected child' }),
			});

			expect(renderToString(template)).toBe(
				'<demo-panel headline="Nested shell"><section><h2>Nested shell</h2><p>Projected child</p></section></demo-panel>',
			);
		} finally {
			if (previousCustomElementsDescriptor) {
				Object.defineProperty(globalThis, 'customElements', previousCustomElementsDescriptor);
			} else {
				Reflect.deleteProperty(globalThis, 'customElements');
			}

			if (previousForceServerCustomElementRender === undefined) {
				delete (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
					forceServerCustomElementRenderSymbol
				];
			} else {
				(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] =
					previousForceServerCustomElementRender;
			}
		}
	});

	test('keeps custom-element light DOM out of the hydrate marker namespace', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		class DemoSlotElement extends EventTarget {
			children = '';

			setAttribute(_name: string, _value: unknown) {}
			removeAttribute(_name: string) {}

			renderHostToString() {
				return `<demo-slot>${this.children}</demo-slot>`;
			}
		}

		const previousCustomElementsDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'customElements');
		const previousForceServerCustomElementRender = (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
			forceServerCustomElementRenderSymbol
		];

		Object.defineProperty(globalThis, 'customElements', {
			configurable: true,
			value: {
				get(name: string) {
					return name === 'demo-slot' ? (DemoSlotElement as unknown as CustomElementConstructor) : undefined;
				},
			},
		});

		(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] = true;

		try {
			const template = jsx('div', {
				children: [jsx('demo-slot', { children: jsx('b', { title: 'inside' }) }), jsx('i', { title: 'after' })],
			});

			expect(renderToString(template, { mode: 'hydrate' })).toBe(
				'<div><demo-slot><b title="inside"></b></demo-slot><i data-radiant-jsx-bind-0="attr:title" title="after"></i></div>',
			);
		} finally {
			if (previousCustomElementsDescriptor) {
				Object.defineProperty(globalThis, 'customElements', previousCustomElementsDescriptor);
			} else {
				Reflect.deleteProperty(globalThis, 'customElements');
			}

			if (previousForceServerCustomElementRender === undefined) {
				delete (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
					forceServerCustomElementRenderSymbol
				];
			} else {
				(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] =
					previousForceServerCustomElementRender;
			}
		}
	});

	test('suppresses boolean true children inside SSR-capable intrinsic custom elements', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		class DemoBooleanPanelElement extends EventTarget {
			children = '';

			setAttribute(_name: string, _value: unknown) {}
			removeAttribute(_name: string) {}

			renderHostToString() {
				return `<demo-boolean-panel>${this.children}</demo-boolean-panel>`;
			}
		}

		const previousCustomElementsDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'customElements');
		const previousForceServerCustomElementRender = (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
			forceServerCustomElementRenderSymbol
		];

		Object.defineProperty(globalThis, 'customElements', {
			configurable: true,
			value: {
				get(name: string) {
					return name === 'demo-boolean-panel'
						? (DemoBooleanPanelElement as unknown as CustomElementConstructor)
						: undefined;
				},
			},
		});

		(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] = true;

		try {
			const template = jsx('demo-boolean-panel', {
				children: [true, 'Visible child'],
			});

			expect(renderToString(template)).toBe('<demo-boolean-panel>Visible child</demo-boolean-panel>');
		} finally {
			if (previousCustomElementsDescriptor) {
				Object.defineProperty(globalThis, 'customElements', previousCustomElementsDescriptor);
			} else {
				Reflect.deleteProperty(globalThis, 'customElements');
			}

			if (previousForceServerCustomElementRender === undefined) {
				delete (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
					forceServerCustomElementRenderSymbol
				];
			} else {
				(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] =
					previousForceServerCustomElementRender;
			}
		}
	});

	test('serializes SSR-capable intrinsic custom-element children without the Node global', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		class DemoFallbackPanelElement extends EventTarget {
			children = '';

			setAttribute(_name: string, _value: unknown) {}
			removeAttribute(_name: string) {}

			renderHostToString() {
				return `<demo-fallback-panel>${this.children}</demo-fallback-panel>`;
			}
		}

		const previousCustomElementsDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'customElements');
		const previousNodeDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'Node');
		const previousForceServerCustomElementRender = (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
			forceServerCustomElementRenderSymbol
		];

		Object.defineProperty(globalThis, 'customElements', {
			configurable: true,
			value: {
				get(name: string) {
					return name === 'demo-fallback-panel'
						? (DemoFallbackPanelElement as unknown as CustomElementConstructor)
						: undefined;
				},
			},
		});

		Object.defineProperty(globalThis, 'Node', {
			configurable: true,
			value: undefined,
		});

		(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] = true;

		try {
			const template = jsx('demo-fallback-panel', {
				children: {
					toString: () => 'Fallback object',
				} as unknown as import('../src/jsx-runtime.ts').JsxRenderable,
			});

			expect(renderToString(template)).toBe('<demo-fallback-panel>Fallback object</demo-fallback-panel>');
		} finally {
			if (previousCustomElementsDescriptor) {
				Object.defineProperty(globalThis, 'customElements', previousCustomElementsDescriptor);
			} else {
				Reflect.deleteProperty(globalThis, 'customElements');
			}

			if (previousNodeDescriptor) {
				Object.defineProperty(globalThis, 'Node', previousNodeDescriptor);
			} else {
				Reflect.deleteProperty(globalThis, 'Node');
			}

			if (previousForceServerCustomElementRender === undefined) {
				delete (globalThis as typeof globalThis & Record<PropertyKey, unknown>)[
					forceServerCustomElementRenderSymbol
				];
			} else {
				(globalThis as typeof globalThis & Record<PropertyKey, unknown>)[forceServerCustomElementRenderSymbol] =
					previousForceServerCustomElementRender;
			}
		}
	});
});
