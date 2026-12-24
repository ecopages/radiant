import {
	RuiBreadcrumbItem,
	RuiBreadcrumbLink,
	RuiBreadcrumbPage,
	RuiBreadcrumbSeparator,
} from '@ecopages/radiant-ui/breadcrumb/view';
import { RuiButton } from '@ecopages/radiant-ui/button';
import {
	RbPageHeader,
	RbPageHeaderActions,
	RbPageHeaderDetail,
	RbPageHeaderDetails,
	RbPageHeaderIntro,
	RbPageHeaderTrail,
} from '@ecopages/radiant-blocks/page-header';

export const PageHeaderComposed = () => (
	<RbPageHeader>
		<RbPageHeaderTrail label="You are here" separator=">">
			<RuiBreadcrumbItem>
				<RuiBreadcrumbLink href="#classes">Classes</RuiBreadcrumbLink>
			</RuiBreadcrumbItem>
			<RuiBreadcrumbSeparator />
			<RuiBreadcrumbItem>
				<RuiBreadcrumbPage>Evening wheel</RuiBreadcrumbPage>
			</RuiBreadcrumbItem>
		</RbPageHeaderTrail>
		<RbPageHeaderIntro title="Evening wheel" titleAs="p" />
		<p>Two places are left this term.</p>
		<RbPageHeaderDetails>
			<RbPageHeaderDetail>Thursdays</RbPageHeaderDetail>
			<RbPageHeaderDetail>Eight weeks</RbPageHeaderDetail>
		</RbPageHeaderDetails>
		<RbPageHeaderActions>
			<RuiButton href="#join">Join the class</RuiButton>
		</RbPageHeaderActions>
	</RbPageHeader>
);
