<template>
  <div data-omnibase="" :class="`space-y-4 ${className || ''}`">
    <div class="space-y-3" data-omnibase="">
      <template :key="row.id" v-for="(row, index) in rowViews">
        <div class="flex items-start gap-2" data-omnibase="">
          <Button
            variant="ghost"
            size="icon"
            :className="removeClassName"
            :disabled="disabled || row.blank"
            :onClick="(event) => removeRow(row.id)"
            ><svg
              class="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              data-omnibase=""
            >
              <title data-omnibase="">Remove permission</title>
              <path d="M3 6h18" data-omnibase=""></path>
              <path
                d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"
                data-omnibase=""
              ></path>
              <path
                d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"
                data-omnibase=""
              ></path>
              <path d="M10 11v6" data-omnibase=""></path>
              <path d="M14 11v6" data-omnibase=""></path></svg
          ></Button>
          <div
            class="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row"
            data-omnibase=""
          >
            <Combobox
              placeholder="Namespace"
              searchPlaceholder="Search namespaces..."
              :className="comboboxClassName"
              :options="namespaceOptions"
              :value="row.namespace"
              :disabled="disabled"
              :onChange="(namespace) => selectNamespace(row.id, namespace)"
            ></Combobox
            ><Combobox
              placeholder="Permission"
              searchPlaceholder="Search permissions..."
              :className="comboboxClassName"
              :options="row.relationOptions"
              :value="row.relation"
              :disabled="disabled"
              :onChange="(relation) => selectRelation(row.id, relation)"
              :onSelectMultiple="
                (relations) => selectRelations(row.id, relations)
              "
            ></Combobox>
            <template v-if="row.needsResource">
              <Combobox
                placeholder="Resource"
                searchPlaceholder="Search resources..."
                align="end"
                :className="comboboxClassName"
                :options="row.resourceOptions"
                :value="row.objectId"
                :disabled="disabled"
                :onChange="(objectId) => selectResource(row.id, objectId)"
              ></Combobox>
            </template>
          </div>
        </div>
      </template>
    </div>
    <template v-if="showPreview !== false && permissions.length > 0">
      <div class="rounded-md bg-muted p-3" data-omnibase="">
        <p class="mb-2 text-xs text-muted-foreground" data-omnibase="">
          Permissions to be granted:
        </p>
        <ul class="space-y-1 font-mono text-xs" data-omnibase="">
          <template
            :key="permission"
            v-for="(permission, index) in permissions"
          >
            <li class="text-muted-foreground" data-omnibase="">
              {{ permission }}
            </li>
          </template>
        </ul>
      </div>
    </template>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

import type { NamespaceDefinitionResponse as NamespaceDefinition } from "@omnibase/sdk";
import Button from "../base/button.vue";
import Combobox from "../base/combobox.vue";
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

export default defineComponent({
  name: "permissions-selector",
  components: { Button: Button, Combobox: Combobox },
  props: [
    "definitions",
    "value",
    "disabled",
    "namespaceMap",
    "onChange",
    "className",
    "showPreview",
  ],

  data() {
    return {
      editedRows: NO_ROWS,
      nextId: 0,
      comboboxClassName: "min-w-0 flex-1",
      removeClassName: "shrink-0 text-muted-foreground",
    };
  },

  computed: {
    rows() {
      return buildRows(
        this.definitions,
        this.value || [],
        this.editedRows,
        `row-${this.nextId}`,
        !!this.disabled
      );
    },
    rowViews() {
      return this.rows.map((row) => ({
        id: row.id,
        namespace: row.namespace,
        relation: row.relation,
        objectId: row.objectId,
        blank: row.namespace === "",
        needsResource: needsResource(row.namespace),
        relationOptions: getRelationOptions(
          findDefinition(this.definitions, row.namespace)
        ),
        resourceOptions: (
          this.namespaceMap?.[row.namespace.toLowerCase()] || []
        ).map((resource) => ({
          value: resource.id,
          label: resource.label,
        })),
      }));
    },
    namespaceOptions() {
      return (this.definitions || []).map((definition) => ({
        value: definition.namespace,
        label: definition.namespace,
      }));
    },
    permissions() {
      return toPermissions(this.rows);
    },
  },

  methods: {
    commit(rows: any[]) {
      const before = this.permissions;
      const after = toPermissions(rows);
      this.editedRows = rows.filter((row) => row.namespace !== "");
      this.nextId = this.nextId + 1;
      if (after.join() !== before.join()) this.onChange?.(after);
    },
    selectNamespace(id: string, namespace: string) {
      this.commit(
        this.rows.map((row) =>
          row.id === id && row.namespace !== namespace
            ? {
                ...createRow(id),
                namespace,
              }
            : row
        )
      );
    },
    selectRelation(id: string, relation: string) {
      this.commit(
        this.rows.map((row) =>
          row.id === id && row.relation !== relation
            ? {
                ...row,
                relation,
                unscoped: false,
              }
            : row
        )
      );
    },
    selectRelations(id: string, relations: string[]) {
      this.commit(
        addRelations(this.rows, id, relations, `batch-${this.nextId}`)
      );
    },
    selectResource(id: string, objectId: string) {
      const batch = this.rows.find((row) => row.id === id)?.batch || "";
      this.commit(
        this.rows.map((row) =>
          row.id === id ||
          (batch !== "" && row.batch === batch && row.objectId === "")
            ? {
                ...row,
                objectId,
              }
            : row
        )
      );
    },
    removeRow(id: string) {
      this.commit(this.rows.filter((row) => row.id !== id));
    },
    needsResource,
  },
});
</script>