/** A made-up logo of the given width that stands for a real one in the examples. */
export const Mark = ({ width }: { width: number }) => (
	<svg viewBox={`0 0 ${width} 24`} fill="currentColor" aria-hidden="true">
		<circle cx="12" cy="12" r="11" />
		{width > 24 ? <rect x="30" y="6" width={width - 30} height="12" rx="3" /> : null}
	</svg>
);
