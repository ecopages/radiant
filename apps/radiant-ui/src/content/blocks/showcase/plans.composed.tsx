import { RuiButton } from '@ecopages/radiant-ui/button';
import {
	RbPlan,
	RbPlanAction,
	RbPlanHeader,
	RbPlanName,
	RbPlanPrice,
	RbPlans,
	RbPlansIntro,
	RbPlansItems,
} from '@ecopages/radiant-blocks/plans';

export const PlansComposed = () => (
	<RbPlans>
		<RbPlansIntro title="What it costs" />
		<RbPlansItems>
			<RbPlan featured>
				<RbPlanHeader>
					<RbPlanName>Studio</RbPlanName>
					<p>Now with a second kiln.</p>
					<RbPlanPrice per="a month">29 euro</RbPlanPrice>
				</RbPlanHeader>
				<RbPlanAction>
					<RuiButton href="#studio">Start with Studio</RuiButton>
				</RbPlanAction>
			</RbPlan>
		</RbPlansItems>
	</RbPlans>
);
