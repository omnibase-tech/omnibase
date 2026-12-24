<template>
  <div data-omnibase="" :class="`space-y-4 ${className || ''}`">
    <div class="flex gap-2" data-omnibase="">
      <label class="block flex-1" data-omnibase=""
        ><span
          class="mb-1 block text-xs font-medium text-muted-foreground"
          data-omnibase=""
        >
          Namespace </span
        ><Select
          placeholder="Select namespace..."
          :className="selectClassName"
          :options="namespaceOptions"
          :value="namespace"
          :disabled="disabled"
          :onChange="(value) => selectNamespace(value)"
        ></Select
      ></label>
      <template v-if="requiresResource">
        <label class="block flex-1" data-omnibase=""
          ><span
            class="mb-1 block text-xs font-medium text-muted-foreground"
            data-omnibase=""
          >
            Resource </span
          ><Select
            :className="selectClassName"
            :options="resourceOptions"
            :value="objectId"
            :placeholder="
              resourceOptions.length === 0
                ? 'No resources available'
                : 'Select resource...'
            "
            :disabled="disabled || resourceOptions.length === 0"
            :onChange="(value) => selectResource(value)"
          ></Select
        ></label>
      </template>
    </div>
    <template v-if="namespace !== '' && (!requiresResource || objectId !== '')">
      <div
        class="max-h-100 overflow-y-auto rounded-md border p-2"
        data-omnibase=""
      >
        <template
          :key="permission.key"
          v-for="(permission, index) in tree.ungrouped"
        >
          <label
            data-omnibase=""
            :class="`flex items-center gap-2.5 rounded py-1.5 pr-2 pl-6 transition-colors hover:bg-muted/50 ${
              disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
            }`"
            ><Checkbox
              :checked="permission.checked"
              :disabled="disabled"
              :onCheckedChange="
                (checked) => togglePermissions([permission.key], checked)
              "
            ></Checkbox
            ><span class="text-sm text-foreground/90" data-omnibase="">{{
              permission.label
            }}</span></label
          > </template
        ><template :key="group.key" v-for="(group, index) in tree.groups">
          <Collapsible
            :open="group.open"
            :onOpenChange="(open) => setGroupOpen(group.key, open)"
            ><CollapsibleTrigger :className="groupTriggerClassName"
              ><svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                data-omnibase=""
                :class="`h-4 w-4 shrink-0 text-foreground/70 transition-transform duration-200 ${
                  group.open ? 'rotate-90' : ''
                }`"
              >
                <title data-omnibase="">toggle group icon</title>
                <path d="m9 18 6-6-6-6" data-omnibase=""></path></svg
              ><label class="flex items-center" data-omnibase=""
                ><span class="sr-only" data-omnibase="">{{
                  `Select all ${group.name}`
                }}</span
                ><Checkbox
                  :checked="group.checked"
                  :disabled="disabled"
                  :onCheckedChange="
                    (checked) => togglePermissions(group.allKeys, checked)
                  "
                ></Checkbox></label
              ><span
                class="text-sm font-semibold text-foreground select-none"
                data-omnibase=""
                >{{ group.name }}</span
              ></CollapsibleTrigger
            ><CollapsibleContent
              ><template
                :key="permission.key"
                v-for="(permission, index) in group.permissions"
              >
                <label
                  data-omnibase=""
                  :class="`flex items-center gap-2.5 rounded py-1.5 pr-2 pl-10 transition-colors hover:bg-muted/50 ${
                    disabled
                      ? 'cursor-not-allowed opacity-50'
                      : 'cursor-pointer'
                  }`"
                  ><Checkbox
                    :checked="permission.checked"
                    :disabled="disabled"
                    :onCheckedChange="
                      (checked) => togglePermissions([permission.key], checked)
                    "
                  ></Checkbox
                  ><span class="text-sm text-foreground/90" data-omnibase="">{{
                    permission.label
                  }}</span></label
                > </template
              ><template
                :key="subGroup.key"
                v-for="(subGroup, index) in group.subGroups"
              >
                <Collapsible
                  :open="subGroup.open"
                  :onOpenChange="(open) => setGroupOpen(subGroup.key, open)"
                  ><CollapsibleTrigger :className="subGroupTriggerClassName"
                    ><svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      data-omnibase=""
                      :class="`h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-200 ${
                        subGroup.open ? 'rotate-90' : ''
                      }`"
                    >
                      <title data-omnibase="">toggle subgroup icon</title>
                      <path d="m9 18 6-6-6-6" data-omnibase=""></path></svg
                    ><label class="flex items-center" data-omnibase=""
                      ><span class="sr-only" data-omnibase="">{{
                        `Select all ${subGroup.name}`
                      }}</span
                      ><Checkbox
                        :checked="subGroup.checked"
                        :disabled="disabled"
                        :onCheckedChange="
                          (checked) =>
                            togglePermissions(
                              subGroup.permissions.map((item) => item.key),
                              checked
                            )
                        "
                      ></Checkbox></label
                    ><span
                      class="text-xs font-medium tracking-wider text-muted-foreground uppercase select-none"
                      data-omnibase=""
                      >{{ subGroup.name }}</span
                    ></CollapsibleTrigger
                  ><CollapsibleContent
                    ><template
                      :key="permission.key"
                      v-for="(permission, index) in subGroup.permissions"
                    >
                      <label
                        data-omnibase=""
                        :class="`flex items-center gap-2.5 rounded py-1.5 pr-2 pl-14 transition-colors hover:bg-muted/50 ${
                          disabled
                            ? 'cursor-not-allowed opacity-50'
                            : 'cursor-pointer'
                        }`"
                        ><Checkbox
                          :checked="permission.checked"
                          :disabled="disabled"
                          :onCheckedChange="
                            (checked) =>
                              togglePermissions([permission.key], checked)
                          "
                        ></Checkbox
                        ><span
                          class="text-sm text-foreground/90"
                          data-omnibase=""
                          >{{ permission.label }}</span
                        ></label
                      >
                    </template></CollapsibleContent
                  ></Collapsible
                >
              </template></CollapsibleContent
            ></Collapsible
          >
        </template>
      </div>
    </template>

    <template v-if="showPreview !== false && selected.length > 0">
      <div class="rounded-md bg-muted p-3" data-omnibase="">
        <p class="mb-2 text-xs text-muted-foreground" data-omnibase="">
          {{ `Selected permissions (${selected.length}):` }}
        </p>
        <ul class="space-y-1 font-mono text-xs" data-omnibase="">
          <template :key="permission" v-for="(permission, index) in selected">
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
import Checkbox from "../base/checkbox.vue";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../base/collapsible";
import Select from "../base/select.vue";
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

export default defineComponent({
  name: "permissions-selector-tree",
  components: {
    Select: Select,
    Checkbox: Checkbox,
    Collapsible: Collapsible,
    CollapsibleTrigger: CollapsibleTrigger,
    CollapsibleContent: CollapsibleContent,
  },
  props: [
    "definitions",
    "defaultNamespace",
    "value",
    "namespaceMap",
    "onChange",
    "className",
    "disabled",
    "showPreview",
  ],

  data() {
    return {
      namespace:
        findDefinition(this.definitions, this.defaultNamespace || "")
          ?.namespace || "",
      objectId: "",
      closedGroups: {},
      selectClassName: "w-full",
      groupTriggerClassName:
        "mt-1 flex w-full items-center gap-2 rounded bg-muted/30 px-2 py-2 transition-colors hover:bg-muted/50",
      subGroupTriggerClassName:
        "flex w-full items-center gap-2 rounded py-1.5 pr-2 pl-6 transition-colors hover:bg-muted/50",
    };
  },

  computed: {
    selected() {
      return this.value || [];
    },
    namespaceOptions() {
      return (this.definitions || []).map((definition) => ({
        value: definition.namespace,
        label: definition.namespace,
      }));
    },
    requiresResource() {
      return this.namespace !== "" && this.namespace.toLowerCase() !== "tenant";
    },
    resourceOptions() {
      const resources = this.namespaceMap?.[this.namespace.toLowerCase()] || [];
      return resources.map((resource) => ({
        value: resource.id,
        label: resource.label,
      }));
    },
    tree() {
      return buildTree(
        findDefinition(this.definitions, this.namespace),
        this.objectId,
        this.value || [],
        this.closedGroups
      );
    },
  },

  methods: {
    selectNamespace(namespace: string) {
      this.namespace = namespace;
      this.objectId = "";
      this.closedGroups = {};
    },
    selectResource(objectId: string) {
      this.objectId = objectId;
    },
    setGroupOpen(key: string, open: boolean) {
      if (Boolean((this.closedGroups as any)[key]) === !open) return;
      this.closedGroups = {
        ...this.closedGroups,
        [key]: !open,
      };
    },
    togglePermissions(keys: string[], checked: boolean) {
      const others = (this.value || []).filter((key) => !keys.includes(key));
      this.onChange?.(checked ? [...others, ...keys] : others);
    },
  },
});
</script>