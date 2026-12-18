import { afterEach, describe, expect, it } from 'vitest';
import { createRoot } from '@ecopages/jsx';
import { userEvent } from 'storybook/test';
import { RuiCheckbox } from '../checkbox';
import { RuiCheckbox as RuiCheckboxElement } from '../checkbox/checkbox.script';
import { RuiField, RuiFieldDescription, RuiFieldError } from '../field';
import { RuiField as RuiFieldElement } from '../field/field.script';
import { RuiCheckboxGroup, RuiCheckboxGroupControl, type RuiCheckboxOption } from './checkbox-group';
import { RuiCheckboxGroup as RuiCheckboxGroupElement } from './checkbox-group.script';
void RuiCheckboxElement;
void RuiCheckboxGroupElement;
void RuiFieldElement;

async function settled(): Promise<void> {
	await customElements.whenDefined('rui-checkbox-group');
	await customElements.whenDefined('rui-checkbox');
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))));
}

describe('RuiCheckboxGroup programmatic writes', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('ignores a programmatic checked write on a child until the group value overwrites it', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		createRoot(host).render(
			<RuiCheckboxGroup value={['news']} name="topics" label="Topics">
				<RuiCheckboxGroupControl>
					<RuiCheckbox value="news">News</RuiCheckbox>
					<RuiCheckbox value="travel">Travel</RuiCheckbox>
				</RuiCheckboxGroupControl>
			</RuiCheckboxGroup>,
		);
		await settled();

		const group = host.querySelector('rui-checkbox-group') as RuiCheckboxGroupElement;
		const [news, travel] = [...host.querySelectorAll('rui-checkbox')] as RuiCheckboxElement[];
		const changes: unknown[] = [];
		group.addEventListener('change', () => changes.push(group.value));

		travel.checked = true;
		await settled();
		expect(group.value).toEqual(['news']);
		expect(changes).toEqual([]);

		group.value = [];
		await settled();
		expect(news.checked).toBe(false);
		expect(travel.checked).toBe(false);
	});

	it('folds a programmatic checked write into value on the next user toggle', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		createRoot(host).render(
			<RuiCheckboxGroup value={['news']} name="topics" label="Topics">
				<RuiCheckboxGroupControl>
					<RuiCheckbox value="news">News</RuiCheckbox>
					<RuiCheckbox value="travel">Travel</RuiCheckbox>
					<RuiCheckbox value="food">Food</RuiCheckbox>
				</RuiCheckboxGroupControl>
			</RuiCheckboxGroup>,
		);
		await settled();

		const group = host.querySelector('rui-checkbox-group') as RuiCheckboxGroupElement;
		const [, travel, food] = [...host.querySelectorAll('rui-checkbox')] as RuiCheckboxElement[];

		travel.checked = true;
		await settled();
		await userEvent.click(food.querySelector('input') as HTMLInputElement);
		await settled();
		expect(group.value).toEqual(['news', 'travel', 'food']);
	});
});

describe('RuiCheckboxGroup submission names', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('gives composed checkboxes the group name after it connects', async () => {
		const host = document.createElement('form');
		document.body.append(host);
		createRoot(host).render(
			<RuiCheckboxGroup value={['news', 'travel']} name="topics" label="Topics">
				<RuiCheckboxGroupControl>
					<RuiCheckbox name="news" value="news">
						News
					</RuiCheckbox>
					<RuiCheckbox name="trip" value="travel">
						Travel
					</RuiCheckbox>
				</RuiCheckboxGroupControl>
			</RuiCheckboxGroup>,
		);
		await settled();

		expect([...new FormData(host).entries()]).toEqual([
			['topics', 'news'],
			['topics', 'travel'],
		]);
	});

	it('submits the checkboxes it renders from options under its name', async () => {
		const host = document.createElement('form');
		document.body.append(host);
		createRoot(host).render(
			<RuiCheckboxGroup
				value={['travel']}
				name="topics"
				label="Topics"
				options={[
					{ value: 'news', label: 'News' },
					{ value: 'travel', label: 'Travel' },
				]}
			/>,
		);
		await settled();

		expect([...new FormData(host).entries()]).toEqual([['topics', 'travel']]);
	});
	it('gives a checkbox inserted into a connected group its name and selection', async () => {
		const host = document.createElement('form');
		document.body.append(host);
		createRoot(host).render(
			<RuiCheckboxGroup value={['news', 'food']} name="topics" label="Topics">
				<RuiCheckboxGroupControl>
					<RuiCheckbox value="news">News</RuiCheckbox>
				</RuiCheckboxGroupControl>
			</RuiCheckboxGroup>,
		);
		await settled();
		const staging = document.createElement('div');
		createRoot(staging).render(<RuiCheckbox value="food">Food</RuiCheckbox>);
		await settled();

		host.querySelector('rui-checkbox-group [role="group"], rui-checkbox-group')!.append(staging.firstElementChild!);
		await settled();

		const food = [...host.querySelectorAll<RuiCheckboxElement>('rui-checkbox')].find(
			(box) => box.value === 'food',
		)!;
		expect([food.name, food.checked]).toEqual(['topics', true]);
		expect([...new FormData(host).entries()]).toEqual([
			['topics', 'news'],
			['topics', 'food'],
		]);
	});
});

describe('RuiCheckboxGroup over hand-written markup', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('reports the value of the host, not the default of an input its checkbox has not bound yet', async () => {
		await customElements.whenDefined('rui-checkbox-group');
		await customElements.whenDefined('rui-checkbox');
		const group = document.createElement('rui-checkbox-group') as HTMLElement & { value: string[] };
		group.innerHTML = `<rui-checkbox value="melee"><input type="checkbox" data-ref="input" data-rui-control /></rui-checkbox>`;
		document.body.append(group);

		group.querySelector('input')!.click();
		await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

		expect(group.value).toEqual(['melee']);
	});
});

describe('RuiCheckboxGroup option descriptions', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	const view = (options: RuiCheckboxOption[]) => <RuiCheckboxGroup name="topics" label="Topics" options={options} />;

	const boxesOf = (host: ParentNode) => Array.from(host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));

	it('names a checkbox by its label and describes it by its description', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		createRoot(host).render(
			view([
				{ value: 'news', label: 'News', description: 'One email a week' },
				{ value: 'travel', label: 'Travel' },
			]),
		);
		await settled();

		const [news, travel] = boxesOf(host);
		await expect.element(news).toHaveAccessibleName('News');
		await expect.element(news).toHaveAccessibleDescription('One email a week');
		await expect.element(travel).toHaveAccessibleName('Travel');
		expect(travel.hasAttribute('aria-describedby')).toBe(false);
	});

	it('follows the descriptions a later render adds and removes', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		const root = createRoot(host);
		root.render(view([{ value: 'news', label: 'News', description: 'One email a week' }]));
		await settled();

		root.render(
			view([
				{ value: 'news', label: 'News' },
				{ value: 'travel', label: 'Travel', description: 'Monthly deals' },
			]),
		);
		await settled();

		const [news, travel] = boxesOf(host);
		expect(news.hasAttribute('aria-describedby')).toBe(false);
		await expect.element(travel).toHaveAccessibleDescription('Monthly deals');
	});

	it('leaves the description and error links of an enclosing field on the group', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		createRoot(host).render(
			<RuiField>
				<RuiCheckboxGroup
					name="topics"
					label="Topics"
					options={[{ value: 'news', label: 'News', description: 'One email a week' }]}
				/>
				<RuiFieldDescription>Unsubscribe any time</RuiFieldDescription>
				<RuiFieldError error="Pick a topic" />
			</RuiField>,
		);
		await settled();

		await expect.element(boxesOf(host)[0]).toHaveAccessibleDescription('One email a week');
		await expect
			.element(host.querySelector('[role="group"]') as HTMLElement)
			.toHaveAccessibleDescription('Unsubscribe any time Pick a topic');
	});
});
