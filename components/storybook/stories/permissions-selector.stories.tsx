import PermissionsSelector from "@components/react/components/permissions-selector";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, useState } from "react";
import {
	mockEnrichedDefinitions,
	mockRoleCreatorDefinitions,
} from "../mock/mock-definitions";

const mockNamespaceMap = {
	project: [
		{ id: "proj_main", label: "Main Project" },
		{ id: "proj_staging", label: "Staging Environment" },
		{ id: "proj_dev", label: "Development" },
	],
};

// Keeps the selection in state and forwards every arg to the component
function StatefulSelector(args: ComponentProps<typeof PermissionsSelector>) {
	const [value, setValue] = useState(args.value ?? []);
	return <PermissionsSelector {...args} value={value} onChange={setValue} />;
}

const meta = {
	title: "Permissions/PermissionsSelector",
	component: PermissionsSelector,
	parameters: {
		docs: {
			description: {
				component:
					"A reusable permissions selector component with searchable comboboxes for namespace, permission, and resource selection. Automatically adds new rows as you fill them in.",
			},
		},
	},
	tags: ["autodocs"],
	args: {
		definitions: mockRoleCreatorDefinitions,
		namespaceMap: mockNamespaceMap,
	},
	// The centered layout shrinks to its content, so give the rows a stable width.
	// Inline, because Tailwind classes used only in stories are not compiled.
	decorators: [
		(Story, { parameters }) => (
			<div
				style={{
					width: `min(${parameters.width ?? "48rem"}, calc(100vw - 2rem))`,
				}}
			>
				<Story />
			</div>
		),
	],
	render: (args) => <StatefulSelector {...args} />,
	argTypes: {
		className: { control: "text" },
		definitions: {
			description:
				"Array of namespace definitions that define available permissions",
			control: false,
		},
		namespaceMap: {
			description: "Map of namespace to available resources for that namespace",
			control: false,
		},
		value: {
			description: "Array of selected permission strings",
			control: false,
		},
		onChange: {
			description: "Callback fired when permissions change",
			control: false,
		},
		disabled: {
			description: "Whether the selector is disabled",
			control: "boolean",
		},
		showPreview: {
			description: "Whether to show the permissions preview section",
			control: "boolean",
		},
	},
} satisfies Meta<typeof PermissionsSelector>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithInitialPermissions: Story = {
	args: {
		value: [
			"tenant#can_view_users",
			"project:proj_main#can_view_database_connection_string",
		],
	},
};

export const Disabled: Story = {
	args: { value: ["tenant#can_invite_user"], disabled: true },
};

export const WithoutPreview: Story = {
	args: { showPreview: false },
};

export const TenantOnlyNamespaces: Story = {
	args: {
		definitions: mockRoleCreatorDefinitions.filter(
			(d) => d.namespace === "Tenant",
		),
		namespaceMap: {},
	},
};

export const WithManyProjects: Story = {
	args: {
		namespaceMap: {
			project: [
				{ id: "proj_main", label: "Main Project" },
				{ id: "proj_staging", label: "Staging Environment" },
				{ id: "proj_dev", label: "Development" },
				{ id: "proj_qa", label: "QA Environment" },
				{ id: "proj_prod", label: "Production" },
				{ id: "proj_demo", label: "Demo Environment" },
				{ id: "proj_sandbox", label: "Sandbox" },
			],
		},
	},
};

export const Controlled: Story = {
	render: function Render(args) {
		const [value, setValue] = useState<string[]>([]);
		return (
			<div className="space-y-4">
				<PermissionsSelector {...args} value={value} onChange={setValue} />
				<div className="rounded-md bg-muted p-4">
					<p className="mb-2 text-sm font-medium">
						Parent Component State ({value.length} permissions):
					</p>
					<pre className="text-xs" style={{ overflow: "auto" }}>
						{JSON.stringify(value, null, 2)}
					</pre>
				</div>
			</div>
		);
	},
	parameters: {
		docs: {
			description: {
				story:
					"Example showing how to use the PermissionsSelector in a controlled manner with parent state management.",
			},
		},
	},
};

// --- Hierarchical Grouping Stories (with relationsMetadata) ---

export const GroupedPermissions: Story = {
	args: { definitions: mockEnrichedDefinitions },
	parameters: {
		docs: {
			description: {
				story:
					"Demonstrates hierarchical grouping when definitions include `relationsMetadata` with `@group` and `@subGroup` annotations. Click a group heading to add all of its permissions.",
			},
		},
	},
};

export const GroupedTenantPermissions: Story = {
	args: {
		definitions: mockEnrichedDefinitions.filter(
			(d) => d.namespace === "Tenant",
		),
		namespaceMap: {},
	},
	parameters: {
		docs: {
			description: {
				story:
					"Tenant namespace with grouped permissions. Groups include: User Management (with Role Assignment subgroup), API Keys, Database (with Secrets and Connection subgroups), and more.",
			},
		},
	},
};

export const GroupedProjectPermissions: Story = {
	args: {
		definitions: mockEnrichedDefinitions.filter(
			(d) => d.namespace === "Project",
		),
	},
	parameters: {
		docs: {
			description: {
				story:
					"Project namespace with grouped permissions and resource selector. Rows added as a group share the first resource you pick.",
			},
		},
	},
};

export const LegacyVsEnriched: Story = {
	render: (args) => (
		<div
			style={{
				display: "grid",
				gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
				gap: "2rem",
			}}
		>
			<div className="space-y-4">
				<h3 className="text-sm font-semibold">Legacy (flat list)</h3>
				<p className="text-xs text-muted-foreground">
					Without relationsMetadata - permissions shown as flat list with
					auto-generated labels
				</p>
				<StatefulSelector {...args} definitions={mockRoleCreatorDefinitions} />
			</div>
			<div className="space-y-4">
				<h3 className="text-sm font-semibold">Enriched (grouped)</h3>
				<p className="text-xs text-muted-foreground">
					With relationsMetadata - permissions grouped by @group/@subGroup with
					custom displayNames
				</p>
				<StatefulSelector {...args} definitions={mockEnrichedDefinitions} />
			</div>
		</div>
	),
	parameters: {
		width: "72rem",
		docs: {
			description: {
				story:
					"Side-by-side comparison of legacy (flat list) vs enriched (grouped) permissions. Select the Tenant namespace in both to see the difference.",
			},
		},
	},
};
