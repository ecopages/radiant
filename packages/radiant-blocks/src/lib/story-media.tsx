/** A drawn picture for stories and tests, so neither needs a network or a file. */
export function StoryPicture({ label, ratio = '3 / 2' }: { label: string; ratio?: string }) {
	return (
		<svg
			role="img"
			aria-label={label}
			viewBox="0 0 300 200"
			preserveAspectRatio="xMidYMid slice"
			style={`aspect-ratio: ${ratio}`}
		>
			<rect width="300" height="200" fill="var(--primary-container)" />
			<circle cx="215" cy="70" r="34" fill="var(--primary)" />
			<path d="M0 160 90 90l60 48 50-34 100 70v26H0Z" fill="var(--on-primary-container)" opacity="0.55" />
		</svg>
	);
}
