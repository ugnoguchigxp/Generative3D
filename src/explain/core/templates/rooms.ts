import { check } from "../protocol";
import type { Spec, Key } from "../catalog";
import type { Scene } from "../scenario";
import { hallItems, isHallItem } from "./hall-items";
import plans from "./rooms.json";

const view = (
	title: string,
	source: string,
	views: string[],
	role: Spec["role"] = "prop",
): Spec => ({ title, source, views, role, words: "", example: "" });
export const roomSpecs = {
	interior: view("室内", "stages/room@2", ["wide", "side"], "stage"),
	courtyard: view("土の広場", "stages/stone-town@2", ["wide", "side"], "stage"),
	wreathscale: view("金と冠の天びん", "props/wreathscale@3", ["close"]),
	chessrows: view("対局席", "props/chessrows@1", ["close"]),
	tierseats: view("階段席", "props/tierseats@1", ["close"]),
	stoa: view("柱廊", "props/stoa@1", ["close"]),
	wardrows: view("寝台の列", "props/wardrows@1", ["close"]),
	fieldmotor: view("小型モーターの作業台", "props/fieldmotor@2", ["close"]),
};
export type Hall = keyof typeof plans;
export const isHall = (id?: string): id is Hall =>
	!!id && Object.hasOwn(plans, id);
export function roomPlan(id: Hall) {
	const data = plans[id];
	const key = data.item;
	const stage = key === "stoa" ? "courtyard" : "interior";
	const source =
		key === "fieldmotor" || key === "wardrows"
			? "stages/room@3"
			: roomSpecs[stage].source;
	check(
		isHallItem(key) &&
			data.stage === source &&
			data.source === roomSpecs[key].source &&
			data.still === hallItems[key].still,
		"部屋と小道具の版を確認してください。",
	);
	return {
		...data,
		item: key,
		root: stage,
		yaw: "yaw" in data ? Number(data.yaw) : 0,
	} as const;
}
export const halls = Object.fromEntries(
	(Object.keys(plans) as Hall[]).flatMap((id) => {
		try {
			const { title, item } = roomPlan(id);
			return [
				[
					id,
					{
						title,
						args: {},
						roles: { room: title, item: roomSpecs[item].title },
					},
				],
			];
		} catch {
			return [];
		}
	}),
) as Record<
	Hall,
	{
		title: string;
		args: Record<string, never>;
		roles: { room: string; item: string };
	}
>;

export function hallScene(template: Hall, stamp: (k: Key) => string): Scene {
	const { item, root } = roomPlan(template);
	return {
		template,
		nodes: [
			{
				id: "room",
				key: root,
				version: stamp(root),
				values: {},
				view: "wide",
			},
			{
				id: "item",
				key: item,
				version: stamp(item),
				values: {},
				view: "close",
			},
		],
		steps: [{ show: ["room", "item"], focus: "reason" }],
		selected: "room",
		step: 0,
		progress: 1,
		sources: {},
	};
}
export function validateHall(s: Scene) {
	const first = s.nodes[0],
		second = s.nodes[1];
	check(
		isHall(s.template) &&
			s.nodes.length === 2 &&
			first?.id === "room" &&
			first.key === roomPlan(s.template).root &&
			second?.id === "item" &&
			second.key === roomPlan(s.template).item &&
			s.steps.length === 1 &&
			s.steps[0]?.show.join(" ") === "room item" &&
			s.steps[0].focus === "reason" &&
			!!s.selected &&
			!Object.keys(s.sources).length &&
			s.nodes.every(
				(n) => !n.place && !n.from && !Object.keys(n.values).length,
			),
		"登録された室内の配置を確認してください。",
	);
}
