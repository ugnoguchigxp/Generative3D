/**
 * Finds the things that are drawn beyond the ground that they are said to take, and writes them down for the rooms that a
 * work puts together (../../../src/stages/rooms/set/drawn.json): what is made of a file says by hand how large it is, and
 * there nobody has looked whether that is so. `bun scripts/play/clashes/drawn.ts write <names>` after things were added
 * or changed; `check` only tells of those that are not as it is written. Without names it is all of them, in two minutes
 * and a half.
 */
import { join } from "node:path";
import { check, emptyWork, type Work, withOwn } from "../../../src/play";
import type { PropPlan } from "../../../src/play/registered";
import { shapeOf } from "./shapes";
import { performed, withoutPage } from "./unseen";

/** Metres that are no matter; and up to what height something is in anybody's way. */
const [OFF, HEADS] = [0.05, 2.1] as const;
/** So many are looked at in one room, each in a corner of it. */
const CORNERS = ["back-left", "back-right", "front-left", "front-right"];

export type Drawn = {
	said: number[];
	wide: number;
	back: number;
	front: number;
};
const round = (it: number) => Math.round(it * 1000) / 1000;

/** How far something goes to each side of where it is put, as it looks itself, up to people's heads. */
function spanOf(
	corners: Float32Array,
	{ at: [x, z], yaw }: { at: readonly [number, number]; yaw: number },
) {
	let [wide, back, front] = [0, Infinity, -Infinity];
	const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
	for (let i = 0; i < corners.length; i += 3) {
		if (corners[i + 1]! > HEADS) continue;
		const [dx, dz] = [corners[i]! - x, corners[i + 2]! - z];
		wide = Math.max(wide, 2 * Math.abs(dx * cos - dz * sin));
		const ahead = dx * sin + dz * cos;
		back = Math.min(back, ahead);
		front = Math.max(front, ahead);
	}
	return { wide, back, front };
}

const roomWith = (names: readonly string[]) =>
	({
		...emptyWork(),
		cast: [{ id: "one", name: "人", person: { seed: 5, age: 35 } }],
		stages: {
			hall: {
				like: "room",
				set: {
					things: names.map((prop, i) => ({
						id: `t${i}`,
						prop,
						at: { in: CORNERS[i] },
					})),
					spots: [{ id: "here", at: { in: "middle" } }],
				},
			},
		},
		scenes: [
			{
				id: "s",
				title: "部屋",
				stage: "hall",
				time: "day",
				begins: { at: { one: "here" } },
				beats: [{ id: "b", events: [{ id: "w", do: "wait", long: "short" }] }],
			},
		],
	}) as unknown as Work;

/** Of each of these things what it is drawn on, if that is beyond what it says. */
export async function beyondOf(
	names: readonly string[],
): Promise<Record<string, Drawn>> {
	const { registered } = await import("../registered");
	const found: Record<string, Drawn> = {};
	for (let i = 0; i < names.length; i += CORNERS.length) {
		const some = names.slice(i, i + CORNERS.length);
		const work = roomWith(some);
		const judged = check(work, registered);
		if (!judged.work) throw new Error(judged.faults[0]!.why);
		const { stages, show } = await performed(
			{ ...judged, work: judged.work },
			registered,
			() => undefined,
		);
		show.draw(0.5);
		const { fixtures } = withOwn(work, registered).stages.hall!;
		for (const object of stages.get("hall")!.actors.children) {
			const name = some[Number(object.name.slice(1))];
			const put = fixtures?.[object.name];
			if (!object.visible || !name || !put) continue;
			const plan: PropPlan = registered.props[name]!;
			const room = plan.room?.({});
			// (What lies flat takes no room of anybody's.)
			if (!room || !room.size[0]) continue;
			const { deep, ahead } = room.stands ?? {
				deep: room.size[2],
				ahead: room.ahead ?? 0,
			};
			const own = plan.fronts || plan.straight !== undefined;
			const turned = !own || !!plan.looksBack;
			const middle = turned ? -ahead : ahead;
			const { corners } = shapeOf(object);
			if (!corners.length) continue;
			const is = spanOf(corners, {
				at: put.at,
				yaw: put.yaw - (turned ? Math.PI : 0),
			});
			const over = Math.max(
				(is.wide - room.size[0]) / 2,
				middle - deep / 2 - is.back,
				is.front - middle - deep / 2,
			);
			if (!Number.isFinite(is.back) || over <= OFF) continue;
			found[name] = {
				said: room.size.map(round),
				wide: round(is.wide),
				back: round(is.back),
				front: round(is.front),
			};
		}
		show.dispose();
	}
	return found;
}

if (import.meta.main) {
	const say = console.log.bind(console);
	console.log = console.info = console.warn = console.error = () => {};
	withoutPage();
	const { registered } = await import("../registered");
	const [way, ...some] = Bun.argv.slice(2);
	if (way !== "write" && way !== "check") {
		say("bun scripts/play/clashes/drawn.ts write|check [<prop>…]");
		process.exit(1);
	}
	const names = Object.keys(registered.props)
		.filter((name) => {
			if (some.length && !some.includes(name)) return false;
			const { built, lives, crowd } = registered.props[name]!;
			return !built && !lives && !crowd;
		})
		.toSorted();
	const found = await beyondOf(names);
	const file = join(
		import.meta.dir,
		"../../../src/stages/rooms/set/drawn.json",
	);
	const had = (await Bun.file(file).json()) as Record<string, Drawn>;
	const other = names.filter(
		(name) => JSON.stringify(had[name]) !== JSON.stringify(found[name]),
	);
	if (way === "check") {
		say(other.join("\n") || "all as it is written");
		process.exit(other.length ? 1 : 0);
	}
	const all = { ...had, ...found };
	const kept = Object.keys(all)
		.filter((name) => name in found || (some.length && !names.includes(name)))
		.toSorted();
	await Bun.write(
		file,
		`${JSON.stringify(Object.fromEntries(kept.map((name) => [name, all[name]])), null, "\t")}\n`,
	);
	say(`${names.length} looked at, ${kept.length} written down`);
	process.exit(0);
}
