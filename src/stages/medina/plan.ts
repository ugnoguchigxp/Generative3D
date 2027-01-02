import { type At } from "../../algorithms/medina/ground";
import type { StagePlan } from "../../play";
import type { World } from "../../algorithms/medina/district";
import { clearWay, walkable } from "../../algorithms/medina/walk";
import { lane } from "../lane";
import { evidence, sets, siteOf, type Site } from "./ground";

type Shot = StagePlan["shots"]["wide"];
/** Translate only. North stays north on the opposite side of a cut. */
export function medinaSetting(w: World, site: Site) {
	const { centre, block, court } = siteOf(w, site);
	const { part } = site;
	const ground = ([x, z]: At): At => [x + centre[0], z + centre[1]];
	const thin = part === "lane" || part === "gallery",
		street = part === "market";
	const gate = part === "gate",
		inside = part === "study" || part === "darkroom";
	const yard = !!court && !gate && !inside && !thin;
	const long = street || thin;
	const half = thin ? 0.48 : 0.5;
	const marks: Record<string, StagePlan["marks"][string]> = {};
	const mark = (name: string, means: string, x: number, z = 0) => {
		marks[name] = { means, at: [x, z], spot: [x, z + 0.48] };
	};
	mark("left", "手渡す人", -half);
	mark("right", "受け取る人", half);
	if (!thin && !gate) {
		mark("west", "西から来る人", -1.64);
		mark("east", "東から来る人", 1.64);
	}
	const ways = [...lane(marks, 0.84)];
	if (long) {
		const u: At = street ? [12, 0] : [0, 12];
		mark("start", "歩き始め", -u[0], -u[1]);
		mark("end", "歩き終わり", ...u);
		ways.push(
			{ between: ["start", "end"] },
			{ between: ["start", "left"] },
			{ between: ["right", "end"] },
		);
	}
	if (yard && court) {
		const x = court.gate - court.x;
		mark("entry", "門の外", x, court.box[3] - court.z + 1);
		for (const [name, u] of [
			["left", -half],
			["right", half],
		] as const)
			ways.push({
				between: ["entry", name],
				by: [
					[x, court.box[3] - court.z - 5],
					[u, 1.2],
				],
			});
		if (court.back) {
			mark("exit", "奥の門を抜ける", x, court.box[1] - court.z - 1);
			ways.push(
				{ between: ["entry", "exit"] },
				{
					between: ["right", "exit"],
					by: [
						[half, -1.2],
						[x, court.box[1] - court.z + 4],
					],
				},
			);
		}
		if (court.basin) {
			mark("pool", "池の縁", -3.46);
			marks.pool!.water = { at: [-4.24, 0], high: 0.31 };
			ways.push({ between: ["west", "pool"] });
		}
	}
	if (inside && court) {
		mark("outside-door", "中庭の戸口", -4.28, -0.05);
		mark("inside-door", "書斎の戸口", -3.31, -0.83);
		ways.push(
			{
				between: ["outside-door", "inside-door"],
				by: [
					[-3.75, -0.05],
					[-3.36, -0.05],
				],
			},
			{ between: ["inside-door", "west"] },
		);
	}
	const aim = ([x, , z]: Shot["eye"]): At => [x, z];
	const front = inside
		? 3.84
		: street
			? Math.min(1.56, block.town.values.street / 2 - 0.92)
			: gate
				? 3.48
				: thin
					? 5.4
					: 7.4;
	const wide: Shot = street
		? {
				means: "市場を通りに沿って見る",
				eye: [-9, 1.64, front],
				to: [0.5, 1.44, 0],
				fov: 56,
			}
		: {
				means: "周りと二人",
				eye: yard ? [4.15, 1.64, front] : [0.15, 1.55, front],
				to: yard ? [-1.23, 1.27, 0] : [0, 1.33, 0],
				fov: inside ? 60 : 54,
			};
	const shots: Record<string, Shot> &
		Pick<StagePlan["shots"], "wide" | "medium" | "above"> = {
		wide,
		medium: {
			means: "二人の受け渡し",
			eye: street ? [-2.55, 1.53, front] : [-0.18, 1.51, 2.85],
			to: [0, 1.26, 0],
			fov: 39,
		},
		above: {
			means: "位置関係を見下ろす",
			eye: [
				0,
				inside ? 3.06 : gate || thin || street ? 3.27 : 6.5,
				street ? 1.1 : 2.3,
			],
			to: [0, 0.52, 0],
			fov: 65,
		},
		reverse: {
			means: "背後から見る",
			eye: street ? [5, 1.6, -front] : [0.12, 1.57, inside ? -3.36 : -4.1],
			to: [0, 1.41, 0],
			fov: 45,
		},
		shoulder: {
			means: "左の人の肩越し",
			eye: [thin ? -0.7 : -0.98, 1.61, -0.89],
			to: [half, 1.45, 0],
			fov: 37,
		},
		hands: {
			means: "手と写本",
			eye: [0, 1.88, street ? front : 1.3],
			to: [0, 1.13, 0],
			fov: 26,
		},
	};
	if (inside) {
		shots.door = {
			means: "書斎から中庭を見る",
			eye: [1.42, 1.48, -0.65],
			to: [-3.8, 1.2, 0],
			fov: 47,
		};
	}
	if (yard && court) {
		shots.roofs = {
			means: "門と屋根と周囲の通り",
			eye: [6.5, 38, 11],
			to: [0, 0.6, 0],
			fov: 64,
		};
		shots.entrance = {
			means: "通りから門をくぐる",
			eye: [court.gate - court.x, 1.61, court.box[3] - court.z + 1.25],
			to: [0, 1.52, 0],
			fov: 61,
		};
		if (part === "observatory" || part === "workshop")
			shots.detail = {
				means: "作業台と器具",
				eye: [-2.4, 2.4, 4],
				to: [-7, 1.1, 0],
				fov: 54,
			};
	}
	const open = (a: At, b: At, r = 0.38) =>
		clearWay(block, ground(a), ground(b), r);
	const canSee = (s: Shot) =>
		["left", "right"].every((k) => open(aim(s.eye), marks[k]!.at, 0.09));
	const valid = Object.entries(shots).filter(
		([k, s]) => k === "detail" || canSee(s),
	);
	for (const key of Object.keys(shots))
		if (!valid.some(([name]) => name === key)) delete shots[key];
	const passes = ways.every((way) => {
		const [a, b] = way.between;
		const path = [marks[a]!.at, ...(way.by ?? []), marks[b]!.at];
		return path.slice(1).every((p, i) => open(path[i]!, p));
	});
	if (
		!passes ||
		Object.values(marks).some((m) => !walkable(block, ground(m.at)))
	)
		throw new RangeError("通路がふさがれています");
	if (!shots.wide || !shots.above || !shots.medium)
		throw new RangeError("カメラがふさがれています");
	const plan: StagePlan = {
		version: 1,
		means: sets[part],
		marks,
		ways,
		reach: [["left", "right"]],
		streams: {},
		shots,
		opening: "wide",
		around: true,
		...(inside
			? {
					seats: {
						floor: {
							means: "床に座る",
							kind: "floor" as const,
							by: "left",
							at: marks.left!.at,
						},
					},
				}
			: {}),
		...(thin ? { narrow: true as const } : {}),
	};
	return {
		world: w,
		reference: evidence(w, site),
		site,
		centre,
		plan,
		court,
		groundAt: (x: number, z: number) =>
			walkable(block, ground([x, z])) ? 0 : undefined,
	};
}
