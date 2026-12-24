import type { IntlLocale } from '@/lib/intl/locale';

const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'] as const;

/** A size in the largest unit that keeps it at one or more, in steps of 1000 as file managers count. */
export function formatFileSize(bytes: number, locale?: IntlLocale): string {
	const step = bytes < 1 ? 0 : Math.min(UNITS.length - 1, Math.floor(Math.log10(bytes) / 3));
	return new Intl.NumberFormat(locale, {
		style: 'unit',
		unit: UNITS[step],
		unitDisplay: step === 0 ? 'long' : 'short',
		maximumFractionDigits: 1,
	}).format(bytes / 1000 ** step);
}
