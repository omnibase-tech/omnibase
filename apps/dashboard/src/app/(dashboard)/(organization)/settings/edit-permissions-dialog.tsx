"use client";

import type { NamespaceDefinitionResponse } from "@omnibase/sdk";
import { PermissionsSelectorTree } from "@omnibase/shadcn";
import { Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { managedHostingRequest } from "@/lib/billing";
import type { APIKey } from "./actions";
import { allTenantPermissionKeys } from "./all-permissions";
import { permissionsFromKeys, splitPermissions } from "./key-permissions";

interface EditPermissionsDialogProps {
	apiKey: APIKey;
	definitions: NamespaceDefinitionResponse[];
	onClose: () => void;
	onSaved: () => void | Promise<void>;
}

export function EditPermissionsDialog({
	apiKey,
	definitions,
	onClose,
	onSaved,
}: EditPermissionsDialogProps) {
	const all = useMemo(
		() => allTenantPermissionKeys(definitions),
		[definitions],
	);
	const initial = useMemo(
		() => splitPermissions(apiKey.permissions ?? [], definitions),
		[apiKey.permissions, definitions],
	);
	const [selected, setSelected] = useState(initial.selected);
	const [saving, setSaving] = useState(false);

	const added = selected.filter((key) => !initial.selected.includes(key));
	const removed = initial.selected.filter((key) => !selected.includes(key));
	const allSelected = all.every((key) => selected.includes(key));
	const empty = selected.length + initial.kept.length === 0;

	const save = async () => {
		setSaving(true);
		try {
			await managedHostingRequest(`/api-keys/${apiKey.id}/permissions`, {
				method: "PUT",
				body: {
					permissions: [
						...permissionsFromKeys(selected, definitions),
						...initial.kept,
					],
				},
			});
			toast.success("Permissions saved");
			onClose();
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Failed to save permissions",
			);
		} finally {
			setSaving(false);
			await onSaved();
		}
	};

	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open && !saving) onClose();
			}}
		>
			<DialogContent className="sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle>Edit permissions</DialogTitle>
					<DialogDescription>
						Choose what {apiKey.name} can do. The key itself stays the same.
					</DialogDescription>
				</DialogHeader>
				<div className="flex items-center justify-between gap-2 text-sm">
					<span className="text-muted-foreground">
						{added.length} to add, {removed.length} to remove
					</span>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => setSelected(allSelected ? [] : all)}
						disabled={saving}
					>
						{allSelected ? "Clear all" : "Select all"}
					</Button>
				</div>
				<PermissionsSelectorTree
					definitions={definitions}
					value={selected}
					onChange={setSelected}
					disabled={saving}
					showPreview={false}
					defaultNamespace="tenant"
				/>
				<DialogFooter>
					<Button
						type="button"
						variant="outline"
						onClick={onClose}
						disabled={saving}
					>
						Cancel
					</Button>
					<Button
						type="button"
						onClick={save}
						disabled={saving || empty || added.length + removed.length === 0}
					>
						{saving && <Loader2 className="animate-spin" />}
						Save
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
