/** biome-ignore-all lint/a11y/noLabelWithoutControl: intenationally supressing the label rule */
import { For, Show, useStore } from "@builder.io/mitosis";
import type { NamespaceDefinitionResponse as NamespaceDefinition } from "@omnibase/sdk";
import Checkbox from "../base/checkbox.lite";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "../base/collapsible";
import Select from "../base/select.lite";

export interface NamespaceMapEntry {
	id: string;
	label: string;
}

export interface PermissionsSelectorTreeProps {
	/** Namespaces and the permissions they offer */
	definitions: NamespaceDefinition[];
	/** Resources per namespace, keyed by the lowercase namespace name */
	namespaceMap?: Record<string, NamespaceMapEntry[]>;
	/** Selected permissions, e.g. `tenant#can_view_users` or `project:id#can_rotate_keys` */
	value?: string[];
	/** Called with the full list of selected permissions */
	onChange?: (permissions: string[]) => void;
	disabled?: boolean;
	/** Lists the selected permissions below the tree. Defaults to true */
	showPreview?: boolean;
	/** Additional CSS classes */
	className?: string;
	/** Namespace that is selected initially */
	defaultNamespace?: string;
}

interface PermissionNode {
	key: string;
	label: string;
	checked: boolean;
}

interface SubGroupNode {
	key: string;
	name: string;
	open: boolean;
	checked: boolean;
	permissions: PermissionNode[];
}

interface GroupNode extends SubGroupNode {
	subGroups: SubGroupNode[];
	/** Every permission key in the group, including subgroups */
	allKeys: string[];
}

interface PermissionTree {
	ungrouped: PermissionNode[];
	groups: GroupNode[];
}

const findDefinition = (
	definitions: NamespaceDefinition[],
	namespace: string,
): NamespaceDefinition | undefined =>
	(definitions || []).find(
		(definition) =>
			definition.namespace.toLowerCase() === namespace.toLowerCase(),
	);

const formatRelation = (relation: string): string =>
	relation
		.replace(/^can_/, "")
		.split("_")
		.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
		.join(" ");

const buildPermissionKey = (
	namespace: string,
	relation: string,
	objectId: string,
): string => {
	const name = namespace.toLowerCase();
	return name === "tenant" || !objectId
		? `${name}#${relation}`
		: `${name}:${objectId}#${relation}`;
};

// Holds everything the template shows, so it never has to look up state itself
const buildTree = (
	definition: NamespaceDefinition | undefined,
	objectId: string,
	selected: string[],
	closedGroups: Record<string, boolean>,
): PermissionTree => {
	const tree: PermissionTree = { ungrouped: [], groups: [] };
	if (!definition) return tree;

	const metadata = definition.relationsMetadata || [];
	const relations =
		metadata.length > 0
			? metadata.map((relation) => ({
					name: relation.name,
					label: relation.displayName,
					group: relation.group,
					subGroup: relation.subGroup,
				}))
			: (definition.relations || [])
					.filter((name) => name.startsWith("can_") || name.startsWith("is_"))
					.map((name) => ({
						name,
						label: formatRelation(name),
						group: null,
						subGroup: null,
					}));

	for (const relation of relations) {
		const key = buildPermissionKey(
			definition.namespace,
			relation.name,
			objectId,
		);
		const node = {
			key,
			label: relation.label,
			checked: selected.includes(key),
		};

		if (!relation.group) {
			tree.ungrouped.push(node);
			continue;
		}

		const groupKey = relation.group;
		let group = tree.groups.find((item) => item.key === groupKey);
		if (!group) {
			group = {
				key: groupKey,
				name: groupKey,
				open: !closedGroups[groupKey],
				checked: true,
				permissions: [],
				subGroups: [],
				allKeys: [],
			};
			tree.groups.push(group);
		}
		group.allKeys.push(key);
		group.checked = group.checked && node.checked;

		if (!relation.subGroup) {
			group.permissions.push(node);
			continue;
		}

		const subGroupKey = `${groupKey}:${relation.subGroup}`;
		let subGroup = group.subGroups.find((item) => item.key === subGroupKey);
		if (!subGroup) {
			subGroup = {
				key: subGroupKey,
				name: relation.subGroup,
				open: !closedGroups[subGroupKey],
				checked: true,
				permissions: [],
			};
			group.subGroups.push(subGroup);
		}
		subGroup.permissions.push(node);
		subGroup.checked = subGroup.checked && node.checked;
	}

	return tree;
};

export default function PermissionsSelectorTree(
	props: PermissionsSelectorTreeProps,
) {
	const state = useStore({
		namespace:
			findDefinition(props.definitions, props.defaultNamespace || "")
				?.namespace || "",
		objectId: "",
		// Groups start open, so only the closed ones are tracked
		closedGroups: {} as Record<string, boolean>,
		selectClassName: "w-full",
		groupTriggerClassName:
			"mt-1 flex w-full items-center gap-2 rounded bg-muted/30 px-2 py-2 transition-colors hover:bg-muted/50",
		subGroupTriggerClassName:
			"flex w-full items-center gap-2 rounded py-1.5 pr-2 pl-6 transition-colors hover:bg-muted/50",

		get selected() {
			return props.value || [];
		},
		get namespaceOptions() {
			return (props.definitions || []).map((definition) => ({
				value: definition.namespace,
				label: definition.namespace,
			}));
		},
		get requiresResource() {
			return (
				state.namespace !== "" && state.namespace.toLowerCase() !== "tenant"
			);
		},
		get resourceOptions() {
			const resources =
				props.namespaceMap?.[state.namespace.toLowerCase()] || [];
			return resources.map((resource) => ({
				value: resource.id,
				label: resource.label,
			}));
		},
		get tree() {
			return buildTree(
				findDefinition(props.definitions, state.namespace),
				state.objectId,
				props.value || [],
				state.closedGroups,
			);
		},

		selectNamespace(namespace: string) {
			state.namespace = namespace;
			state.objectId = "";
			state.closedGroups = {};
		},
		selectResource(objectId: string) {
			state.objectId = objectId;
		},
		setGroupOpen(key: string, open: boolean) {
			if (Boolean((state.closedGroups as any)[key]) === !open) return;
			state.closedGroups = { ...state.closedGroups, [key]: !open };
		},
		togglePermissions(keys: string[], checked: boolean) {
			const others = (props.value || []).filter((key) => !keys.includes(key));
			props.onChange?.(checked ? [...others, ...keys] : others);
		},
	});

	return (
		<div class={`space-y-4 ${props.className || ""}`}>
			<div class="flex gap-2">
				<label class="block flex-1">
					<span class="mb-1 block text-xs font-medium text-muted-foreground">
						Namespace
					</span>
					<Select
						className={state.selectClassName}
						options={state.namespaceOptions}
						value={state.namespace}
						placeholder="Select namespace..."
						disabled={props.disabled}
						onChange={(value) => state.selectNamespace(value)}
					/>
				</label>

				<Show when={state.requiresResource}>
					<label class="block flex-1">
						<span class="mb-1 block text-xs font-medium text-muted-foreground">
							Resource
						</span>
						<Select
							className={state.selectClassName}
							options={state.resourceOptions}
							value={state.objectId}
							placeholder={
								state.resourceOptions.length === 0
									? "No resources available"
									: "Select resource..."
							}
							disabled={props.disabled || state.resourceOptions.length === 0}
							onChange={(value) => state.selectResource(value)}
						/>
					</label>
				</Show>
			</div>

			<Show
				when={
					state.namespace !== "" &&
					(!state.requiresResource || state.objectId !== "")
				}
			>
				<div class="max-h-100 overflow-y-auto rounded-md border p-2">
					<For each={state.tree.ungrouped}>
						{(permission) => (
							<label
								key={permission.key}
								class={`flex items-center gap-2.5 rounded py-1.5 pr-2 pl-6 transition-colors hover:bg-muted/50 ${
									props.disabled
										? "cursor-not-allowed opacity-50"
										: "cursor-pointer"
								}`}
							>
								<Checkbox
									checked={permission.checked}
									disabled={props.disabled}
									onCheckedChange={(checked) =>
										state.togglePermissions([permission.key], checked)
									}
								/>
								<span class="text-sm text-foreground/90">
									{permission.label}
								</span>
							</label>
						)}
					</For>

					<For each={state.tree.groups}>
						{(group) => (
							<Collapsible
								key={group.key}
								open={group.open}
								onOpenChange={(open) => state.setGroupOpen(group.key, open)}
							>
								<CollapsibleTrigger className={state.groupTriggerClassName}>
									<svg
										class={`h-4 w-4 shrink-0 text-foreground/70 transition-transform duration-200 ${
											group.open ? "rotate-90" : ""
										}`}
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										stroke-width="2"
										stroke-linecap="round"
										stroke-linejoin="round"
									>
										<title>toggle group icon</title>
										<path d="m9 18 6-6-6-6" />
									</svg>
									<label class="flex items-center">
										<span class="sr-only">{`Select all ${group.name}`}</span>
										<Checkbox
											checked={group.checked}
											disabled={props.disabled}
											onCheckedChange={(checked) =>
												state.togglePermissions(group.allKeys, checked)
											}
										/>
									</label>
									<span class="text-sm font-semibold text-foreground select-none">
										{group.name}
									</span>
								</CollapsibleTrigger>

								<CollapsibleContent>
									<For each={group.permissions}>
										{(permission) => (
											<label
												key={permission.key}
												class={`flex items-center gap-2.5 rounded py-1.5 pr-2 pl-10 transition-colors hover:bg-muted/50 ${
													props.disabled
														? "cursor-not-allowed opacity-50"
														: "cursor-pointer"
												}`}
											>
												<Checkbox
													checked={permission.checked}
													disabled={props.disabled}
													onCheckedChange={(checked) =>
														state.togglePermissions([permission.key], checked)
													}
												/>
												<span class="text-sm text-foreground/90">
													{permission.label}
												</span>
											</label>
										)}
									</For>

									<For each={group.subGroups}>
										{(subGroup) => (
											<Collapsible
												key={subGroup.key}
												open={subGroup.open}
												onOpenChange={(open) =>
													state.setGroupOpen(subGroup.key, open)
												}
											>
												<CollapsibleTrigger
													className={state.subGroupTriggerClassName}
												>
													<svg
														class={`h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-200 ${
															subGroup.open ? "rotate-90" : ""
														}`}
														viewBox="0 0 24 24"
														fill="none"
														stroke="currentColor"
														stroke-width="2"
														stroke-linecap="round"
														stroke-linejoin="round"
													>
														<title>toggle subgroup icon</title>
														<path d="m9 18 6-6-6-6" />
													</svg>
													<label class="flex items-center">
														<span class="sr-only">
															{`Select all ${subGroup.name}`}
														</span>
														<Checkbox
															checked={subGroup.checked}
															disabled={props.disabled}
															onCheckedChange={(checked) =>
																state.togglePermissions(
																	subGroup.permissions.map((item) => item.key),
																	checked,
																)
															}
														/>
													</label>
													<span class="text-xs font-medium tracking-wider text-muted-foreground uppercase select-none">
														{subGroup.name}
													</span>
												</CollapsibleTrigger>

												<CollapsibleContent>
													<For each={subGroup.permissions}>
														{(permission) => (
															<label
																key={permission.key}
																class={`flex items-center gap-2.5 rounded py-1.5 pr-2 pl-14 transition-colors hover:bg-muted/50 ${
																	props.disabled
																		? "cursor-not-allowed opacity-50"
																		: "cursor-pointer"
																}`}
															>
																<Checkbox
																	checked={permission.checked}
																	disabled={props.disabled}
																	onCheckedChange={(checked) =>
																		state.togglePermissions(
																			[permission.key],
																			checked,
																		)
																	}
																/>
																<span class="text-sm text-foreground/90">
																	{permission.label}
																</span>
															</label>
														)}
													</For>
												</CollapsibleContent>
											</Collapsible>
										)}
									</For>
								</CollapsibleContent>
							</Collapsible>
						)}
					</For>
				</div>
			</Show>

			<Show when={props.showPreview !== false && state.selected.length > 0}>
				<div class="rounded-md bg-muted p-3">
					<p class="mb-2 text-xs text-muted-foreground">
						{`Selected permissions (${state.selected.length}):`}
					</p>
					<ul class="space-y-1 font-mono text-xs">
						<For each={state.selected}>
							{(permission) => (
								<li key={permission} class="text-muted-foreground">
									{permission}
								</li>
							)}
						</For>
					</ul>
				</div>
			</Show>
		</div>
	);
}
