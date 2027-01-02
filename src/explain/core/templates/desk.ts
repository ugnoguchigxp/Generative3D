import { deskItems, valuesFor } from "../catalog";
import { check } from "../protocol";
import {
	parse,
	validateScene,
	visible,
	type Scene,
	type Element3D,
} from "../scenario";

export function savable(s: Scene) {
	return (
		s.steps.length === 1 &&
		s.nodes.length >= 2 &&
		s.nodes.every((n) => deskItems.includes(n.key)) &&
		!Object.keys(s.sources).some(
			(k) => s.sources[k as keyof typeof s.sources] !== undefined,
		)
	);
}
/** Rebuild every field from the public registry. Neither an arbitrary label nor a conversation is a recipe. */
type Recipe = {
	format: 1;
	layout: "desk@1";
	nodes: Element3D[];
	show: string[];
	focus: Scene["steps"][number]["focus"];
	highlight?: string[];
	viewTarget: string;
};
export function recipe(s: Scene): Recipe {
	validateScene(s);
	check(savable(s), "資料のない、卓上の組み合わせを選んでください。");
	const items = visible(s);
	function rename(id: string) {
		const index = items.findIndex((n) => n.id === id);
		check(index >= 0);
		return String.fromCharCode(97 + index);
	}
	const nodes = items.map(
		({ id, key, version, values, view, place }): Element3D => ({
			id: rename(id),
			key,
			version,
			values: valuesFor(key, values),
			view,
			place: place?.nextTo
				? { on: "desk.top", nextTo: rename(place.nextTo), side: place.side }
				: { on: "desk.top" },
		}),
	);
	const { focus, highlight } = s.steps[0]!;
	const target =
		items.find((n) => n.id === (s.selected ?? s.viewTarget)) ?? items[0]!;
	return {
		format: 1,
		layout: "desk@1",
		nodes,
		show: nodes.map((n) => n.id),
		focus,
		highlight: highlight?.map((v) => {
			const [id, part] = v.split(".");
			return rename(id!) + (part ? "." + part : "");
		}),
		viewTarget: target.view === items[0]!.view ? "a" : rename(target.id),
	};
}

function sorted(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(sorted);
	if (value && typeof value === "object")
		return Object.fromEntries(
			Object.entries(value)
				.sort(([a], [b]) => (a < b ? -1 : 1))
				.map(([k, v]) => [k, sorted(v)]),
		);
	return value;
}
export function restore(raw: string): Scene {
	const data = parse(raw) as Recipe;
	const { nodes, show, focus, highlight, viewTarget } = data;
	const scene: Scene = {
		nodes,
		steps: [{ show, focus, highlight }],
		step: 0,
		progress: 1,
		sources: {},
		viewTarget,
	};
	check(
		JSON.stringify(sorted(data)) === JSON.stringify(sorted(recipe(scene))),
		"組み合わせの形式か版を確認してください。",
	);
	return scene;
}
