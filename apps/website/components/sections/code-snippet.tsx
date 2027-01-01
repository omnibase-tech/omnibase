import { CodeBlock } from "@/components/code-block";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const codeExamples = {
	deploy: {
		language: "bash",
		code: `npm i -g @omnibase/cli

omnibase auth login
omnibase init my-app --template nextjs
cd my-app && bun install

# Create your backend, then set it up
omnibase branch new
omnibase --env main sync all

# Put your app online
omnibase --env main workers deploy`,
	},
	tenant: {
		language: "typescript",
		code: `import { Configuration, createClient } from '@omnibase/sdk';

const omnibase = createClient(
  new Configuration({
    basePath: process.env.OMNIBASE_API_URL,
    headers: { 'X-Session-Token': sessionToken },
  }),
);

// Create a tenant, with its own Stripe customer
const { tenant } = await omnibase.tenants.createTenant({
  name: 'Acme Corporation',
  type: 'organization',
  billingEmail: 'billing@acme.com',
});

// Work in it, then invite the team
await omnibase.tenants.switchActiveTenant({ tenantId: tenant.id });
await omnibase.tenants.invites.createInvite({
  email: 'teammate@acme.com',
  role: 'member',
  inviteUrl: 'https://app.acme.com/accept-invite',
});`,
	},
	permission: {
		language: "typescript",
		code: `// Can this user edit this project?
const { allowed } = await omnibase.permissions.checkPermission({
  namespace: 'Project',
  object: projectId,
  relation: 'edit_project',
  subjectSet: { namespace: 'User', object: userId },
});

// Give a tenant its own role, from your server with the app key
await omnibase.tenants.roles.createRole({
  roleName: 'team_lead',
  permissions: ['tenant#can_view_users', 'tenant#can_invite_user'],
});`,
	},
	stripe: {
		language: "json",
		code: `{
  "$schema": "https://dashboard.omnibase.tech/api/stripe-config.schema.json",
  "version": "1.0.0",
  "products": [
    {
      "id": "pro_plan",
      "name": "Professional",
      "description": "For growing teams",
      "type": "service",
      "prices": [
        {
          "id": "pro_monthly",
          "amount": 1999,
          "currency": "usd",
          "interval": "month"
        }
      ]
    }
  ]
}`,
	},
};

export function CodeSnippetSection() {
	return (
		<section className="py-20 bg-muted/30">
			<div className="container mx-auto max-w-6xl px-4">
				<div className="text-center">
					<h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
						Developer-friendly by design
					</h2>
					<p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
						Go from an empty folder to a live app in a few commands. Then build
						on one typed SDK for auth, tenants, permissions and billing.
					</p>
				</div>

				<div className="mt-12 mx-auto max-w-3xl">
					<Tabs defaultValue="deploy" className="w-full ">
						<TabsList className="grid w-full grid-cols-2 h-auto! sm:grid-cols-4">
							<TabsTrigger value="deploy" className="cursor-pointer">
								Quickstart
							</TabsTrigger>
							<TabsTrigger value="tenant" className="cursor-pointer">
								Multi-Tenancy
							</TabsTrigger>
							<TabsTrigger value="permission" className="cursor-pointer">
								Permissions
							</TabsTrigger>
							<TabsTrigger value="stripe" className="cursor-pointer">
								Stripe Config
							</TabsTrigger>
						</TabsList>
						{Object.entries(codeExamples).map(([key, { language, code }]) => (
							<TabsContent key={key} value={key} className="mt-4">
								<CodeBlock code={code} language={language} />
							</TabsContent>
						))}
					</Tabs>
				</div>
			</div>
		</section>
	);
}
