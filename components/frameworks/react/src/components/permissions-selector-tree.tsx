"use client";
import * as React from "react";
import { useState } from "react";

/** biome-ignore-all lint/a11y/noLabelWithoutControl: intenationally supressing the label rule */

export interface NamespaceMapEntry {
  id: string;
  label: string;
}
/** biome-ignore-all lint/a11y/noLabelWithoutControl: intenationally supressing the label rule */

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
/** biome-ignore-all lint/a11y/noLabelWithoutControl: intenationally supressing the label rule */

interface PermissionNode {
  key: string;
  label: string;
  checked: boolean;
}
/** biome-ignore-all lint/a11y/noLabelWithoutControl: intenationally supressing the label rule */

interface SubGroupNode {
  key: string;
  name: string;
  open: boolean;
  checked: boolean;
  permissions: PermissionNode[];
}
/** biome-ignore-all lint/a11y/noLabelWithoutControl: intenationally supressing the label rule */

interface GroupNode extends SubGroupNode {
  subGroups: SubGroupNode[];
  /** Every permission key in the group, including subgroups */
  allKeys: string[];
}
/** biome-ignore-all lint/a11y/noLabelWithoutControl: intenationally supressing the label rule */

interface PermissionTree {
  ungrouped: PermissionNode[];
  groups: GroupNode[];
}

import type { NamespaceDefinitionResponse as NamespaceDefinition } from "@omnibase/sdk";
import Checkbox from "../base/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../base/collapsible";
import Select from "../base/select";
const findDefinition = (
  definitions: NamespaceDefinition[],
  namespace: string
): NamespaceDefinition | undefined =>
  (definitions || []).find(
    (definition) =>
      definition.namespace.toLowerCase() === namespace.toLowerCase()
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
  objectId: string
): string => {
  const name = namespace.toLowerCase();
  return name === "tenant" || !objectId
    ? `${name}#${relation}`
    : `${name}:${objectId}#${relation}`;
};

// Holds everything the template shows, so it never has to look up state itself
// Holds everything the template shows, so it never has to look up state itself
const buildTree = (
  definition: NamespaceDefinition | undefined,
  objectId: string,
  selected: string[],
  closedGroups: Record<string, boolean>
): PermissionTree => {
  const tree: PermissionTree = {
    ungrouped: [],
    groups: [],
  };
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
      objectId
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

function PermissionsSelectorTree(props: PermissionsSelectorTreeProps) {
  const [namespace, setNamespace] = useState(
    () =>
      findDefinition(props.definitions, props.defaultNamespace || "")
        ?.namespace || ""
  );

  const [objectId, setObjectId] = useState(() => "");

  const [closedGroups, setClosedGroups] = useState(() => ({}));

  const [selectClassName, setSelectClassName] = useState(() => "w-full");

  const [groupTriggerClassName, setGroupTriggerClassName] = useState(
    () =>
      "mt-1 flex w-full items-center gap-2 rounded bg-muted/30 px-2 py-2 transition-colors hover:bg-muted/50"
  );

  const [subGroupTriggerClassName, setSubGroupTriggerClassName] = useState(
    () =>
      "flex w-full items-center gap-2 rounded py-1.5 pr-2 pl-6 transition-colors hover:bg-muted/50"
  );

  function selected() {
    return props.value || [];
  }

  function namespaceOptions() {
    return (props.definitions || []).map((definition) => ({
      value: definition.namespace,
      label: definition.namespace,
    }));
  }

  function requiresResource() {
    return namespace !== "" && namespace.toLowerCase() !== "tenant";
  }

  function resourceOptions() {
    const resources = props.namespaceMap?.[namespace.toLowerCase()] || [];
    return resources.map((resource) => ({
      value: resource.id,
      label: resource.label,
    }));
  }

  function tree() {
    return buildTree(
      findDefinition(props.definitions, namespace),
      objectId,
      props.value || [],
      closedGroups
    );
  }

  function selectNamespace(namespace: string) {
    setNamespace(namespace);
    setObjectId("");
    setClosedGroups({});
  }

  function selectResource(objectId: string) {
    setObjectId(objectId);
  }

  function setGroupOpen(key: string, open: boolean) {
    if (Boolean((closedGroups as any)[key]) === !open) return;
    setClosedGroups({
      ...closedGroups,
      [key]: !open,
    });
  }

  function togglePermissions(keys: string[], checked: boolean) {
    const others = (props.value || []).filter((key) => !keys.includes(key));
    props.onChange?.(checked ? [...others, ...keys] : others);
  }

  return (
    <div data-omnibase="" className={`space-y-4 ${props.className || ""}`}>
      <div className="flex gap-2" data-omnibase="">
        <label className="block flex-1" data-omnibase="">
          <span
            className="mb-1 block text-xs font-medium text-muted-foreground"
            data-omnibase=""
          >
            Namespace
          </span>
          <Select
            placeholder="Select namespace..."
            className={selectClassName}
            options={namespaceOptions()}
            value={namespace}
            disabled={props.disabled}
            onChange={(value) => selectNamespace(value)}
          />
        </label>
        {requiresResource() ? (
          <label className="block flex-1" data-omnibase="">
            <span
              className="mb-1 block text-xs font-medium text-muted-foreground"
              data-omnibase=""
            >
              Resource
            </span>
            <Select
              className={selectClassName}
              options={resourceOptions()}
              value={objectId}
              placeholder={
                resourceOptions().length === 0
                  ? "No resources available"
                  : "Select resource..."
              }
              disabled={props.disabled || resourceOptions().length === 0}
              onChange={(value) => selectResource(value)}
            />
          </label>
        ) : null}
      </div>
      {namespace !== "" && (!requiresResource() || objectId !== "") ? (
        <div
          className="max-h-100 overflow-y-auto rounded-md border p-2"
          data-omnibase=""
        >
          {tree().ungrouped?.map((permission) => (
            <label
              data-omnibase=""
              key={permission.key}
              className={`flex items-center gap-2.5 rounded py-1.5 pr-2 pl-6 transition-colors hover:bg-muted/50 ${
                props.disabled
                  ? "cursor-not-allowed opacity-50"
                  : "cursor-pointer"
              }`}
            >
              <Checkbox
                checked={permission.checked}
                disabled={props.disabled}
                onCheckedChange={(checked) =>
                  togglePermissions([permission.key], checked)
                }
              />
              <span className="text-sm text-foreground/90" data-omnibase="">
                {permission.label}
              </span>
            </label>
          ))}
          {tree().groups?.map((group) => (
            <Collapsible
              key={group.key}
              open={group.open}
              onOpenChange={(open) => setGroupOpen(group.key, open)}
            >
              <CollapsibleTrigger className={groupTriggerClassName}>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  data-omnibase=""
                  className={`h-4 w-4 shrink-0 text-foreground/70 transition-transform duration-200 ${
                    group.open ? "rotate-90" : ""
                  }`}
                >
                  <title data-omnibase="">toggle group icon</title>
                  <path d="m9 18 6-6-6-6" data-omnibase="" />
                </svg>
                <label className="flex items-center" data-omnibase="">
                  <span
                    className="sr-only"
                    data-omnibase=""
                  >{`Select all ${group.name}`}</span>
                  <Checkbox
                    checked={group.checked}
                    disabled={props.disabled}
                    onCheckedChange={(checked) =>
                      togglePermissions(group.allKeys, checked)
                    }
                  />
                </label>
                <span
                  className="text-sm font-semibold text-foreground select-none"
                  data-omnibase=""
                >
                  {group.name}
                </span>
              </CollapsibleTrigger>
              <CollapsibleContent>
                {group.permissions?.map((permission) => (
                  <label
                    data-omnibase=""
                    key={permission.key}
                    className={`flex items-center gap-2.5 rounded py-1.5 pr-2 pl-10 transition-colors hover:bg-muted/50 ${
                      props.disabled
                        ? "cursor-not-allowed opacity-50"
                        : "cursor-pointer"
                    }`}
                  >
                    <Checkbox
                      checked={permission.checked}
                      disabled={props.disabled}
                      onCheckedChange={(checked) =>
                        togglePermissions([permission.key], checked)
                      }
                    />
                    <span
                      className="text-sm text-foreground/90"
                      data-omnibase=""
                    >
                      {permission.label}
                    </span>
                  </label>
                ))}
                {group.subGroups?.map((subGroup) => (
                  <Collapsible
                    key={subGroup.key}
                    open={subGroup.open}
                    onOpenChange={(open) => setGroupOpen(subGroup.key, open)}
                  >
                    <CollapsibleTrigger className={subGroupTriggerClassName}>
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        data-omnibase=""
                        className={`h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-200 ${
                          subGroup.open ? "rotate-90" : ""
                        }`}
                      >
                        <title data-omnibase="">toggle subgroup icon</title>
                        <path d="m9 18 6-6-6-6" data-omnibase="" />
                      </svg>
                      <label className="flex items-center" data-omnibase="">
                        <span
                          className="sr-only"
                          data-omnibase=""
                        >{`Select all ${subGroup.name}`}</span>
                        <Checkbox
                          checked={subGroup.checked}
                          disabled={props.disabled}
                          onCheckedChange={(checked) =>
                            togglePermissions(
                              subGroup.permissions.map((item) => item.key),
                              checked
                            )
                          }
                        />
                      </label>
                      <span
                        className="text-xs font-medium tracking-wider text-muted-foreground uppercase select-none"
                        data-omnibase=""
                      >
                        {subGroup.name}
                      </span>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      {subGroup.permissions?.map((permission) => (
                        <label
                          data-omnibase=""
                          key={permission.key}
                          className={`flex items-center gap-2.5 rounded py-1.5 pr-2 pl-14 transition-colors hover:bg-muted/50 ${
                            props.disabled
                              ? "cursor-not-allowed opacity-50"
                              : "cursor-pointer"
                          }`}
                        >
                          <Checkbox
                            checked={permission.checked}
                            disabled={props.disabled}
                            onCheckedChange={(checked) =>
                              togglePermissions([permission.key], checked)
                            }
                          />
                          <span
                            className="text-sm text-foreground/90"
                            data-omnibase=""
                          >
                            {permission.label}
                          </span>
                        </label>
                      ))}
                    </CollapsibleContent>
                  </Collapsible>
                ))}
              </CollapsibleContent>
            </Collapsible>
          ))}
        </div>
      ) : null}
      {props.showPreview !== false && selected().length > 0 ? (
        <div className="rounded-md bg-muted p-3" data-omnibase="">
          <p
            className="mb-2 text-xs text-muted-foreground"
            data-omnibase=""
          >{`Selected permissions (${selected().length}):`}</p>
          <ul className="space-y-1 font-mono text-xs" data-omnibase="">
            {selected()?.map((permission) => (
              <li
                className="text-muted-foreground"
                data-omnibase=""
                key={permission}
              >
                {permission}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export default PermissionsSelectorTree;
