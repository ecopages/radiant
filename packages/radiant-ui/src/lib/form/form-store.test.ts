import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import type { FormContextValue } from './form-context';
import type { FormStateStore, NativeValidity } from './form-state-store';
import { FormStore } from './form-store';
import { createRulesResolver } from './resolvers';
import type { FieldError, Resolver } from './types';

describe('FormStore', () => {
	it('validates required rules for registered fields', async () => {
		const store = new FormStore({ mode: 'onSubmit', defaultValues: { email: '' } });
		store.register({
			element: document.createElement('div'),
			name: 'email',
			rules: { required: 'Email is required' },
			getValue: () => '',
			setValue: () => {},
		});

		store.isSubmitted = true;
		const valid = await store.validateAll();

		expect(valid).toBe(false);
		expect(store.getFieldError('email')).toBe('Email is required');
		expect(store.shouldDisplayFieldError('email')).toBe(true);
	});

	describe('control validity', () => {
		it('adds a native error from an invalid control', async () => {
			const store = new FormStore<{ code: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => 'ab',
				setValue: () => {},
				getValidity: () => ({ type: 'tooShort', message: 'Enter all 6 characters' }),
			});

			expect(await store.validateAll()).toBe(false);
			expect(store.errors.code).toEqual({ type: 'tooShort', message: 'Enter all 6 characters' });
		});

		it('reports an invalid control without inventing a message', async () => {
			const store = new FormStore<{ code: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => 'ab',
				setValue: () => {},
				getValidity: () => ({ type: 'customError' }),
			});

			expect(await store.validate(['code'])).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('code')).toBeUndefined();
			expect(store.errors.code).toEqual({ type: 'customError', message: undefined });
		});

		it('lets a rule message win over the control message', async () => {
			const store = new FormStore<{ code: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'code',
				rules: { required: 'Code is required' },
				getValue: () => '',
				setValue: () => {},
				getValidity: () => ({ type: 'customError', message: 'Native message' }),
			});

			await store.validateAll();
			expect(store.errors.code).toEqual({ type: 'validation', message: 'Code is required' });
		});

		it('is not disabled by a custom resolver', async () => {
			const store = new FormStore<{ code: string }>({ resolver: async () => ({ values: {}, errors: {} }) });
			store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => 'ab',
				setValue: () => {},
				getValidity: () => ({ type: 'customError', message: 'Too short' }),
			});

			expect(await store.validateAll()).toBe(false);
			expect(await store.validate(['code'])).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('code')).toBe('Too short');
		});

		it('uses the control message when the resolver error has none', async () => {
			const store = new FormStore<{ code: string }>({
				resolver: async () => ({ values: {}, errors: { code: { type: 'custom' } } }),
			});
			store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => 'ab',
				setValue: () => {},
				getValidity: () => ({ type: 'customError', message: 'Too short' }),
			});

			expect(await store.validate(['code'])).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('code')).toBe('Too short');
			expect(await store.validateAll()).toBe(false);
			expect(store.errors.code).toEqual({ type: 'customError', message: 'Too short' });
		});

		it('clears the error once the control is valid', async () => {
			const store = new FormStore<{ code: string }>();
			let validity: NativeValidity | null = { type: 'customError', message: 'Too short' };
			store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => 'ab',
				setValue: () => {},
				getValidity: () => validity,
			});
			await store.validateAll();
			validity = null;

			expect(await store.validate(['code'])).toEqual({ outcome: 'passed' });
			expect(store.getFieldError('code')).toBeUndefined();
		});

		it('ignores a control that reports no validity', async () => {
			const store = new FormStore<{ code: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => 'ab',
				setValue: () => {},
				getValidity: () => null,
			});

			expect(await store.validateAll()).toBe(true);
		});
	});

	describe('reset', () => {
		function registerField(store: FormStore<{ qty: number | null }>, defaultValue: unknown) {
			let current: unknown = null;
			const setValue = vi.fn((next: unknown) => {
				current = next;
			});
			store.register({ element: document.createElement('div'), name: 'qty', getValue: () => current, setValue });
			store.updateFieldOptions('qty', { defaultValue });
			return setValue;
		}

		it('restores the form defaultValues for a field without its own default', () => {
			const store = new FormStore<{ qty: number | null }>({ mode: 'onSubmit', defaultValues: { qty: 1 } });
			const setValue = registerField(store, null);
			store.setValue('qty', 5);

			store.reset();

			expect(store.getValues().qty).toBe(1);
			expect(setValue).toHaveBeenLastCalledWith(1);
		});

		it('lets an explicit field default win over the form defaultValues', () => {
			const store = new FormStore<{ qty: number | null }>({ mode: 'onSubmit', defaultValues: { qty: 1 } });
			registerField(store, 3);
			store.setValue('qty', 5);

			store.reset();

			expect(store.getValues().qty).toBe(3);
		});

		it('stops using a field default that was later removed', () => {
			const store = new FormStore<{ qty: number | null }>({ mode: 'onSubmit', defaultValues: { qty: 1 } });
			const setValue = registerField(store, 3);
			store.updateFieldOptions('qty', { defaultValue: null });
			store.setValue('qty', 5);

			store.reset();

			expect(store.getValues().qty).toBe(1);
			expect(setValue).toHaveBeenLastCalledWith(1);
		});
	});

	describe('register', () => {
		function makeField(name: string) {
			let current: unknown;
			return {
				element: document.createElement('div'),
				name,
				getValue: () => current,
				setValue: vi.fn((next: unknown) => (current = next)),
			};
		}

		it('keeps the form default when the field registers with a null default', () => {
			const store = new FormStore<{ qty: number | null }>({ mode: 'onSubmit', defaultValues: { qty: 1 } });
			const field = makeField('qty');
			store.register({ ...field, defaultValue: null });

			expect(store.getValues().qty).toBe(1);
			expect(field.setValue).toHaveBeenLastCalledWith(1);
		});

		it('does not seed null into the store for a field with no default', () => {
			const store = new FormStore<{ qty: number | null }>({ mode: 'onSubmit' });
			const field = makeField('qty');
			store.register({ ...field, defaultValue: null });

			expect(field.setValue).toHaveBeenLastCalledWith(undefined);
		});

		it('picks up a form default set after the field registered', () => {
			const store = new FormStore<{ qty: number | null }>({ mode: 'onSubmit' });
			const field = makeField('qty');
			store.register({ ...field, defaultValue: null });
			store.updateOptions({ mode: 'onSubmit', defaultValues: { qty: 1 } });
			store.reset();

			expect(store.getValues().qty).toBe(1);
		});
	});

	describe('a judged path whose control registers or reports again', () => {
		type Fact = NativeValidity | null | undefined;
		const tooShort: NativeValidity = { type: 'tooShort', message: 'Enter all 6 characters' };
		const valueMissing: NativeValidity = { type: 'valueMissing', message: 'Fill this in' };
		const fromTheApp: NativeValidity = { type: 'customError', message: 'From the app' };
		const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

		/** An async resolver that answers `answer(values)` and counts its calls. */
		function asyncResolver(
			answer: (values: Record<string, unknown>) => Partial<Record<string, FieldError>> = () => ({}),
		) {
			return vi.fn<Resolver>(async (values) => {
				await settled();
				return { values: {}, errors: answer(values) };
			});
		}

		function control(store: FormStore, name: string, validity: { current: Fact }, disabled = { current: false }) {
			let value: unknown;
			return store.register({
				element: document.createElement('div'),
				name,
				getValue: () => value,
				setValue: (next) => (value = next),
				getValidity: () => validity.current,
				getDisabled: () => disabled.current,
			});
		}

		it('shows no old resolver error for a control registered again after a submission passed', async () => {
			const resolver = asyncResolver((values) =>
				values.c !== undefined && values.c !== values.p ? { c: { type: 'match', message: 'match' } } : {},
			);
			const store = new FormStore({ defaultValues: { p: 'a', c: 'b' }, resolver });
			let p = '';
			let c = '';
			const field = (name: string, read: () => string, write: (next: string) => void) =>
				store.register({
					element: document.createElement('div'),
					name,
					getValue: read,
					setValue: (next) => write(next as string),
				});
			field(
				'p',
				() => p,
				(next) => (p = next),
			);
			const first = field(
				'c',
				() => c,
				(next) => (c = next),
			);
			await store.handleSubmit(
				() => {},
				() => {},
			);
			expect(store.getFieldError('c')).toBe('match');
			first.unregister();
			p = 'b';
			await store.handleFieldChange('p');
			await store.handleSubmit(
				() => {},
				() => {},
			);

			field(
				'c',
				() => c,
				(next) => (c = next),
			);
			await settled();

			expect(store.getFieldError('c')).toBeUndefined();
			expect(resolver).toHaveBeenCalledTimes(3);
		});

		it('drops an error from a reported fact once the control loads as valid', async () => {
			const resolver = asyncResolver();
			const store = new FormStore({ defaultValues: { code: '' }, resolver });
			store.reportNative({ code: fromTheApp });
			const validity: { current: Fact } = { current: undefined };
			const handle = control(store, 'code', validity);
			await store.validate(['code']);
			expect(store.getFieldError('code')).toBe('From the app');

			validity.current = null;
			handle.refresh();

			expect(store.getFieldError('code')).toBeUndefined();
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('shows the error of a control that loads as invalid', async () => {
			const resolver = asyncResolver();
			const store = new FormStore({ defaultValues: { code: '' }, resolver });
			const validity: { current: Fact } = { current: undefined };
			const handle = control(store, 'code', validity);
			await store.validate(['code']);

			validity.current = tooShort;
			handle.refresh();

			expect(store.errors.code).toEqual(tooShort);
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('keeps a resolver message over the native error of a control that loads', async () => {
			const resolver = asyncResolver(() => ({ code: { type: 'taken', message: 'Taken' } }));
			const store = new FormStore({ defaultValues: { code: '' }, resolver });
			const validity: { current: Fact } = { current: undefined };
			const handle = control(store, 'code', validity);
			await store.validate(['code']);

			validity.current = tooShort;
			handle.refresh();

			expect(store.getFieldError('code')).toBe('Taken');
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('shows the resolver error without a message again once the native error over it goes away', async () => {
			const resolver = asyncResolver(() => ({ code: { type: 'taken' } }));
			const store = new FormStore({ defaultValues: { code: '' }, resolver });
			const validity: { current: Fact } = { current: tooShort };
			const handle = control(store, 'code', validity);
			await store.validate(['code']);
			expect(store.errors.code).toEqual(tooShort);

			validity.current = null;
			handle.refresh();

			expect(store.errors.code).toEqual({ type: 'taken' });
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('follows the control of a removed row whose path a new row takes', async () => {
			const resolver = asyncResolver();
			const store = new FormStore({ defaultValues: { rows: ['', ''] }, resolver });
			const removed = control(store, 'rows.1', { current: valueMissing });
			await store.handleSubmit(
				() => {},
				() => {},
			);
			expect(store.errors['rows.1']).toEqual(valueMissing);
			removed.unregister();

			const added = control(store, 'rows.1', { current: null });
			expect(store.errors['rows.1']).toBeUndefined();
			added.unregister();
			control(store, 'rows.1', { current: tooShort });

			expect(store.errors['rows.1']).toEqual(tooShort);
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('leaves a disabled path as it is and follows it once enabled again', async () => {
			const resolver = asyncResolver();
			const store = new FormStore({ defaultValues: { code: '' }, resolver });
			const validity: { current: Fact } = { current: tooShort };
			const disabled = { current: false };
			const handle = control(store, 'code', validity, disabled);
			await store.validate(['code']);

			disabled.current = true;
			validity.current = null;
			handle.refresh();
			expect(store.errors.code).toEqual(tooShort);
			expect(store.getState().isValid).toBe(true);

			disabled.current = false;
			handle.refresh();

			expect(store.errors.code).toBeUndefined();
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('does not start validation at a new name just because a refresh added an error', async () => {
			const resolver = asyncResolver();
			const store = new FormStore({ defaultValues: { a: '' }, resolver });
			const validity: { current: Fact } = { current: null };
			const handle = control(store, 'a', validity);
			await store.validate(['a']);
			validity.current = tooShort;
			handle.refresh();
			handle.rename('b');

			store.reportNative({ b: null });
			expect(store.errors.b).toEqual(tooShort);
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('carries the resolver error under a native error to the new name', async () => {
			const resolver = asyncResolver((values) => (values.a === '' ? { a: { type: 'taken' } } : {}));
			const store = new FormStore({ defaultValues: { a: '' }, resolver });
			const validity: { current: Fact } = { current: tooShort };
			const handle = control(store, 'a', validity);
			await store.validate(['a']);

			handle.rename('b');
			validity.current = null;
			handle.refresh();

			expect(store.errors.b).toEqual({ type: 'taken' });
			expect(store.errors.a).toBeUndefined();
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('follows each control when two rows swap names', async () => {
			const resolver = asyncResolver();
			const store = new FormStore({ defaultValues: { rows: ['', ''] }, resolver });
			const firstValidity: { current: Fact } = { current: tooShort };
			const first = control(store, 'rows.0', firstValidity);
			const second = control(store, 'rows.1', { current: valueMissing });
			await store.handleSubmit(
				() => {},
				() => {},
			);

			first.rename('rows.1');
			second.rename('rows.0');
			expect(store.errors['rows.0']).toEqual(valueMissing);
			expect(store.errors['rows.1']).toEqual(tooShort);
			firstValidity.current = null;
			first.refresh();
			second.refresh();

			expect(store.errors['rows.0']).toEqual(valueMissing);
			expect(store.errors['rows.1']).toBeUndefined();
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('shows a cleared native error again when the control reports, but not a cleared resolver error', async () => {
			const resolver = asyncResolver((values) =>
				values.b === '' ? { b: { type: 'taken', message: 'Taken' } } : {},
			);
			const store = new FormStore({ defaultValues: { a: '', b: '' }, resolver });
			const a = control(store, 'a', { current: tooShort });
			const b = control(store, 'b', { current: tooShort });
			await store.handleSubmit(
				() => {},
				() => {},
			);

			store.clearErrors();
			a.refresh();
			b.refresh();

			expect(store.errors.a).toEqual(tooShort);
			expect(store.errors.b).toEqual(tooShort);
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('resolves passed for a validation whose subscriber registers a valid control', async () => {
			const resolver = asyncResolver();
			const store = new FormStore({ defaultValues: { code: '' }, resolver });
			store.reportNative({ code: fromTheApp });
			const stop = store.subscribe(() => {
				stop();
				control(store, 'code', { current: null });
			});

			await expect(store.validate(['code'])).resolves.toEqual({ outcome: 'passed' });
			expect(store.errors.code).toBeUndefined();
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('keeps the last validation as the baseline for an unchanged change event', async () => {
			const resolver = asyncResolver();
			const store = new FormStore({ defaultValues: { code: '' }, mode: 'onChange', resolver });
			const validity: { current: Fact } = { current: tooShort };
			const handle = control(store, 'code', validity);
			await store.validate(['code']);
			validity.current = null;
			handle.refresh();
			expect(store.errors.code).toBeUndefined();

			validity.current = { ...tooShort, message: 'Enter 2 more' };
			await store.handleFieldChange('code');

			expect(store.getFieldError('code')).toBeUndefined();
			handle.refresh();
			expect(store.getFieldError('code')).toBe('Enter 2 more');
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('keeps a failed validation invalid when a subscriber clears the error', async () => {
			const store = new FormStore({ resolver: asyncResolver(() => ({ code: { type: 'taken' } })) });
			const stop = store.subscribe(() => {
				stop();
				store.clearErrors();
			});
			await expect(store.validate(['code'])).resolves.toEqual({ outcome: 'invalid' });
		});

		it('leaves a cleared error alone on an unchanged change event', async () => {
			const resolver = asyncResolver();
			const store = new FormStore({ defaultValues: { code: '' }, resolver, mode: 'onChange' });
			control(store, 'code', { current: tooShort });
			await store.validate(['code']);
			store.clearErrors('code');
			await store.handleFieldChange('code');
			expect(store.errors).toEqual({});
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('follows a validated control that remounts during whole-form validation', async () => {
			const resolver = asyncResolver();
			const store = new FormStore({ defaultValues: { code: '' }, resolver });
			const handle = control(store, 'code', { current: null });
			await store.validate(['code']);
			handle.unregister();
			const whole = store.validate();
			control(store, 'code', { current: tooShort });
			await expect(whole).resolves.toEqual({ outcome: 'invalid' });
			expect(store.errors.code).toEqual(tooShort);
			expect(resolver).toHaveBeenCalledTimes(2);
		});

		it.each([false, true])('on path rejection applies only an actual refresh (refreshed = %s)', async (refresh) => {
			const resolver = asyncResolver();
			resolver.mockRejectedValueOnce(new Error('down'));
			const store = new FormStore({ defaultValues: { code: '' }, resolver });
			const validity: { current: Fact } = { current: null };
			const handle = control(store, 'code', validity);
			const validation = store.validate(['code']);
			validity.current = tooShort;
			if (refresh) {
				handle.refresh();
			}
			await expect(validation).rejects.toThrow('down');
			expect(store.errors.code).toEqual(refresh ? tooShort : undefined);
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('leaves a path whose validation is pending to that validation', async () => {
			const resolver = asyncResolver(() => ({ code: { type: 'taken', message: 'Taken' } }));
			const store = new FormStore({ defaultValues: { code: '' }, resolver });
			const validity: { current: Fact } = { current: tooShort };
			const handle = control(store, 'code', validity);
			await store.validate(['code']);
			resolver.mockImplementation(async () => {
				await settled();
				return { values: {}, errors: {} };
			});
			const validation = store.validate(['code']);

			handle.refresh();
			expect(store.getFieldError('code')).toBe('Taken');

			await expect(validation).resolves.toEqual({ outcome: 'invalid' });
			expect(store.errors.code).toEqual(tooShort);
			expect(resolver).toHaveBeenCalledTimes(2);
		});

		it('leaves the error alone when a removed control reports again', async () => {
			const resolver = asyncResolver();
			const store = new FormStore({ defaultValues: { code: '' }, resolver });
			const handle = control(store, 'code', { current: tooShort });
			await store.validate(['code']);
			handle.unregister();

			handle.refresh();

			expect(store.errors.code).toEqual(tooShort);
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('leaves a path that was never validated alone', async () => {
			const resolver = asyncResolver();
			const store = new FormStore({ defaultValues: { code: '' }, resolver });

			control(store, 'code', { current: tooShort }).refresh();
			await settled();

			expect(store.errors.code).toBeUndefined();
			expect(resolver).not.toHaveBeenCalled();
		});
	});

	describe('a validation that answers after the store moved on', () => {
		const settled = () => new Promise((resolve) => setTimeout(resolve, 0));
		const required = (values: Record<string, unknown>): Partial<Record<string, FieldError>> =>
			values.code ? {} : { code: { type: 'required', message: 'Required' } };

		/** A resolver whose calls each wait until the test answers them, in any order, or rejects them. */
		function heldResolver() {
			const answers: Array<(reject?: boolean, errors?: Partial<Record<string, FieldError>>) => void> = [];
			const resolver = vi.fn<Resolver>(
				(values) =>
					new Promise((resolve, fail) =>
						answers.push((reject, errors = required(values)) =>
							reject ? fail(new Error('resolver down')) : resolve({ values: {}, errors }),
						),
					),
			);
			return { resolver, answers };
		}

		function typed(store: FormStore, initial = '') {
			let value = initial;
			store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => value,
				setValue: (next) => (value = next as string),
			});
			return (next: string) => {
				value = next;
				return store.handleFieldChange('code');
			};
		}

		it('keeps the submit failure when a control brings an edit while the submit waits', async () => {
			const { resolver, answers } = heldResolver();
			const store = new FormStore({ defaultValues: { code: '' }, resolver });
			let value = '';
			let edited = false;
			const handle = store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => value,
				setValue: (next) => (value = next as string),
				getEdited: () => edited,
			});
			const onValid = vi.fn();
			const submission = store.handleSubmit(onValid, () => {});

			value = '123456';
			edited = true;
			handle.refresh();
			answers[1]();
			await settled();
			answers[0]();
			await submission;

			expect(store.getFieldError('code')).toBe('Required');
			expect(onValid).not.toHaveBeenCalled();
			expect(resolver).toHaveBeenCalledTimes(2);
		});

		it('keeps a report for a stored value with no control when the submit rejects', async () => {
			const { resolver, answers } = heldResolver();
			const store = new FormStore({ defaultValues: { code: '' }, resolver });
			const onInvalid = vi.fn();
			const submission = store.handleSubmit(() => {}, onInvalid);
			store.reportNative({ code: { type: 'tooShort' } });
			answers[0](true);
			await submission;

			expect(onInvalid).toHaveBeenCalledWith({ code: { type: 'tooShort' } }, new Error('resolver down'));
			store.reportNative({ code: null });
			expect(store.errors).toEqual({});
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('shows a fact reported during a submission whose resolver rejects', async () => {
			const resolver = vi.fn<Resolver>(async () => {
				await settled();
				throw new Error('resolver down');
			});
			const store = new FormStore({ defaultValues: { code: '' }, resolver });
			store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => '',
				setValue: () => {},
				getValidity: () => undefined,
			});
			const onError = (event: ErrorEvent) => event.preventDefault();
			window.addEventListener('error', onError);
			const onInvalid = vi.fn();
			const submission = store.handleSubmit(() => {}, onInvalid);

			store.reportNative({ code: { type: 'customError', message: 'From the app' } });
			await submission;
			await settled();
			window.removeEventListener('error', onError);

			expect(store.getFieldError('code')).toBe('From the app');
			expect(resolver).toHaveBeenCalledTimes(2);
		});

		describe('a path check cannot approve a whole submission', () => {
			const denied = { code: { type: 'remote', message: 'Denied' } };

			function start(initial: unknown = 'first') {
				const { resolver, answers } = heldResolver();
				const store = new FormStore({ defaultValues: { code: initial }, resolver });
				let value = initial;
				let disabled = false;
				let validity: NativeValidity | null | undefined;
				const register = () =>
					store.register({
						element: document.createElement('div'),
						name: 'code',
						getValue: () => value,
						setValue: () => {},
						getDisabled: () => disabled,
						getValidity: () => validity,
					});
				const handle = register();
				const onValid = vi.fn();
				const onInvalid = vi.fn();
				const submission = store.handleSubmit(onValid, onInvalid);
				return {
					store,
					resolver,
					answers,
					handle,
					register,
					onValid,
					onInvalid,
					submission,
					change(next: unknown) {
						value = next;
					},
					disable: (next: boolean) => (disabled = next),
					setValidity: (next: NativeValidity | null) => (validity = next),
					async check(errors: Partial<Record<string, FieldError>> = {}) {
						resolver.mockResolvedValueOnce({ values: {}, errors });
						await store.validate(['code']);
					},
					async finish(errors: Partial<Record<string, FieldError>> = denied) {
						answers[0](false, errors);
						await submission;
					},
				};
			}

			const afterPass: Record<string, (run: ReturnType<typeof start>) => void | Promise<void>> = {
				'a live edit': (run) => run.change('second'),
				'a subscriber edit': (run) => {
					run.store.subscribe(() => run.change('second'));
				},
				'a remount': (run) => {
					run.handle.unregister();
					run.register();
				},
				'a pending check': (run) => {
					void run.store.validate(['code']);
				},
				'a rejected check': async (run) => {
					run.resolver.mockRejectedValueOnce(new Error('down'));
					await expect(run.store.validate(['code'])).rejects.toThrow('down');
				},
				'a disabled check': async (run) => {
					run.disable(true);
					await run.store.validate(['code']);
					run.disable(false);
				},
				'a resolver replacement': (run) => run.store.updateOptions({ resolver: createRulesResolver() }),
			};

			it.each(Object.entries(afterPass))('keeps the whole-form failure after %s', async (_, act) => {
				const run = start();
				await run.check();
				await act(run);
				await run.finish();
				expect(run.onValid).not.toHaveBeenCalled();
				expect(run.onInvalid).toHaveBeenCalledWith(denied);
			});

			it('does not treat an error on another field as approval', async () => {
				const run = start();
				await run.check({ other: { type: 'required' } });
				await run.finish();
				expect(run.onValid).not.toHaveBeenCalled();
				expect(run.onInvalid).toHaveBeenCalledWith(denied);
			});

			it('does not trust an object that changed in place after the path check', async () => {
				const date = new Date(0);
				const run = start(date);
				await run.check();
				date.setTime(3000);
				await run.finish();
				expect(run.onValid).not.toHaveBeenCalled();
				expect(run.onInvalid).toHaveBeenCalledWith(denied);
			});

			it.each(['clearErrors', 'successful validation'])('never restores a path error after %s', async (step) => {
				const run = start();
				await run.check(denied);
				if (step === 'clearErrors') {
					run.store.clearErrors();
				} else {
					run.resolver.mockResolvedValueOnce({ values: {}, errors: {} });
					await run.store.validate();
				}
				await run.finish({});
				expect(run.store.errors).toEqual({});
				expect(run.onValid).toHaveBeenCalledTimes(1);
			});

			it('records the native type the whole form saw for an unchanged change event', async () => {
				const run = start();
				run.setValidity({ type: 'tooShort' });
				await run.check(denied);
				await run.finish({});
				run.resolver.mockResolvedValueOnce({ values: {}, errors: {} });
				await run.store.handleFieldChange('code');
				expect(run.resolver).toHaveBeenCalledTimes(2);
			});

			it('still rejects when a subscriber clears a native error and edits the control', async () => {
				const run = start();
				run.setValidity({ type: 'tooShort' });
				const stop = run.store.subscribe(() => {
					stop();
					run.setValidity(null);
					run.handle.refresh();
					run.change('second');
				});
				await run.finish({});
				expect(run.onValid).not.toHaveBeenCalled();
				expect(run.onInvalid).toHaveBeenCalledTimes(1);
				expect(run.store.errors).toEqual({});
			});

			it('includes a native report in onInvalid even while its own validation waits', async () => {
				const run = start();
				const fact = { type: 'customError', message: 'From the app' };
				run.store.reportNative({ code: fact });
				run.answers[0](true);
				await run.submission;
				expect(run.onInvalid).toHaveBeenCalledWith({ code: fact }, new Error('resolver down'));
				expect(run.resolver).toHaveBeenCalledTimes(2);
				run.answers[1]();
				await settled();
			});

			it('does not invent a report when a submit rejects', async () => {
				const run = start();
				run.setValidity({ type: 'tooShort' });
				run.answers[0](true);
				await run.submission;
				expect(run.store.errors).toEqual({});
			});

			it('discards a pending refresh when its error is cleared before rejection', async () => {
				const run = start();
				run.setValidity({ type: 'tooShort' });
				run.handle.refresh();
				run.store.clearErrors('code');
				run.answers[0](true);
				await run.submission;
				expect(run.store.errors).toEqual({});
			});

			it('does not block a refresh in a reset form on the old submit', async () => {
				const run = start();
				run.store.reset();
				await run.check();
				run.setValidity({ type: 'tooShort' });
				run.handle.refresh();
				expect(run.store.errors.code?.type).toBe('tooShort');
				run.answers[0](true);
				await run.submission;
			});
		});

		describe('a submission whose older whole-form answer comes last', () => {
			async function submitAfter(
				steps: (
					type: (next: string) => Promise<void>,
					store: FormStore,
					answers: Array<() => void>,
				) => Promise<void>,
				options: { reValidateMode?: 'onBlur'; validity?: { current: NativeValidity | null } } = {},
			) {
				const { resolver, answers } = heldResolver();
				const store = new FormStore({
					defaultValues: { code: '' },
					resolver,
					reValidateMode: options.reValidateMode,
				});
				let value = '';
				store.register({
					element: document.createElement('div'),
					name: 'code',
					getValue: () => value,
					setValue: (next) => (value = next as string),
					getValidity: options.validity && (() => options.validity?.current ?? null),
				});
				const type = (next: string) => {
					value = next;
					return store.handleFieldChange('code');
				};
				const onValid = vi.fn();
				const onInvalid = vi.fn();
				const submission = store.handleSubmit(onValid, onInvalid);
				await steps(type, store, answers);
				answers[0]();
				await submission;
				return { onValid, onInvalid, store };
			}

			async function typePassing(type: (next: string) => Promise<void>, answers: Array<() => void>) {
				const run = type('abc');
				answers[1]();
				await run;
			}

			it('requires whole-form approval even if the latest edit passed a path check', async () => {
				const { onValid, onInvalid } = await submitAfter((type, _store, answers) => typePassing(type, answers));

				expect(onValid).not.toHaveBeenCalled();
				expect(onInvalid).toHaveBeenCalledTimes(1);
			});

			it('rejects the submission when the form was reset after that run passed', async () => {
				const { onValid, onInvalid } = await submitAfter(async (type, store, answers) => {
					await typePassing(type, answers);
					store.reset();
				});

				expect(onValid).not.toHaveBeenCalled();
				expect(onInvalid).toHaveBeenCalledTimes(1);
			});

			it('rejects the submission when a value typed after that run still waits for its own', async () => {
				const { onValid, onInvalid } = await submitAfter(async (type, _store, answers) => {
					await typePassing(type, answers);
					void type('a');
				});

				expect(onValid).not.toHaveBeenCalled();
				expect(onInvalid).toHaveBeenCalledTimes(1);
			});

			it('rejects the submission when a value typed after that run is not validated', async () => {
				const { onValid, onInvalid } = await submitAfter(
					async (type, store, answers) => {
						await type('abc');
						const blur = store.handleFieldBlur('code');
						answers[1]();
						await blur;
						await type('a');
					},
					{ reValidateMode: 'onBlur' },
				);

				expect(onValid).not.toHaveBeenCalled();
				expect(onInvalid).toHaveBeenCalledTimes(1);
			});

			it('rejects the submission when the control turned invalid after that run passed', async () => {
				const validity: { current: NativeValidity | null } = { current: null };
				const { onValid, onInvalid, store } = await submitAfter(
					async (type, _store, answers) => {
						await typePassing(type, answers);
						validity.current = { type: 'tooShort', message: 'Enter all 6 characters' };
					},
					{ validity },
				);

				expect(onValid).not.toHaveBeenCalled();
				expect(onInvalid).toHaveBeenCalledTimes(1);
				expect(store.getFieldError('code')).toBe('Required');
			});
		});

		it('rejects a submission whose resolver answers while a value typed during it waits for its own', async () => {
			const { resolver, answers } = heldResolver();
			const store = new FormStore({ defaultValues: { code: '' }, resolver });
			const type = typed(store);
			const onValid = vi.fn();
			const onInvalid = vi.fn();
			const submission = store.handleSubmit(onValid, onInvalid);

			void type('a');
			answers[0]();
			await submission;

			expect(onValid).not.toHaveBeenCalled();
			expect(onInvalid).toHaveBeenCalledTimes(1);
			answers[1]();
			await settled();
			expect(store.getFieldError('code')).toBeUndefined();
			expect(resolver).toHaveBeenCalledTimes(2);
		});

		it('takes the whole-form verdict over a newer run of the path that rejected', async () => {
			const { resolver, answers } = heldResolver();
			const store = new FormStore({ defaultValues: { code: '' }, resolver });
			const type = typed(store);
			const first = store.validate(['code']);
			answers[0]();
			await first;
			expect(store.getFieldError('code')).toBe('Required');
			await type('ok');
			const onError = (event: ErrorEvent) => event.preventDefault();
			window.addEventListener('error', onError);

			const whole = store.validate();
			const path = store.validate(['code']);
			answers[2](true);
			await expect(path).rejects.toThrow('resolver down');
			answers[1]();

			await expect(whole).resolves.toEqual({ outcome: 'passed' });
			window.removeEventListener('error', onError);
			expect(store.getFieldError('code')).toBeUndefined();
		});

		it('writes the answer for the value it was given when a value is typed while it waits', async () => {
			const { resolver, answers } = heldResolver();
			const store = new FormStore({ defaultValues: { code: '' }, resolver });
			const type = typed(store);
			const first = store.validate(['code']);
			answers[0]();
			await first;
			await type('a');
			const validation = store.validate(['code']);

			await type('');
			answers[1]();

			await expect(validation).resolves.toEqual({ outcome: 'passed' });
			expect(store.getFieldError('code')).toBeUndefined();
			expect(resolver).toHaveBeenCalledTimes(2);
		});

		it('writes the verdict of a path with a disabled field inside it', async () => {
			const resolver = vi.fn<Resolver>(async () => ({
				values: {},
				errors: { address: { type: 'incomplete', message: 'Incomplete' } },
			}));
			const store = new FormStore({ defaultValues: { address: { zip: '' } }, resolver });
			store.register({
				element: document.createElement('div'),
				name: 'address.zip',
				getValue: () => '1',
				setValue: () => {},
				getDisabled: () => true,
			});

			await expect(store.validate(['address'])).resolves.toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('address')).toBe('Incomplete');
		});

		it('writes the verdict of a control that reads a new object each time', async () => {
			class Money {
				constructor(readonly amount: number) {}
			}
			const resolver = vi.fn<Resolver>(async () => ({
				values: {},
				errors: { price: { type: 'min', message: 'Too low' } },
			}));
			const store = new FormStore({ resolver });
			store.register({
				element: document.createElement('div'),
				name: 'price',
				getValue: () => new Money(5),
				setValue: () => {},
			});

			await expect(store.validate(['price'])).resolves.toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('price')).toBe('Too low');
		});

		it('leaves a control that reports while its path is validated to the pending validation', async () => {
			const { resolver, answers } = heldResolver();
			const store = new FormStore({ defaultValues: { code: '' }, resolver });
			const validity: { current: NativeValidity | null } = { current: null };
			const handle = store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => 'x',
				setValue: () => {},
				getValidity: () => validity.current,
			});
			const validation = store.validate();

			validity.current = { type: 'tooShort', message: 'Enter all 6 characters' };
			handle.refresh();
			expect(store.errors.code).toBeUndefined();
			answers[0]();

			await expect(validation).resolves.toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('code')).toBe('Enter all 6 characters');
		});
	});

	describe('FormStateStore', () => {
		it('satisfies the interface and is the type of the form context store', () => {
			expectTypeOf<FormStore>().toExtend<FormStateStore>();
			expectTypeOf<FormContextValue['store']>().toEqualTypeOf<FormStateStore | undefined>();
		});

		it('reads values and keeps a snapshot stable until state changes', () => {
			const store = new FormStore({ defaultValues: { title: 'A' } });
			const first = store.getSnapshot();

			expect(store.getValue('title')).toBe('A');
			expect(store.getSnapshot()).toBe(first);

			store.setValue('title', 'B');

			expect(store.getSnapshot()).not.toBe(first);
			expect(store.getSnapshot().values).toEqual({ title: 'B' });
			expect(first.values).toEqual({ title: 'A' });
		});

		it('keeps the snapshot in step with direct assignment to values and with setErrors', () => {
			const store = new FormStore<{ a: string }>();
			const first = store.getSnapshot();

			store.setErrors('server', { a: { message: 'x' } });
			expect(store.getSnapshot().errors).toEqual({ a: { message: 'x' } });
			store.values = { a: 'y' };
			expect(store.getSnapshot().values).toEqual({ a: 'y' });
			expect(store.getSnapshot()).not.toBe(first);
		});

		it('blur marks the field touched and validates per mode', async () => {
			const store = new FormStore<{ a: string }>({ mode: 'onBlur' });
			store.register({
				element: document.createElement('div'),
				name: 'a',
				rules: { required: 'Req' },
				getValue: () => '',
				setValue: () => {},
			});

			store.blur('a');
			await vi.waitFor(() => expect(store.getFieldError('a')).toBe('Req'));
			expect(store.touched.a).toBe(true);
		});

		it('reflects a field default seeded at registration in the snapshot', () => {
			const store = new FormStore<{ title: string }>();
			expect(store.getSnapshot().values).toEqual({});

			store.register({
				element: document.createElement('div'),
				name: 'title',
				defaultValue: 'Seeded',
				getValue: () => 'Seeded',
				setValue: () => {},
			});

			expect(store.getSnapshot().values).toEqual({ title: 'Seeded' });
		});

		it('validates the given paths or everything and reports validity', async () => {
			const store = new FormStore<{ a: string; b: string }>();
			for (const name of ['a', 'b']) {
				store.register({
					element: document.createElement('div'),
					name,
					rules: { required: `${name} required` },
					getValue: () => '',
					setValue: () => {},
				});
			}

			expect(await store.validate(['a'])).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('a')).toBe('a required');
			expect(store.getFieldError('b')).toBeUndefined();
			expect(await store.validate()).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('b')).toBe('b required');
		});

		it('merges source errors, keeps them through validation, and clears them by source', async () => {
			const store = new FormStore<{ a: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'a',
				getValue: () => 'ok',
				setValue: () => {},
			});
			const listener = vi.fn();
			store.subscribe(listener);

			store.setErrors('server', { a: { type: 'server', message: 'Taken' } });

			expect(listener).toHaveBeenCalledTimes(1);
			expect(store.getFieldError('a')).toBe('Taken');
			expect(await store.validate(['a'])).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('a')).toBe('Taken');

			store.setErrors('server', {});

			expect(store.getFieldError('a')).toBeUndefined();
			expect(await store.validate(['a'])).toEqual({ outcome: 'passed' });
		});

		it('exposes errors as read-only, so source errors cannot become permanent', () => {
			const store = new FormStore<{ a: string }>();
			store.setErrors('server', { a: { type: 'server', message: 'Taken' } });

			expect(() => {
				// @ts-expect-error `errors` has no setter
				store.errors = { ...store.errors };
			}).toThrow(TypeError);

			store.setErrors('server', {});
			expect(store.errors).toEqual({});
		});

		it('resolves overtaken for a validation a newer one for the same path superseded', async () => {
			const releases: Array<(errors: Record<string, FieldError>) => void> = [];
			const store = new FormStore<{ a: string }>({
				resolver: () =>
					new Promise((resolve) => {
						releases.push((errors) => resolve({ values: {}, errors }));
					}),
			});
			store.register({
				element: document.createElement('div'),
				name: 'a',
				getValue: () => 'x',
				setValue: () => {},
			});

			const first = store.validate(['a']);
			const second = store.validate(['a']);
			releases[1]?.({ a: { message: 'Taken' } });
			expect(await second).toEqual({ outcome: 'invalid' });
			releases[0]?.({});

			expect(await first).toEqual({ outcome: 'overtaken' });
			expect(store.getFieldError('a')).toBe('Taken');
		});

		it.each([
			['passes', {}],
			['is invalid', { b: { message: 'Bad' } }],
		] as const)(
			'resolves overtaken for validate(["a","b"]) when a is superseded and b %s',
			async (_label, bErrors) => {
				const calls: Array<{ name: string; release: (errors: Record<string, FieldError>) => void }> = [];
				const store = new FormStore<{ a: string; b: string }>({
					resolver: (_values, _context, options) =>
						new Promise((resolve) => {
							calls.push({
								name: options?.names?.[0] ?? '',
								release: (errors) => resolve({ values: {}, errors }),
							});
						}),
				});
				for (const name of ['a', 'b']) {
					store.register({
						element: document.createElement('div'),
						name,
						getValue: () => 'x',
						setValue: () => {},
					});
				}

				const both = store.validate(['a', 'b']);
				const newer = store.validate(['a']);
				calls[1]?.release({});
				await newer;
				calls[0]?.release({});
				await vi.waitFor(() => expect(calls).toHaveLength(3));
				calls[2]?.release(bErrors);

				expect(await both).toEqual({ outcome: 'overtaken' });
			},
		);

		it('lets a source message win over a rule message and clears sources on reset', async () => {
			const store = new FormStore<{ a: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'a',
				rules: { required: 'Rule' },
				getValue: () => '',
				setValue: () => {},
			});
			store.setErrors('server', { a: { message: 'Server' } });
			await store.validate(['a']);

			expect(store.getFieldError('a')).toBe('Server');

			store.reset();

			expect(store.getFieldError('a')).toBeUndefined();
		});
	});

	describe('nested values', () => {
		function field(name: string, initial: unknown = undefined, extra: object = {}) {
			let current = initial;
			return {
				element: document.createElement('div'),
				name,
				getValue: () => current,
				setValue: vi.fn((next: unknown) => {
					current = next;
				}),
				...extra,
			};
		}

		it('addresses dotted field names as a nested tree', () => {
			const defaults = { profile: { name: 'Ada' }, rows: [{ title: 'T' }] };
			const store = new FormStore({ defaultValues: defaults });
			store.register(field('profile.name'));
			store.register(field('rows.0.title'));

			expect(store.getValues()).toEqual(defaults);
			expect(store.getSnapshot().values).toEqual(defaults);
			expect(store.getValue('profile.name')).toBe('Ada');
		});

		it('writes by path and seeds controls from a nested default tree', () => {
			const store = new FormStore({ defaultValues: { profile: { name: 'Grace', city: 'NYC' } } });
			const name = field('profile.name');
			store.register(name);

			expect(name.setValue).toHaveBeenCalledWith('Grace');

			store.setValue('profile.name', 'Hopper');

			expect(store.getSnapshot().values).toEqual({ profile: { name: 'Hopper', city: 'NYC' } });
			expect(name.setValue).toHaveBeenLastCalledWith('Hopper');
		});

		it('seeds a field default at its path and restores nested defaults on reset', () => {
			const store = new FormStore({ defaultValues: { profile: { city: 'NYC' } } });
			store.register(field('profile.name', undefined, { defaultValue: 'Seeded' }));

			expect(store.getSnapshot().values).toEqual({ profile: { city: 'NYC', name: 'Seeded' } });

			store.setValue('profile.name', 'Changed');
			store.reset();

			expect(store.getSnapshot().values).toEqual({ profile: { city: 'NYC', name: 'Seeded' } });
		});

		it('hands rules and resolvers nested values', async () => {
			const seen: unknown[] = [];
			const store = new FormStore();
			store.register(
				field('profile.name', '', {
					rules: {
						required: 'Name required',
						validate: (_value: unknown, values: unknown) => {
							seen.push(values);
							return true;
						},
					},
				}),
			);

			expect(await store.validate()).toEqual({ outcome: 'invalid' });
			expect(store.errors['profile.name']?.message).toBe('Name required');

			store.setValue('profile.name', 'Ada');
			expect(await store.validate()).toEqual({ outcome: 'passed' });
			expect(seen.at(-1)).toEqual({ profile: { name: 'Ada' } });
		});
	});

	describe('FieldError contract', () => {
		it('treats an entry without a message as an invalid field that shows no text', async () => {
			const store = new FormStore<{ a: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'a',
				getValue: () => 'ok',
				setValue: () => {},
			});
			store.isSubmitted = true;

			store.setErrors('server', { a: {} });

			expect(await store.validate(['a'])).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('a')).toBeUndefined();
			expect(store.shouldDisplayFieldError('a')).toBe(true);
		});

		it('treats an empty message like a missing one', async () => {
			const store = new FormStore<{ a: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'a',
				getValue: () => 'ok',
				setValue: () => {},
			});

			store.setErrors('server', { a: { message: '' } });

			expect(await store.validate(['a'])).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('a')).toBeUndefined();
		});

		it('lets a host source replace its own validation and the later source win', async () => {
			const store = new FormStore<{ a: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'a',
				rules: { required: 'Rule' },
				getValue: () => '',
				setValue: () => {},
				getValidity: () => ({ type: 'customError', message: 'Native' }),
			});
			await store.validate(['a']);
			expect(store.errors.a?.message).toBe('Rule');

			store.setErrors('server', { a: { message: 'Server' } });
			expect(store.errors.a?.message).toBe('Server');

			store.setErrors('audit', { a: { message: 'Audit' } });
			expect(store.errors.a?.message).toBe('Audit');
		});
	});

	describe('paths and ordering', () => {
		function field(name: string, initial: unknown) {
			let current = initial;
			return {
				element: document.createElement('div'),
				name,
				getValue: () => current,
				setValue: vi.fn((next: unknown) => {
					current = next;
				}),
			};
		}

		it('rewrites registered descendants when a parent branch is replaced', async () => {
			const store = new FormStore({ defaultValues: { profile: { name: 'Ada' } } });
			const name = field('profile.name', 'Ada');
			store.register(name);

			store.setValue('profile', { name: 'Grace' });

			expect(name.setValue).toHaveBeenLastCalledWith('Grace');
			expect(store.getValue('profile.name')).toBe('Grace');
			expect(store.getValues()).toEqual({ profile: { name: 'Grace' } });
		});

		it('rewrites a registered ancestor when a descendant path is written', () => {
			const store = new FormStore({ defaultValues: { profile: { name: 'Ada' } } });
			const profile = field('profile', { name: 'Ada' });
			store.register(profile);

			store.setValue('profile.name', 'Grace');

			expect(profile.setValue).toHaveBeenLastCalledWith({ name: 'Grace' });
		});

		it('keeps the value when a field is renamed beneath its previous path', () => {
			const store = new FormStore({ defaultValues: { a: 'kept' } });
			const handle = store.register(field('a', 'kept'));

			handle.rename('a.b');

			expect(store.getValues()).toEqual({ a: { b: 'kept' } });
			expect(store.getRegisteredFieldNames()).toEqual(['a.b']);
		});

		it('accepts dotted paths in the typed error, touched and dirty records', () => {
			const store = new FormStore<{ profile: { name: string } }>({
				resolver: async () => ({ values: {}, errors: { 'profile.name': { message: 'bad' } } }),
			});
			store.register(field('profile.name', 'x'));
			store.markTouched('profile.name');
			const touched: boolean | undefined = store.touched['profile.name'];
			const dirty: boolean | undefined = store.dirty['profile.name'];

			expect(touched).toBe(true);
			expect(dirty).toBeUndefined();
		});

		it('lets the source set most recently win among sources of one rank', () => {
			const store = new FormStore<{ a: string }>();
			store.setErrors('server', { a: { message: 'first' } });
			store.setErrors('audit', { a: { message: 'second' } });
			store.setErrors('server', { a: { message: 'updated' } });

			expect(store.errors.a?.message).toBe('updated');
		});
	});

	describe('a value written to the store is a change', () => {
		function field(name: string, initial: unknown = '') {
			let current = initial;
			return {
				element: document.createElement('div'),
				name,
				getValue: () => current,
				setValue: (next: unknown) => {
					current = next;
				},
			};
		}

		it('marks the field dirty and validates it per mode', async () => {
			const store = new FormStore<{ a: string }>({ mode: 'onChange' });
			store.register({ ...field('a'), rules: { required: 'Req' } });

			store.setValue('a', '');
			await vi.waitFor(() => expect(store.getFieldError('a')).toBe('Req'));

			expect(store.dirty.a).toBe(true);
		});

		it('clears a host error at the path when the user edits that field', async () => {
			const store = new FormStore<{ a: string; b: string }>();
			const a = field('a', 'x');
			store.register(a);
			store.register(field('b', 'y'));
			store.setErrors('server', { a: { message: 'Taken' }, b: { message: 'Other' } });
			a.setValue('typed');

			await store.handleFieldChange('a');

			expect(store.errors.a).toBeUndefined();
			expect(store.errors.b?.message).toBe('Other');
			expect(await store.validate(['a'])).toEqual({ outcome: 'passed' });
		});

		it('drops a change event for a value the store already holds', async () => {
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' } });
			store.register(field('a', 'x'));
			store.setErrors('server', { a: { message: 'Taken' } });
			const listener = vi.fn();
			store.subscribe(listener);

			await store.handleFieldChange('a');

			expect(store.errors.a?.message).toBe('Taken');
			expect(listener).not.toHaveBeenCalled();
		});

		it('revalidates an unchanged value when the control became invalid, as mode onChange asks', async () => {
			let invalid = false;
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' }, mode: 'onChange' });
			store.register({
				...field('a', 'x'),
				getValidity: () => (invalid ? { type: 'badInput' } : null),
			});
			await store.handleFieldChange('a');
			expect(store.errors.a).toBeUndefined();

			invalid = true;
			await store.handleFieldChange('a');

			expect(store.errors.a?.type).toBe('badInput');
			expect(store.dirty.a).toBeUndefined();
		});

		it('leaves an unchanged valid value alone in mode onSubmit', async () => {
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' } });
			store.register({ ...field('a', 'x'), getValidity: () => ({ type: 'badInput' }) });

			await store.handleFieldChange('a');

			expect(store.errors.a).toBeUndefined();
		});

		it('clears a host error at the path when a value is written through setValue', () => {
			const store = new FormStore<{ a: string }>();
			store.register(field('a'));
			store.setErrors('server', { a: { message: 'Taken' } });

			store.setValue('a', 'fixed');

			expect(store.errors.a).toBeUndefined();
		});
	});

	describe('reported native validity and failing validation', () => {
		it('blocks whole-form validation on a path whose control is not registered here', async () => {
			const store = new FormStore<{ a: string }>();
			store.setValue('elsewhere', 'x');
			store.reportNative({
				elsewhere: { type: 'valueMissing', params: { required: true }, message: 'Fill this in' },
			});

			expect(await store.validateAll()).toBe(false);
			expect(store.errors.elsewhere).toEqual({
				type: 'valueMissing',
				params: { required: true },
				message: 'Fill this in',
			});
		});

		it('notifies about the written value even when change validation rejects', async () => {
			const store = new FormStore<{ title: string }>({
				mode: 'onChange',
				resolver: async () => {
					throw new Error('resolver down');
				},
			});
			store.register({
				element: document.createElement('div'),
				name: 'title',
				getValue: () => 'x',
				setValue: () => {},
			});
			const listener = vi.fn();
			store.subscribe(listener);
			const reported = vi.fn();
			const onError = (event: ErrorEvent) => {
				event.preventDefault();
				reported(event.error);
			};
			window.addEventListener('error', onError);

			store.setValue('title', 'After');
			await vi.waitFor(() => expect(reported).toHaveBeenCalled());
			window.removeEventListener('error', onError);

			expect(listener).toHaveBeenCalled();
			expect(store.dirty.title).toBe(true);
		});
	});

	describe('native facts', () => {
		it('keeps a reported fact through a write and replaces or clears it on the next report', async () => {
			const store = new FormStore<{ a: string }>();
			store.setValue('elsewhere', 'x');
			store.reportNative({ elsewhere: { type: 'tooShort', params: { minLength: 8 } } });
			expect(store.errors.elsewhere).toBeUndefined();
			await store.validate(['elsewhere']);
			expect(store.errors.elsewhere).toEqual({ type: 'tooShort', params: { minLength: 8 }, message: undefined });

			store.reportNative({ elsewhere: { type: 'valueMissing' } });
			await vi.waitFor(() => expect(store.errors.elsewhere?.type).toBe('valueMissing'));

			store.reportNative({ elsewhere: null });
			expect(await store.validate(['elsewhere'])).toEqual({ outcome: 'passed' });
		});

		it('reports several facts in one call and clears the one a null withdraws', async () => {
			const store = new FormStore<{ a: string }>();
			store.setValue('first', 'x');
			store.setValue('second', 'x');
			store.reportNative({ first: { type: 'valueMissing' }, second: { type: 'valueMissing' } });
			expect(await store.validate(['first'])).toEqual({ outcome: 'invalid' });

			store.reportNative({ first: null });

			expect(await store.validate(['first'])).toEqual({ outcome: 'passed' });
			expect(await store.validate(['second'])).toEqual({ outcome: 'invalid' });
		});

		it('drops the fact of a path that left when it is reported null', async () => {
			const store = new FormStore<{ a: string }>();
			store.setValue('row', 'x');
			store.reportNative({ row: { type: 'valueMissing' } });
			expect(await store.validate(['row'])).toEqual({ outcome: 'invalid' });
			store.setValue('row', undefined);

			store.reportNative({ row: null });

			expect(await store.validate(['row'])).toEqual({ outcome: 'passed' });
		});

		it('touches a path on blur', () => {
			const store = new FormStore<{ a: string }>();

			store.blur('a');

			expect(store.touched.a).toBe(true);
		});

		it('does not read through Object.prototype for a field named constructor', () => {
			const store = new FormStore<Record<string, string>>();
			store.register({
				element: document.createElement('div'),
				name: 'constructor',
				getValue: () => 'x',
				setValue: () => {},
			});

			expect(store.shouldDisplayFieldError('constructor')).toBe(false);
			expect(store.getFieldError('toString')).toBeUndefined();
			expect(store.getValue('constructor')).toBe('x');
		});

		it('clears reported facts on reset', async () => {
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'a@b.co' } });
			store.reportNative({ a: { type: 'typeMismatch' } });

			store.reset();

			expect(await store.validate(['a'])).toEqual({ outcome: 'passed' });
		});

		it('keeps a resolver issue whole, params and type, for formatError', async () => {
			const store = new FormStore<{ age: number }>({
				mode: 'onChange',
				resolver: async () => ({ values: {}, errors: { age: { type: 'min', params: { min: 18 } } } }),
			});
			store.register({
				element: document.createElement('div'),
				name: 'age',
				getValue: () => 3,
				setValue: () => {},
			});

			await store.validate(['age']);

			expect(store.errors.age).toEqual({ type: 'min', params: { min: 18 } });
		});

		it('binds a reported fact to a held path without counting it as a change', async () => {
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' }, mode: 'onChange' });
			const listener = vi.fn();
			store.subscribe(listener);

			store.reportNative({ a: { type: 'typeMismatch' } });

			expect(listener).not.toHaveBeenCalled();
			expect(store.dirty.a).toBeUndefined();
			expect(await store.validate(['a'])).toEqual({ outcome: 'invalid' });
		});

		it('ignores a reported fact for a path it does not hold', async () => {
			const store = new FormStore<{ a: string }>();

			store.reportNative({ nowhere: { type: 'valueMissing' } });

			expect(await store.validate(['nowhere'])).toEqual({ outcome: 'passed' });
		});

		it('re-validates a path that already failed when a fact is reported', async () => {
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' } });
			store.setErrors('server', { a: { message: 'Taken' } });

			store.reportNative({ a: null });
			await Promise.resolve();

			expect(store.errors.a?.message).toBe('Taken');
		});

		it('shows a fact at once for a path that was checked and passed', async () => {
			let invalid = false;
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' } });
			store.register({
				element: document.createElement('div'),
				name: 'a',
				getValue: () => 'x',
				setValue: () => {},
				getValidity: () => (invalid ? { type: 'typeMismatch' } : null),
			});
			expect(await store.validate(['a'])).toEqual({ outcome: 'passed' });

			invalid = true;
			store.reportNative({ a: { type: 'typeMismatch' } });

			await vi.waitFor(() => expect(store.errors.a?.type).toBe('typeMismatch'));
		});

		it('uses a reported fact while the registered control cannot say', async () => {
			let validity: NativeValidity | null | undefined = undefined;
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' } });
			store.register({
				element: document.createElement('div'),
				name: 'a',
				getValue: () => 'x',
				setValue: () => {},
				getValidity: () => validity,
			});
			store.reportNative({ a: { type: 'customError', message: 'Still loading' } });

			expect(await store.validate(['a'])).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('a')).toBe('Still loading');

			validity = null;

			expect(await store.validate(['a'])).toEqual({ outcome: 'passed' });
		});

		it('does not validate a path that was never checked when a fact is reported', async () => {
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' } });
			store.register({
				element: document.createElement('div'),
				name: 'a',
				getValue: () => 'x',
				setValue: () => {},
				getValidity: () => ({ type: 'typeMismatch' }),
			});

			store.reportNative({ a: { type: 'typeMismatch' } });
			await new Promise((resolve) => setTimeout(resolve, 10));

			expect(store.errors.a).toBeUndefined();
		});

		it('forgets which paths were checked on reset', async () => {
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' } });
			store.register({
				element: document.createElement('div'),
				name: 'a',
				getValue: () => 'x',
				setValue: () => {},
				getValidity: () => ({ type: 'typeMismatch' }),
			});
			await store.validate(['a']);
			store.reset();

			store.reportNative({ a: { type: 'typeMismatch' } });
			await new Promise((resolve) => setTimeout(resolve, 10));

			expect(store.errors.a).toBeUndefined();
		});

		it('exposes no warnings', () => {
			expect(new FormStore().getSnapshot().warnings).toEqual({});
		});
	});

	it('keeps an error for a field named __proto__ as an own entry', async () => {
		const store = new FormStore();
		store.register({
			element: document.createElement('div'),
			name: '__proto__',
			rules: { required: 'Required' },
			getValue: () => '',
			setValue: () => {},
		});

		expect(await store.validateAll()).toBe(false);
		expect(Object.hasOwn(store.errors, '__proto__')).toBe(true);
		expect(store.getFieldError('__proto__')).toBe('Required');
		expect(await store.validate(['__proto__'])).toEqual({ outcome: 'invalid' });
		expect(Object.hasOwn(store.errors, '__proto__')).toBe(true);
	});

	it('rewrites the other controls on an overlapping path when a field changes', async () => {
		const store = new FormStore({ defaultValues: { profile: { name: 'Ada' } } });
		let leaf: unknown = 'Ada';
		let parent: unknown = { name: 'Ada' };
		const parentSet = vi.fn((next: unknown) => {
			parent = next;
		});
		store.register({
			element: document.createElement('div'),
			name: 'profile.name',
			getValue: () => leaf,
			setValue: () => {},
		});
		store.register({
			element: document.createElement('div'),
			name: 'profile',
			getValue: () => parent,
			setValue: parentSet,
		});
		parentSet.mockClear();

		leaf = 'Grace';
		await store.handleFieldChange('profile.name');

		expect(parentSet).toHaveBeenLastCalledWith({ name: 'Grace' });
		expect(store.getValues()).toEqual({ profile: { name: 'Grace' } });
	});

	describe('one validation per path at a time', () => {
		function toggle(resolver: Resolver, getValidity?: () => NativeValidity | null) {
			const store = new FormStore<{ on: boolean }>({ mode: 'onChange', resolver });
			let checked = false;
			store.register({
				element: document.createElement('div'),
				name: 'on',
				getValue: () => checked,
				setValue: () => {},
				getValidity,
			});
			checked = true;
			return store;
		}

		it('runs the resolver once when the change lands while the input run is pending', async () => {
			const resolver = vi.fn(async () => ({ values: {}, errors: {} }));
			const store = toggle(resolver);

			await Promise.all([store.handleFieldChange('on'), store.handleFieldChange('on')]);

			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('runs the resolver once when the change lands after the input run settled', async () => {
			const resolver = vi.fn(async () => ({ values: {}, errors: {} }));
			const store = toggle(resolver);

			await store.handleFieldChange('on');
			await store.handleFieldChange('on');

			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('runs the resolver once for an unchanged value while a rule error is shown', async () => {
			const resolver = vi.fn(async () => ({ values: {}, errors: { on: { type: 'min', message: 'Too low' } } }));
			const store = toggle(resolver);

			await store.handleFieldChange('on');
			await store.handleFieldChange('on');

			expect(store.errors.on?.type).toBe('min');
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('validates an unchanged value once when its native validity flips', async () => {
			const resolver = vi.fn(async () => ({ values: {}, errors: {} }));
			let validity: NativeValidity | null = null;
			const store = toggle(resolver, () => validity);
			await store.handleFieldChange('on');
			resolver.mockClear();

			validity = { type: 'customError' };
			await store.handleFieldChange('on');
			await store.handleFieldChange('on');

			expect(resolver).toHaveBeenCalledTimes(1);
			expect(store.errors.on?.type).toBe('customError');
		});

		it('keeps the later validation result when the earlier one resolves last', async () => {
			const releases: Array<() => void> = [];
			const messages = ['first', 'second'];
			const resolver = vi.fn(async () => {
				const message = messages.shift() ?? 'extra';
				await new Promise<void>((resolve) => releases.push(resolve));
				return { values: {}, errors: { a: { type: 'custom', message } } };
			});
			const store = new FormStore<{ a: string }>({ resolver });

			const first = store.validate(['a']);
			const second = store.validate(['a']);
			releases[1]?.();
			await second;
			releases[0]?.();
			await first;

			expect(store.errors.a?.message).toBe('second');
		});
	});
	describe('disabled controls at submit', () => {
		function register(
			store: FormStore,
			name: string,
			getValue: () => unknown,
			extra: Partial<Parameters<FormStore['register']>[0]> = {},
		) {
			return store.register({
				element: document.createElement('div'),
				name,
				getValue,
				setValue: () => {},
				...extra,
			});
		}

		it('neither validates nor submits a field that is enabled while the resolver is pending', async () => {
			let release: () => void = () => {};
			const gates: Array<Promise<void>> = [new Promise<void>((resolve) => (release = resolve))];
			const rulesResolver = createRulesResolver();
			const resolver: Resolver = async (values, context, options) => {
				await (gates.shift() ?? Promise.resolve());
				return rulesResolver(values, context, options);
			};
			const store = new FormStore({ resolver, defaultValues: { name: 'Ada', nickname: '' } });
			let nicknameDisabled = true;
			register(store, 'name', () => 'Ada');
			register(store, 'nickname', () => '', {
				rules: { required: 'Nickname is required' },
				getDisabled: () => nicknameDisabled,
			});
			const onValid = vi.fn();
			const onInvalid = vi.fn();

			const submitted = store.handleSubmit(onValid, onInvalid);
			nicknameDisabled = false;
			release();
			await submitted;

			expect(onInvalid).not.toHaveBeenCalled();
			expect(onValid).toHaveBeenCalledTimes(1);
			expect(onValid.mock.calls[0]?.[0]).toEqual({ name: 'Ada' });
		});

		it('does not race a field that is enabled in a nested microtask during validation', async () => {
			const rulesResolver = createRulesResolver();
			let nicknameDisabled = true;
			const resolver: Resolver = async (values, context, options) => {
				await Promise.resolve().then(() => Promise.resolve());
				nicknameDisabled = false;
				return rulesResolver(values, context, options);
			};
			const store = new FormStore({ resolver, defaultValues: { name: 'Ada', nickname: '' } });
			register(store, 'name', () => 'Ada');
			register(store, 'nickname', () => '', {
				rules: { required: 'Nickname is required' },
				getDisabled: () => nicknameDisabled,
			});
			const onValid = vi.fn();
			const onInvalid = vi.fn();

			await store.handleSubmit(onValid, onInvalid);

			expect(onInvalid).not.toHaveBeenCalled();
			expect(onValid.mock.calls[0]?.[0]).toEqual({ name: 'Ada' });
		});

		it('settles in one pass when the resolver toggles a field disabled state', async () => {
			let nicknameDisabled = false;
			const resolver = vi.fn<Resolver>(async (values) => {
				nicknameDisabled = !nicknameDisabled;
				return { values, errors: {} };
			});
			const store = new FormStore({ resolver, defaultValues: { name: 'Ada', nickname: 'Al' } });
			register(store, 'name', () => 'Ada');
			register(store, 'nickname', () => 'Al', { getDisabled: () => nicknameDisabled });
			const onValid = vi.fn();

			await store.handleSubmit(onValid);

			expect(resolver).toHaveBeenCalledTimes(1);
			expect(onValid.mock.calls[0]?.[0]).toEqual({ name: 'Ada', nickname: 'Al' });
		});

		it('checks the native validity of a field that is disabled while the resolver is pending', async () => {
			let release: () => void = () => {};
			const gate = new Promise<void>((resolve) => (release = resolve));
			const resolver: Resolver = async (values) => {
				await gate;
				return { values, errors: {} };
			};
			const store = new FormStore({ resolver });
			let nameDisabled = false;
			register(store, 'name', () => '', {
				getDisabled: () => nameDisabled,
				getValidity: () => ({ type: 'valueMissing', message: 'Required' }),
			});
			const onValid = vi.fn();
			const onInvalid = vi.fn();

			const submitted = store.handleSubmit(onValid, onInvalid);
			nameDisabled = true;
			release();
			await submitted;

			expect(onValid).not.toHaveBeenCalled();
			expect(onInvalid).toHaveBeenCalledTimes(1);
		});

		it('settles a submission whose disabled reader throws', async () => {
			const store = new FormStore();
			const failure = new Error('disabled reader failed');
			register(store, 'a', () => 'x', {
				getDisabled: () => {
					throw failure;
				},
			});
			const onValid = vi.fn();
			const onInvalid = vi.fn();

			await store.handleSubmit(onValid, onInvalid);

			expect(onValid).not.toHaveBeenCalled();
			expect(onInvalid).toHaveBeenCalledWith(expect.anything(), failure);
			expect(store.isSubmitting).toBe(false);
		});

		it('omits several disabled array rows and keeps the others at their index', () => {
			const store = new FormStore({ defaultValues: { rows: ['a', 'b', 'c'] } });
			const disabled = new Set(['rows.0', 'rows.1']);
			for (const [index, value] of ['a', 'b', 'c'].entries()) {
				const name = `rows.${index}`;
				register(store, name, () => value, { getDisabled: () => disabled.has(name) });
			}

			const rows = store.getValues().rows as unknown[];

			expect(Object.keys(rows)).toEqual(['2']);
			expect(rows[2]).toBe('c');
			expect(rows.length).toBe(3);
		});
	});
});
