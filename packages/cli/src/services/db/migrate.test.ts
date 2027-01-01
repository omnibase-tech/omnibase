import { describe, expect, test } from "bun:test";
import {
	type AppliedRevision,
	ROLLBACK_ALL,
	requestedRollbackSteps,
	rollbackSteps,
	rollbackVersions,
} from "./migrate";

const revisions = (...versions: string[]): AppliedRevision[] =>
	versions.map((version) => ({
		version,
		description: version,
		type: "execute",
		applied: 1,
		total: 1,
	}));

describe("rollbackVersions", () => {
	test("returns versions in applied order", () => {
		expect(rollbackVersions(revisions("100", "200", "300"))).toEqual([
			"100",
			"200",
			"300",
		]);
	});

	test("excludes the Atlas baseline", () => {
		const applied = revisions("100", "200");
		applied.unshift({
			version: "100",
			description: "baseline",
			type: "baseline",
			applied: 0,
			total: 0,
		});
		expect(rollbackVersions(applied)).toEqual(["100", "200"]);
	});

	test("does not mutate the caller's list", () => {
		const applied = revisions("100", "200");
		rollbackVersions(applied);
		expect(applied.map((r) => r.version)).toEqual(["100", "200"]);
	});
});

describe("rollbackSteps", () => {
	test("rollback-all rolls back every applied migration", () => {
		expect(rollbackSteps(["100", "200", "300"], ROLLBACK_ALL)).toBe(3);
	});

	test("rollback-all on a single migration rolls back that one", () => {
		expect(rollbackSteps(["100"], ROLLBACK_ALL)).toBe(1);
	});

	test("rolling back to the oldest target undoes everything newer", () => {
		expect(rollbackSteps(["100", "200", "300"], "100")).toBe(2);
	});

	test("rolling back to a middle target undoes only newer ones", () => {
		expect(rollbackSteps(["100", "200", "300"], "200")).toBe(1);
	});

	test("unknown selection yields zero steps", () => {
		expect(rollbackSteps(["100", "200"], "999")).toBe(0);
	});
});

describe("requestedRollbackSteps", () => {
	const versions = ["100", "200", "300"];

	test("uses --steps, and --name as the version to go back to", () => {
		expect(requestedRollbackSteps(versions, { steps: "2" })).toBe(2);
		expect(requestedRollbackSteps(versions, { name: "100_init" })).toBe(2);
	});

	test("asks when neither is given", () => {
		expect(requestedRollbackSteps(versions, {})).toBeNull();
	});

	test("rejects values that don't match an applied migration", () => {
		for (const steps of ["0", "4", "x", "1.5"]) {
			expect(() => requestedRollbackSteps(versions, { steps })).toThrow(
				"from 1 to 3",
			);
		}
		expect(() => requestedRollbackSteps(versions, { name: "999_x" })).toThrow(
			"isn't applied",
		);
		expect(() => requestedRollbackSteps(versions, { name: "300_x" })).toThrow(
			"already the latest",
		);
	});
});
