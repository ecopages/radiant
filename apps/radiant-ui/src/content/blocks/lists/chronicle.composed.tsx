import {
	RbChronicle,
	RbChronicleBody,
	RbChronicleDate,
	RbChronicleEntries,
	RbChronicleEntry,
	RbChronicleIntro,
	RbChronicleLabel,
	RbChronicleLabels,
	RbChronicleTitle,
} from '@ecopages/radiant-blocks/chronicle';

export const ChronicleComposed = () => (
	<RbChronicle>
		<RbChronicleIntro title="Work" />
		<RbChronicleEntries>
			<RbChronicleEntry>
				<RbChronicleDate
					date={{ value: '2021-04', label: 'April 2021' }}
					until={{ value: '2026-03', label: 'today' }}
				/>
				<RbChronicleTitle>Furniture repair, on my own</RbChronicleTitle>
				<RbChronicleBody>
					<p>Chairs, mostly.</p>
					<a href="#bench">See the bench</a>
				</RbChronicleBody>
				<RbChronicleLabels>
					<RbChronicleLabel>Wood</RbChronicleLabel>
				</RbChronicleLabels>
			</RbChronicleEntry>
		</RbChronicleEntries>
	</RbChronicle>
);
