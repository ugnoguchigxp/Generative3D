import { check } from "../../src/explain/core/protocol";
import { expand, type Template } from "../../src/explain/core/templates";
import {
	type Scope,
	type DocumentState,
	findNode,
} from "../../src/explain/core/scenario";
import type { Packet } from "./discovery";
type Fields = Record<string, unknown>;
function subset(expected: unknown, actual: unknown): boolean {
	if (expected === actual) return true;
	if (
		!expected ||
		!actual ||
		typeof expected !== "object" ||
		typeof actual !== "object" ||
		Array.isArray(expected)
	)
		return false;
	return Object.entries(expected).every(
		([k, v]) => Object.hasOwn(actual, k) && subset(v, (actual as Fields)[k]),
	);
}
export function templateComposition(
	setup: Fields,
	intent: Fields,
	roles: Fields,
	scope: Scope,
	packet: Packet,
): { doc: DocumentState; animate: boolean } {
	const last = packet.searches?.at(-1);
	check(
		last?.scope === "template" &&
			last.prefix &&
			!scope.choices.length &&
			!scope.sources.links &&
			!scope.sources.rows &&
			!intent.shows,
	);
	check(
		setup.kind === "compose" &&
			setup.version === 1 &&
			typeof setup.template === "string" &&
			/^c([1-9]|1[012])$/.test(setup.template),
	);
	const name: Template | undefined =
		last.templates?.[Number(setup.template.slice(1)) - 1];
	check(name);
	const args = setup.args === undefined ? {} : setup.args;
	check(
		subset(intent.args ?? {}, args) && subset(args, intent.args ?? {}),
		"初期条件を変更できません。",
	);
	const scene = expand(name, args as Fields);
	const items = intent.nodes ?? [];
	check(
		Array.isArray(items) &&
			Object.keys(roles).length === items.length &&
			new Set(Object.values(roles)).size === items.length,
	);
	let index = -1;
	for (const item of items) {
		check(
			item && typeof item.id === "string" && typeof roles[item.id] === "string",
		);
		const n = findNode(scene, roles[item.id] as string);
		check(scene.nodes.indexOf(n) > index);
		index = scene.nodes.indexOf(n);
		const { id: _id, key, place, ...rest } = item;
		check(
			n.key === key &&
				Object.keys(rest).every((k) => k === "view" || k === "values") &&
				subset(rest, n),
		);
		if (place !== undefined) {
			check(
				place &&
					place.on === "desk.top" &&
					(!place.nextTo || typeof roles[place.nextTo] === "string"),
			);
			check(
				subset(
					place.nextTo ? { ...place, nextTo: roles[place.nextTo] } : place,
					n.place,
				),
				"配置の条件が一致しません。",
			);
		}
	}
	return { doc: { scene }, animate: false };
}
