import { check } from "../protocol";
import type { Spec } from "../catalog";
import type { Element3D, Scene } from "../scenario";

export const courtVersion = "courtroom@1";
export const roles = {
	judge: "裁判長",
	associates: "陪席裁判官",
	lay: "裁判員",
	clerk: "書記官",
	prosecutor: "検察官",
	counsel: "弁護人",
	defendant: "被告人",
	witness: "証人",
	guest1: "傍聴人1",
	guest2: "傍聴人2",
};
export const gallery = ["A", "B", "C"];
/** Regular spectators seated outside the three assignable places. */
export const fixedVisitors = 8;
export const visitorCount = (s: Scene) =>
	fixedVisitors + s.nodes.filter((n) => n.key === "visitor").length;
export const seats = {
	judgeSeat: "裁判長席",
	laySeat: "裁判員席",
	prosecutorSeat: "検察官席",
	counselSeat: "弁護人席",
	witnessSeat: "証言台",
	guardSeat: "法廷警備員席",
	A: "傍聴席 前列A",
	B: "傍聴席 前列B",
	C: "傍聴席 後列C",
};
const actors = Object.keys(roles);
const internal = { words: "", example: "", role: "prop" } as const;
export const courtSpecs = {
	courtroom: {
		...internal,
		title: "裁判員裁判の法廷",
		role: "stage",
		source: "scenes/" + courtVersion,
		views: [
			"wide",
			"above",
			"gallery",
			"follow",
			...[...actors, ...Object.keys(seats)].flatMap((id) => [
				"to-" + id,
				"from-" + id,
			]),
		],
		parts: [...Object.keys(seats), "gallery"],
		fields: { speaker: ["none", ...actors] },
		action: "fill(slot,seat)",
	},
	participant: { ...internal, title: "人物" },
	testifier: {
		...internal,
		title: "証人",
		fields: { pose: ["seated", "standing"] },
	},
	visitor: { ...internal, title: "傍聴人", fields: { seat: gallery } },
	caseFile: {
		...internal,
		title: "書類",
		fields: { owner: ["counsel", "defendant"] },
		action: "give(to), present()",
	},
} satisfies Record<string, Spec>;
export function courtNodes(
	count: number,
	version: (key: Element3D["key"]) => string,
) {
	check(count === 1 || count === 2);
	const nodes: Element3D[] = [];
	function add(
		id: string,
		key: Element3D["key"],
		values: Element3D["values"] = {},
		view?: string,
	) {
		nodes.push({ id, key, values, version: version(key), view });
	}
	add("room", "courtroom", { speaker: "none" }, "wide");
	for (const id of actors) {
		if (id === "witness") add(id, "testifier", { pose: "seated" });
		else if (id === "guest1") add(id, "visitor", { seat: "A" });
		else if (id === "guest2") {
			if (count === 2) add(id, "visitor", { seat: "B" });
		} else add(id, "participant");
	}
	add("paper", "caseFile", { owner: "counsel" });
	return nodes;
}
export function vacant(s: Scene) {
	return gallery.filter((a) => !s.nodes.some((n) => n.values.seat === a));
}
export function canPresent(s: Scene) {
	return (
		s.nodes[0]!.values.speaker === "none" &&
		s.nodes.find((n) => n.id === "paper")?.values.owner === "counsel" &&
		s.nodes.find((n) => n.id === "witness")?.values.pose === "seated"
	);
}
export function validateCourt(
	s: Scene,
	version: (key: Element3D["key"]) => string,
) {
	const room = s.nodes[0]!,
		show = s.steps[0]!.show;
	const count = s.nodes.filter((n) => n.key === "visitor").length;
	const expected = courtNodes(count, version);
	check(
		s.template === courtVersion &&
			s.steps.length === 1 &&
			s.steps[0]!.focus === "reason" &&
			Object.keys(s.sources).length === 0 &&
			(s.selected === undefined || Object.hasOwn(roles, s.selected)) &&
			!s.steps[0]!.highlight &&
			!s.viewTarget &&
			expected.length === s.nodes.length &&
			show.length === expected.length &&
			expected.every(({ id, key, values }, i) => {
				const node = s.nodes[i]!;
				return (
					id === node.id &&
					key === node.key &&
					show[i] === id &&
					Object.keys(values).every((k) => Object.hasOwn(node.values, k))
				);
			}),
	);
	check(vacant(s).length === gallery.length - count, "その席は使用中です。");
	if (s.staging?.events.length) check(!s.motion?.length && canPresent(s));
	else if (s.motion?.includes("evidence"))
		check(s.motion.length === 1 && canPresent(s));
	else check(room.view !== "follow" && !s.staging?.shots.length);
	check(
		(room.values.speaker === "none" ||
			show.includes(String(room.values.speaker))) &&
			(!room.view?.endsWith("-guest2") || count === 2),
		"まだその人物はいません。",
	);
}
export function courtAction(
	s: Scene,
	n: Element3D,
	args: Record<string, unknown>,
	version: (key: Element3D["key"]) => string,
) {
	if (n.key === "courtroom") {
		check(
			args.op === "fill" &&
				args.slot === "guest2" &&
				Object.keys(args).length === 3,
		);
		check(
			!s.nodes.some((v) => v.id === args.slot),
			"これ以上傍聴人を追加できません。",
		);
		check(
			typeof args.seat === "string" && vacant(s).includes(args.seat),
			"空いている傍聴席を指定してください。",
		);
		s.nodes.splice(-1, 0, {
			id: "guest2",
			key: "visitor",
			values: { seat: args.seat },
			version: version("visitor"),
		});
		s.steps[0]!.show.splice(-1, 0, "guest2");
	} else if (n.key === "caseFile" && args.op === "present") {
		check(Object.keys(args).length === 1 && canPresent(s));
		s.nodes[0]!.view = "follow";
		s.motion = ["evidence"];
		s.progress = 0;
		return true;
	} else {
		check(
			n.key === "caseFile" &&
				args.op === "give" &&
				Object.keys(args).length === 2 &&
				typeof args.to === "string" &&
				args.to === (n.values.owner === "counsel" ? "defendant" : "counsel"),
			"書類を渡せる相手を確認してください。",
		);
		n.values.owner = args.to;
	}
	return false;
}
