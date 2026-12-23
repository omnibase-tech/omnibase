import PermissionsSelectorTree from "@components/react/components/permissions-selector-tree";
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

const meta = {
	title: "Permissions/PermissionsSelectorTree",
	component: PermissionsSelectorTree,
	parameters: {
		docs: {
			description: {
				component:
					"A tree-based permissions selector with checkboxes for selecting permissions. Supports hierarchical grouping with groups and subgroups. Group checkboxes select all children with indeterminate state support.",
			},
		},
	},
	tags: ["autodocs"],
	args: {
		definitions: mockEnrichedDefinitions,
		namespaceMap: mockNamespaceMap,
		className: "mx-auto w-full max-w-2xl",
	},
	// The centered layout shrinks to its content, so give the tree a stable width.
	// Inline, because Tailwind classes used only in stories are not compiled.
	decorators: [
		(Story, { parameters }) => (
			<div
				style={{
					width: `min(${parameters.width ?? "42rem"}, calc(100vw - 2rem))`,
				}}
			>
				<Story />
			</div>
		),
	],
	// Keeps the selection in state and forwards every arg to the component
	render: function Render(args) {
		const [value, setValue] = useState(args.value ?? []);
		return (
			<PermissionsSelectorTree {...args} value={value} onChange={setValue} />
		);
	},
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
} satisfies Meta<typeof PermissionsSelectorTree>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Default tree selector with grouped permissions. Select a namespace, then check permissions from the tree.",
			},
		},
	},
};

export const WithInitialPermissions: Story = {
	args: {
		value: [
			"tenant#can_view_users",
			"tenant#can_invite_user",
			"project:proj_main#can_view_database_connection_string",
		],
	},
	parameters: {
		docs: {
			description: {
				story:
					"Tree selector pre-populated with some permissions. Select 'Tenant' namespace to see which permissions are already checked.",
			},
		},
	},
};

export const Disabled: Story = {
	args: {
		value: ["tenant#can_view_users", "tenant#can_invite_user"],
		disabled: true,
	},
	parameters: {
		docs: {
			description: {
				story: "Disabled tree selector - checkboxes cannot be changed.",
			},
		},
	},
};

export const WithoutPreview: Story = {
	args: { showPreview: false },
	parameters: {
		docs: {
			description: {
				story: "Tree selector without the selected permissions preview panel.",
			},
		},
	},
};

export const TenantOnly: Story = {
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
					"Tree selector with only Tenant namespace available. Notice: no resource selector needed for Tenant.",
			},
		},
	},
};

export const ProjectOnly: Story = {
	args: {
		definitions: mockEnrichedDefinitions.filter(
			(d) => d.namespace === "Project",
		),
	},
	parameters: {
		docs: {
			description: {
				story:
					"Tree selector with only Project namespace. Requires selecting a resource before permissions are shown.",
			},
		},
	},
};

export const GroupedPermissions: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Tree selector with enriched definitions containing relationsMetadata. Permissions are organized into collapsible groups and subgroups.",
			},
		},
	},
};

function Tree(args: ComponentProps<typeof PermissionsSelectorTree>) {
	const [value, setValue] = useState(args.value ?? []);
	return (
		<PermissionsSelectorTree {...args} value={value} onChange={setValue} />
	);
}

export const Controlled: Story = {
	render: function Render(args) {
		const [value, setValue] = useState<string[]>([]);
		return (
			<div className="space-y-4">
				<PermissionsSelectorTree {...args} value={value} onChange={setValue} />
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
					"Fully controlled example showing how parent component manages the permission state.",
			},
		},
	},
};

export const ManyResources: Story = {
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
				{ id: "proj_test1", label: "Test Environment 1" },
				{ id: "proj_test2", label: "Test Environment 2" },
				{ id: "proj_feature", label: "Feature Branch" },
			],
		},
	},
	parameters: {
		docs: {
			description: {
				story:
					"Tree selector with many resources available in the Project namespace.",
			},
		},
	},
};
