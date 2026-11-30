import { afterEach, describe, expect, it } from 'vitest';
import { createRoot } from '@ecopages/jsx';
import { userEvent } from 'storybook/test';
import { RuiCheckbox } from '../checkbox';
import { RuiCheckbox as RuiCheckboxElement } from '../checkbox/checkbox.script';
import { RuiCheckboxGroup, RuiCheckboxGroupControl } from './checkbox-group';
import { RuiCheckboxGroup as RuiCheckboxGroupElement } from './checkbox-group.script';
void RuiCheckboxElement;
void RuiCheckboxGroupElement;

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
