"use client";
import * as React from "react";
import { useState } from "react";

export interface PermissionsSelectorProps {
  /** Namespaces and the permissions they offer */
  definitions: NamespaceDefinition[];
  /** Resources per namespace, keyed by the lowercase namespace name */
  namespaceMap?: Record<
    string,
    {
      id: string;
      label: string;
    }[]
  >;
  /** Selected permissions, e.g. `tenant#can_view_users` or `project:id#can_rotate_keys` */
  value?: string[];
  /** Called with the full list of selected permissions. Unfinished rows are left out */
  onChange?: (permissions: string[]) => void;
  disabled?: boolean;
  /** Lists the selected permissions below the rows. Defaults to true */
  showPreview?: boolean;
  /** Additional CSS classes */
  className?: string;
}
interface PermissionRow {
  id: string;
  namespace: string;
  relation: string;
  objectId: string;
  /** Shared by rows that were added together as a group */
  batch: string;
  /** Came from `value` without a resource, so it is complete without one */
  unscoped: boolean;
}

// Typed here because Mitosis drops type assertions inside useStore

import type { NamespaceDefinitionResponse as NamespaceDefinition } from "@omnibase/sdk";
import Button from "../base/button";
import Combobox from "../base/combobox";
// Typed here because Mitosis drops type assertions inside useStore
const NO_ROWS: PermissionRow[] = [];
const createRow = (id: string): PermissionRow => ({
  id,
  namespace: "",
  relation: "",
  objectId: "",
  batch: "",
  unscoped: false,
});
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
const getRelationOptions = (definition: NamespaceDefinition | undefined) => {
  const metadata = definition?.relationsMetadata || [];
  return metadata.length > 0
    ? metadata.map((relation) => ({
        value: relation.name,
        label: relation.displayName,
        group: relation.group,
        subGroup: relation.subGroup,
      }))
    : (definition?.relations || [])
        .filter((name) => name.startsWith("can_") || name.startsWith("is_"))
        .map((name) => ({
          value: name,
          label: formatRelation(name),
        }));
};
const needsResource = (namespace: string): boolean =>
  namespace !== "" && namespace.toLowerCase() !== "tenant";

// Empty while the row is unfinished, so a missing resource never grants access to all of them
// Empty while the row is unfinished, so a missing resource never grants access to all of them
const toPermission = (row: PermissionRow): string => {
  if (!row.namespace || !row.relation) return "";
  const name = row.namespace.toLowerCase();
  if (row.objectId) return `${name}:${row.objectId}#${row.relation}`;
  return !needsResource(name) || row.unscoped ? `${name}#${row.relation}` : "";
};
const toPermissions = (rows: PermissionRow[]): string[] => [
  ...new Set(rows.map(toPermission).filter((permission) => permission !== "")),
];
const fromPermission = (
  definitions: NamespaceDefinition[],
  permission: string,
  id: string
): PermissionRow => {
  const hash = permission.indexOf("#");
  const target = permission.slice(0, hash);
  const colon = target.indexOf(":");
  const namespace = colon === -1 ? target : target.slice(0, colon);
  const objectId = colon === -1 ? "" : target.slice(colon + 1);
  return {
    ...createRow(id),
    namespace: findDefinition(definitions, namespace)?.namespace || namespace,
    relation: permission.slice(hash + 1),
    objectId,
    unscoped: objectId === "",
  };
};

// `value` decides which permissions exist. The edited rows only add their order
// and the unfinished rows, which `value` cannot represent.
// `value` decides which permissions exist. The edited rows only add their order
// and the unfinished rows, which `value` cannot represent.
const buildRows = (
  definitions: NamespaceDefinition[],
  value: string[],
  editedRows: PermissionRow[],
  blankId: string,
  disabled: boolean
): PermissionRow[] => {
  const permissions = (value || [])
    .filter((permission) => permission.includes("#"))
    .map((permission) => {
      const end = permission.search(/[:#]/);
      return permission.slice(0, end).toLowerCase() + permission.slice(end);
    });
  const rows = editedRows.filter((row) => {
    const permission = toPermission(row);
    return permission === "" || permissions.includes(permission);
  });
  const shown = toPermissions(rows);
  for (const permission of new Set(permissions)) {
    if (shown.includes(permission)) continue;
    let id = permission;
    while (rows.some((row) => row.id === id)) id += "+";
    rows.push(fromPermission(definitions, permission, id));
  }
  if (!disabled || rows.length === 0) rows.push(createRow(blankId));
  return rows;
};
const addRelations = (
  rows: PermissionRow[],
  id: string,
  relations: string[],
  batch: string
): PermissionRow[] => {
  const target = rows.find((row) => row.id === id);
  if (!target) return rows;
  const existing = rows
    .filter(
      (row) =>
        row.id !== id &&
        row.namespace === target.namespace &&
        row.objectId === target.objectId
    )
    .map((row) => row.relation);
  const added = relations.filter((relation) => !existing.includes(relation));
  if (added.length === 0) return rows;

  // The edited row takes the first permission, or keeps its own if the group has it
  const first = added.includes(target.relation) ? target.relation : added[0];
  const base = {
    ...target,
    batch,
    unscoped: false,
  };
  return rows.flatMap((row) =>
    row.id === id
      ? [
          {
            ...base,
            relation: first,
          },
          ...added
            .filter((relation) => relation !== first)
            .map((relation) => ({
              ...base,
              id: `${batch}:${relation}`,
              relation,
            })),
        ]
      : [row]
  );
};

function PermissionsSelector(props: PermissionsSelectorProps) {
  const [editedRows, setEditedRows] = useState(() => NO_ROWS);

  const [nextId, setNextId] = useState(() => 0);

  const [comboboxClassName, setComboboxClassName] = useState(
    () => "min-w-0 flex-1"
  );

  const [removeClassName, setRemoveClassName] = useState(
    () => "shrink-0 text-muted-foreground"
  );

  function rows() {
    return buildRows(
      props.definitions,
      props.value || [],
      editedRows,
      `row-${nextId}`,
      !!props.disabled
    );
  }

  function rowViews() {
    return rows().map((row) => ({
      id: row.id,
      namespace: row.namespace,
      relation: row.relation,
      objectId: row.objectId,
      blank: row.namespace === "",
      needsResource: needsResource(row.namespace),
      relationOptions: getRelationOptions(
        findDefinition(props.definitions, row.namespace)
      ),
      resourceOptions: (
        props.namespaceMap?.[row.namespace.toLowerCase()] || []
      ).map((resource) => ({
        value: resource.id,
        label: resource.label,
      })),
    }));
  }

  function namespaceOptions() {
    return (props.definitions || []).map((definition) => ({
      value: definition.namespace,
      label: definition.namespace,
    }));
  }

  function permissions() {
    return toPermissions(rows());
  }

  function commit(rows: any[]) {
    const before = permissions();
    const after = toPermissions(rows);
    setEditedRows(rows.filter((row) => row.namespace !== ""));
    setNextId(nextId + 1);
    if (after.join() !== before.join()) props.onChange?.(after);
  }

  function selectNamespace(id: string, namespace: string) {
    commit(
      rows().map((row) =>
        row.id === id && row.namespace !== namespace
          ? {
              ...createRow(id),
              namespace,
            }
          : row
      )
    );
  }

  function selectRelation(id: string, relation: string) {
    commit(
      rows().map((row) =>
        row.id === id && row.relation !== relation
          ? {
              ...row,
              relation,
              unscoped: false,
            }
          : row
      )
    );
  }

  function selectRelations(id: string, relations: string[]) {
    commit(addRelations(rows(), id, relations, `batch-${nextId}`));
  }

  function selectResource(id: string, objectId: string) {
    const batch = rows().find((row) => row.id === id)?.batch || "";
    commit(
      rows().map((row) =>
        row.id === id ||
        (batch !== "" && row.batch === batch && row.objectId === "")
          ? {
              ...row,
              objectId,
            }
          : row
      )
    );
  }

  function removeRow(id: string) {
    commit(rows().filter((row) => row.id !== id));
  }

  return (
    <div data-omnibase="" className={`space-y-4 ${props.className || ""}`}>
      <div className="space-y-3" data-omnibase="">
        {rowViews()?.map((row) => (
          <div className="flex items-start gap-2" data-omnibase="" key={row.id}>
            <Button
              variant="ghost"
              size="icon"
              className={removeClassName}
              disabled={props.disabled || row.blank}
              onClick={(event) => removeRow(row.id)}
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                data-omnibase=""
              >
                <title data-omnibase="">Remove permission</title>
                <path d="M3 6h18" data-omnibase="" />
                <path
                  d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"
                  data-omnibase=""
                />
                <path
                  d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"
                  data-omnibase=""
                />
                <path d="M10 11v6" data-omnibase="" />
                <path d="M14 11v6" data-omnibase="" />
              </svg>
            </Button>
            <div
              className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row"
              data-omnibase=""
            >
              <Combobox
                placeholder="Namespace"
                searchPlaceholder="Search namespaces..."
                className={comboboxClassName}
                options={namespaceOptions()}
                value={row.namespace}
                disabled={props.disabled}
                onChange={(namespace) => selectNamespace(row.id, namespace)}
              />
              <Combobox
                placeholder="Permission"
                searchPlaceholder="Search permissions..."
                className={comboboxClassName}
                options={row.relationOptions}
                value={row.relation}
                disabled={props.disabled}
                onChange={(relation) => selectRelation(row.id, relation)}
                onSelectMultiple={(relations) =>
                  selectRelations(row.id, relations)
                }
              />
              {row.needsResource ? (
                <Combobox
                  placeholder="Resource"
                  searchPlaceholder="Search resources..."
                  align="end"
                  className={comboboxClassName}
                  options={row.resourceOptions}
                  value={row.objectId}
                  disabled={props.disabled}
                  onChange={(objectId) => selectResource(row.id, objectId)}
                />
              ) : null}
            </div>
          </div>
        ))}
      </div>
      {props.showPreview !== false && permissions().length > 0 ? (
        <div className="rounded-md bg-muted p-3" data-omnibase="">
          <p className="mb-2 text-xs text-muted-foreground" data-omnibase="">
            Permissions to be granted:
          </p>
          <ul className="space-y-1 font-mono text-xs" data-omnibase="">
            {permissions()?.map((permission) => (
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

export default PermissionsSelector;
