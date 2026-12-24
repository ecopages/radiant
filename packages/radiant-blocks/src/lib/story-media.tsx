/** Two very light neutrals of the theme for the ground and the tile, and the ink of the mark on it. */
const GROUND = 'color-mix(in srgb, var(--on-surface) 4%, var(--surface))';
const TILE = 'color-mix(in srgb, var(--on-surface) 9%, var(--surface))';
const INK = 'var(--on-surface)';

/** A drawn picture for stories and tests, so neither needs a network or a file. */
export const StoryPicture = ({ label, ratio = '3 / 2' }: { label: string; ratio?: string }) => (
	<svg
		role="img"
		aria-label={label}
		viewBox="0 0 300 200"
		preserveAspectRatio="xMidYMid slice"
		style={`aspect-ratio: ${ratio}`}
	>
		<rect width="300" height="200" style={`fill: ${GROUND}`} />
		<rect x="120" y="80" width="60" height="40" rx="4" style={`fill: ${TILE}`} />
		<g
			transform="translate(-30 -20) scale(1.2)"
			fill="none"
			stroke={INK}
			stroke-width="1.2"
			stroke-linecap="round"
			stroke-linejoin="round"
			opacity="0.4"
		>
			<rect x="140" y="92" width="20" height="16" rx="2" />
			<circle cx="146" cy="97" r="1.8" />
			<path d="M140 105l6.5-5 4 3.5 4.5-4.5 5 4.5" />
		</g>
	</svg>
);
