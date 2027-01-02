import { stamp, spec, valuesFor } from "../catalog";
import { check } from "../protocol";
import { validateScene, type Scene } from "../scenario";
import { courtNodes, courtVersion, roles, seats } from "./court";
import { restore } from "./desk";
import { halls, hallScene, isHall } from "./rooms";

import { recipes, type DeskTemplate } from "./recipes";
function describeRecipe(key: DeskTemplate) {
	const { title, body, parameters } = recipes[key];
	const args = Object.fromEntries(
		Object.entries(parameters).map(([name, { id, field }]) => {
			const slot = body.nodes.find((n) => n.id === id);
			check(slot);
			const rule = spec(slot.key).fields?.[field];
			check(rule);
			return [name, rule];
		}),
	);
	const roles = Object.fromEntries(body.nodes.map((n) => [n.id, n.key]));
	const places = Object.fromEntries(body.nodes.map((n) => [n.id, n.place]));
	return { title, args, roles, places };
}
const deskTemplates = Object.fromEntries(
	(Object.keys(recipes) as DeskTemplate[]).flatMap((key) => {
		try {
			return [[key, describeRecipe(key)]];
		} catch {
			// Missing dependencies invalidate only the template that refers to them.
			return [];
		}
	}),
) as Record<DeskTemplate, ReturnType<typeof describeRecipe>>;
export const templates = {
	[courtVersion]: {
		title: spec("courtroom").title,
		args: { guests: [1, 2] },
		roles: { room: "法廷", ...roles, paper: "書類" },
		seats,
	},
	...deskTemplates,
	...halls,
};
export type Template = keyof typeof templates;
export function expand(
	template: Template,
	args: Record<string, unknown> = {},
): Scene {
	check(
		Object.hasOwn(templates, template) &&
			args &&
			typeof args === "object" &&
			!Array.isArray(args) &&
			Object.keys(args).every((k) =>
				Object.hasOwn(templates[template].args, k),
			),
	);
	let scene: Scene;
	if (isHall(template)) scene = hallScene(template, stamp);
	else if (template === courtVersion) {
		const nodes = courtNodes(
			("guests" in args ? args.guests : 1) as number,
			stamp,
		);
		scene = {
			template,
			selected: "witness",
			nodes,
			steps: [{ show: nodes.map((n) => n.id), focus: "reason" }],
			step: 0,
			progress: 1,
			sources: {},
		};
	} else {
		const { body, parameters } = recipes[template];
		scene = restore(JSON.stringify(body));
		scene.template = template;
		for (const [name, { id, field }] of Object.entries(parameters)) {
			if (!Object.hasOwn(args, name)) continue;
			const slot = scene.nodes.find((n) => n.id === id)!;
			slot.values = valuesFor(slot.key, {
				...slot.values,
				[field]: args[name],
			});
		}
	}
	validateScene(scene);
	return scene;
}
export function registered() {
	return (Object.keys(templates) as Template[]).filter((t) => {
		try {
			expand(t);
			return true;
		} catch {
			return false;
		}
	});
}

export const templateNames = new Map(
	registered().map((key) => ["scenes/" + key.split("@")[0], key]),
);
