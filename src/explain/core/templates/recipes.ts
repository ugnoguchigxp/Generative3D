import type { Scene } from "../scenario";
import type { recipe } from "./desk";
import { check } from "../protocol";

// A promoted recipe pins the tested dependency versions, including layout.
const tea: ReturnType<typeof recipe> = {
	format: 1,
	layout: "desk@1",
	nodes: [
		{
			id: "a",
			key: "mug",
			version: "props/mug@2/ops1/calc1/view1",
			values: { ear: "round", drink: "tea", full: "no", high: 0.095 },
			view: "wide",
			place: { on: "desk.top" },
		},
		{
			id: "b",
			key: "kettle",
			version: "props/kettle@2/ops1/calc1/view1",
			values: { high: 0.24 },
			view: "wide",
			place: { on: "desk.top", nextTo: "a", side: "right" },
		},
	],
	show: ["a", "b"],
	focus: "reason",
	viewTarget: "a",
};

export const recipes = {
	"tea-service@1": {
		title: "お茶の支度",
		body: tea,
		parameters: { drink: { id: "a", field: "drink" } },
	},
};
export type DeskTemplate = keyof typeof recipes;
export function validateLayout(s: Scene) {
	if (s.template === undefined) return;
	check(Object.hasOwn(recipes, s.template));
	const { body } = recipes[s.template as DeskTemplate];
	check(
		s.steps.length === 1 &&
			s.nodes.length === body.nodes.length &&
			s.steps[0]!.show.length === body.show.length &&
			body.nodes.every((expected, i) => {
				const n = s.nodes[i]!;
				return (
					s.steps[0]!.show[i] === expected.id &&
					n.id === expected.id &&
					n.key === expected.key &&
					n.version === expected.version &&
					n.place?.on === expected.place?.on &&
					n.place?.nextTo === expected.place?.nextTo &&
					n.place?.side === expected.place?.side
				);
			}),
		"組み合わせの版と配置を確認してください。",
	);
}
