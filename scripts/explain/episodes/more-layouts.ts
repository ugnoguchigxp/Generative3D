import { lying } from "../../../src/play/beginning";
import { madeOf } from "../../../src/play/own-stages";
import type { StagePlan } from "../../../src/play/registered";
import type { SceneScript, Work } from "../../../src/play/script";
import type { Standing } from "../../../src/play/standing";
import { registered } from "../../play/registered";
import type { Entry, Layout } from "./extract";

const still = {
	stoa: "nobody",
	wardrows: "clean",
	fieldmotor: "small",
} as const;
type Item = keyof typeof still;

function arrangement(
	work: Work,
	scene: SceneScript,
	stage: StagePlan,
	opening: Standing,
) {
	const { like, values = {} } = madeOf(work, scene.stage);
	if (scene.begins === "as-left" || stage.instead) return;
	const held = new Set(opening.holds.values());
	const placed = work.props.filter(
		({ id }) => opening.at.has(id) && !held.has(id),
	);
	const selected = placed.find(({ prop }) => Object.hasOwn(still, prop));
	if (!selected) return;
	const item = selected.prop as Item;
	const extra = placed.filter((prop) => prop !== selected);
	const version = registered.props[item]?.version;
	const pose = lying(stage, selected.id, opening);
	const at = opening.at.get(selected.id)!;
	if (pose.high || pose.afloat || pose.in || pose.over || opening.much.size)
		return;
	const room = { ...values };
	let neutral = true;
	if (item === "stoa") {
		if (
			like !== "stone-town" ||
			stage.version !== 2 ||
			version !== 1 ||
			room.town !== "none" ||
			room.centre !== "none" ||
			room.floor !== "earth" ||
			at !== "bench-beside" ||
			extra.length ||
			held.size ||
			scene.time !== "day"
		)
			return;
		// Walking instructions do not change the floor or the colonnade.
		delete room.walk;
		neutral = selected.values?.with === "nobody";
	} else {
		if (
			like !== "room" ||
			stage.version !== 3 ||
			at !== "floor-middle" ||
			pose.yaw !== 0
		)
			return;
		if (item === "fieldmotor") {
			if (
				version !== 2 ||
				selected.values?.looks !== "small" ||
				extra.length ||
				held.size
			)
				return;
		} else {
			if (
				version !== 1 ||
				![undefined, "clean", "marked"].includes(
					selected.values?.does as string | undefined,
				) ||
				extra.length !== 1 ||
				extra[0]?.prop !== "bed" ||
				opening.at.get(extra[0].id) !== "by-the-window" ||
				work.props.some(({ id, prop }) => held.has(id) && prop !== "handbell")
			)
				return;
			// Leave the passage clear in the reusable ward. The bedside shot is in the source.
			room.table = "none";
			neutral = selected.values?.does !== "marked";
		}
	}
	const layout: Layout = {
		stage: `stages/${like}@${stage.version}`,
		room,
		item,
		source: `props/${item}@${version}`,
		at,
		position: pose.at,
		...(pose.yaw !== 0 && { yaw: pose.yaw }),
		still: still[item],
	};
	return { layout, neutral };
}

export function additionalLayout(
	row: Entry,
	work: Work,
	scene: SceneScript,
	stage: StagePlan,
	opening: Standing,
): Entry {
	if (row.layout || !["stage", "complex", "unclassified"].includes(row.reason))
		return row;
	const addition = arrangement(work, scene, stage, opening);
	return addition ? { ...row, ...addition, reason: "candidate" } : row;
}
