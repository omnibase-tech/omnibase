import { expect, test } from "bun:test";
import { keepOwnItems } from "./role-permissions";

const items = { project: ["mine"] };

test("keeps organization permissions and the organization's own projects", () => {
	const permissions = ["tenant#can_invite_user", "project:mine#can_view"];
	expect(keepOwnItems(permissions, items)).toEqual(permissions);
});

test("drops items that belong to someone else", () => {
	expect(
		keepOwnItems(
			[
				"project:theirs#can_view",
				"Project:theirs#can_view",
				"project:mine:theirs#can_view",
				"tenant:theirs#can_invite_user",
				"projectbranch:mine#owner",
				"constructor:mine#can_view",
				"tenant#can_view_users",
			],
			items,
		),
	).toEqual(["tenant#can_view_users"]);
});
