import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as ts from "typescript";
import type { NamespaceFile } from "../../utils/permission-namespaces";

export const POLICY_RULES_FILE = "policy-rules.json";

export type PolicyRule = {
	namespace: string;
	permit: string;
	kind: "relation" | "permit" | "traverse";
	source: string;
	via_permit?: string;
	target?: string;
};

export type PolicyStep = { namespace: string; relation: string };

export type PolicyRules = { rules: PolicyRule[]; steps: PolicyStep[] };

export type PermissionModel = PolicyRules & {
	names: Map<string, Set<string>>;
	unsupported: Map<string, string>;
};

type ParsedRule = Omit<PolicyRule, "target">;

class UnsupportedPermitError extends Error {}

export function readNamespaceFiles(dir: string): NamespaceFile[] {
	if (!existsSync(dir)) return [];
	return readdirSync(dir)
		.filter((name) => name.endsWith(".ts") && name !== "types.ts")
		.map((name) => ({
			name,
			contents: readFileSync(join(dir, name), "utf-8"),
		}));
}

export function buildPermissionModel(files: NamespaceFile[]): PermissionModel {
	const parsed: ParsedRule[] = [];
	const targets = new Map<string, string[]>();
	const names = new Map<string, Set<string>>();
	const unsupported = new Map<string, string>();
	const steps = new Map<string, PolicyStep>();
	const addStep = (namespace: string, relation: string) =>
		steps.set(`${namespace}#${relation}`, { namespace, relation });

	for (const file of files) {
		const source = ts.createSourceFile(
			file.name,
			file.contents,
			ts.ScriptTarget.Latest,
			true,
		);
		for (const node of source.statements) {
			if (!ts.isClassDeclaration(node) || !node.name) continue;
			const namespace = node.name.text;
			const known = names.get(namespace) ?? new Set<string>();
			names.set(namespace, known);

			for (const member of node.members) {
				if (!ts.isPropertyDeclaration(member) || !ts.isIdentifier(member.name))
					continue;
				if (
					member.name.text === "related" &&
					member.type &&
					ts.isTypeLiteralNode(member.type)
				) {
					for (const relation of member.type.members) {
						if (!ts.isPropertySignature(relation) || !relation.type) continue;
						const name = propertyName(relation.name);
						if (!name) continue;
						known.add(name);
						const found = {
							names: [] as string[],
							subjectSets: [] as PolicyStep[],
						};
						collectTypeRefs(relation.type, found);
						targets.set(`${namespace}#${name}`, found.names);
						for (const set of found.subjectSets)
							addStep(set.namespace, set.relation);
					}
				}
				if (
					member.name.text === "permits" &&
					member.initializer &&
					ts.isObjectLiteralExpression(member.initializer)
				) {
					for (const property of member.initializer.properties) {
						const permit = property.name && propertyName(property.name);
						if (!permit) continue;
						known.add(permit);
						try {
							if (!ts.isPropertyAssignment(property)) {
								throw new UnsupportedPermitError("it isn't an arrow function");
							}
							const own: ParsedRule[] = [];
							collect(namespace, permit, permitBody(property.initializer), own);
							for (const rule of own) {
								if (
									rule.kind === "traverse" &&
									!targets.get(`${namespace}#${rule.source}`)?.length
								) {
									throw new UnsupportedPermitError(
										`"${rule.source}" has no class type in \`related\``,
									);
								}
							}
							parsed.push(...own);
						} catch (error) {
							if (!(error instanceof UnsupportedPermitError)) throw error;
							unsupported.set(`${namespace}#${permit}`, error.message);
						}
					}
				}
			}
		}
	}

	const rules = new Map<string, PolicyRule>();
	const addRule = (rule: PolicyRule) =>
		rules.set(JSON.stringify(Object.values(rule)), rule);
	for (const rule of parsed) {
		if (rule.kind !== "traverse") {
			addRule(rule);
			addStep(rule.namespace, rule.source);
			continue;
		}
		for (const target of targets.get(`${rule.namespace}#${rule.source}`) ??
			[]) {
			addRule({ ...rule, target });
			addStep(target, rule.via_permit as string);
		}
	}

	return {
		rules: [...rules.values()],
		steps: [...steps.values()],
		names,
		unsupported,
	};
}

export function checkPermission(
	model: PermissionModel,
	namespace: string,
	permit: string,
): void {
	const known = model.names.get(namespace);
	if (!known) {
		throw new Error(
			`can(${namespace}, "${permit}"): there is no ${namespace} class in omnibase/permissions.`,
		);
	}
	if (!known.has(permit)) {
		throw new Error(
			`can(${namespace}, "${permit}"): ${namespace} has no "${permit}". It has: ${[...known].sort().join(", ")}.`,
		);
	}

	const queue = [[namespace, permit]];
	const seen = new Set<string>();
	for (const [ns, name] of queue) {
		const key = `${ns}#${name}`;
		if (seen.has(key)) continue;
		seen.add(key);
		const reason = model.unsupported.get(key);
		if (reason) {
			throw new Error(
				`can(${namespace}, "${permit}"): ${ns}.${name} can't be used in a policy, because ${reason}. ` +
					"Policies support ||, this.related.x.includes(ctx.subject), this.permits.x(ctx) " +
					"and this.related.x.traverse((y) => y.permits.z(ctx)).",
			);
		}
		for (const rule of model.rules) {
			if (rule.namespace !== ns || rule.permit !== name) continue;
			if (rule.kind === "permit") queue.push([ns, rule.source]);
			if (rule.kind === "traverse")
				queue.push([rule.target as string, rule.via_permit as string]);
		}
	}
}

function propertyName(name: ts.PropertyName): string | undefined {
	return ts.isIdentifier(name) || ts.isStringLiteral(name)
		? name.text
		: undefined;
}

function collectTypeRefs(
	node: ts.TypeNode,
	out: { names: string[]; subjectSets: PolicyStep[] },
): void {
	if (ts.isArrayTypeNode(node)) {
		collectTypeRefs(node.elementType, out);
		return;
	}
	if (ts.isParenthesizedTypeNode(node)) {
		collectTypeRefs(node.type, out);
		return;
	}
	if (ts.isUnionTypeNode(node)) {
		for (const t of node.types) collectTypeRefs(t, out);
		return;
	}
	if (!ts.isTypeReferenceNode(node) || !ts.isIdentifier(node.typeName)) return;
	const name = node.typeName.text;
	const args = node.typeArguments ?? [];
	if (name === "Array" && args[0]) {
		collectTypeRefs(args[0], out);
		return;
	}
	if (name === "SubjectSet") {
		const [ns, rel] = args;
		if (
			ns &&
			rel &&
			ts.isTypeReferenceNode(ns) &&
			ts.isIdentifier(ns.typeName) &&
			ts.isLiteralTypeNode(rel) &&
			ts.isStringLiteral(rel.literal)
		) {
			out.subjectSets.push({
				namespace: ns.typeName.text,
				relation: rel.literal.text,
			});
		}
		return;
	}
	out.names.push(name);
}

function permitBody(node: ts.Expression): ts.Expression {
	if (!ts.isArrowFunction(node) && !ts.isFunctionExpression(node)) {
		throw new UnsupportedPermitError("it isn't an arrow function");
	}
	const body = node.body;
	if (ts.isBlock(body)) {
		const [only] = body.statements;
		if (
			body.statements.length !== 1 ||
			!ts.isReturnStatement(only) ||
			!only.expression
		) {
			throw new UnsupportedPermitError(
				"it does more than return one expression",
			);
		}
		return only.expression;
	}
	return body;
}

function collect(
	namespace: string,
	permit: string,
	expr: ts.Expression,
	out: ParsedRule[],
): void {
	const e = unwrap(expr);

	if (ts.isBinaryExpression(e)) {
		if (e.operatorToken.kind !== ts.SyntaxKind.BarBarToken) {
			throw new UnsupportedPermitError(
				`it uses "${e.operatorToken.getText()}"`,
			);
		}
		collect(namespace, permit, e.left, out);
		collect(namespace, permit, e.right, out);
		return;
	}

	if (ts.isCallExpression(e) && ts.isPropertyAccessExpression(e.expression)) {
		const method = e.expression.name.text;
		const target = e.expression.expression;

		if (method === "includes") {
			const relation = thisRelation(target);
			if (relation && isCtxSubject(e.arguments[0])) {
				out.push({ namespace, permit, kind: "relation", source: relation });
				return;
			}
		}

		if (method === "traverse") {
			const relation = thisRelation(target);
			const via = relation ? traverseTarget(e.arguments[0]) : undefined;
			if (relation && via) {
				out.push({
					namespace,
					permit,
					kind: "traverse",
					source: relation,
					via_permit: via,
				});
				return;
			}
		}

		if (isThisMember(target, "permits") && isCtx(e.arguments[0])) {
			out.push({ namespace, permit, kind: "permit", source: method });
			return;
		}
	}

	throw new UnsupportedPermitError(`it uses "${e.getText()}"`);
}

function unwrap(expr: ts.Expression): ts.Expression {
	let e = expr;
	while (
		ts.isParenthesizedExpression(e) ||
		ts.isAsExpression(e) ||
		ts.isNonNullExpression(e)
	) {
		e = e.expression;
	}
	return e;
}

function isThisMember(node: ts.Expression, name: string): boolean {
	return (
		ts.isPropertyAccessExpression(node) &&
		node.expression.kind === ts.SyntaxKind.ThisKeyword &&
		node.name.text === name
	);
}

function thisRelation(node: ts.Expression): string | undefined {
	if (
		ts.isPropertyAccessExpression(node) &&
		isThisMember(node.expression, "related")
	) {
		return node.name.text;
	}
	return undefined;
}

function isCtx(node: ts.Expression | undefined): boolean {
	return !!node && ts.isIdentifier(node) && node.text === "ctx";
}

function isCtxSubject(node: ts.Expression | undefined): boolean {
	return (
		!!node &&
		ts.isPropertyAccessExpression(node) &&
		isCtx(node.expression) &&
		node.name.text === "subject"
	);
}

function traverseTarget(node: ts.Expression | undefined): string | undefined {
	if (!node || !ts.isArrowFunction(node) || node.parameters.length !== 1)
		return undefined;
	const param = node.parameters[0].name;
	if (!ts.isIdentifier(param) || ts.isBlock(node.body)) return undefined;
	const call = unwrap(node.body);
	if (
		!ts.isCallExpression(call) ||
		!ts.isPropertyAccessExpression(call.expression)
	)
		return undefined;

	const method = call.expression.name.text;
	const owner = call.expression.expression;

	if (
		method === "includes" &&
		isCtxSubject(call.arguments[0]) &&
		ts.isPropertyAccessExpression(owner) &&
		ts.isPropertyAccessExpression(owner.expression) &&
		ts.isIdentifier(owner.expression.expression) &&
		owner.expression.expression.text === param.text &&
		owner.expression.name.text === "related"
	) {
		return owner.name.text;
	}

	if (
		!ts.isPropertyAccessExpression(owner) ||
		!ts.isIdentifier(owner.expression)
	)
		return undefined;
	if (owner.expression.text !== param.text) return undefined;

	if (owner.name.text === "permits" && isCtx(call.arguments[0])) return method;
	return undefined;
}
