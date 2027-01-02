import { laneStage } from "../../algorithms/grounds/capitals/promenade";
import { settingsFor, type Setting } from "./ground";
import { floor, type Capital } from "../../algorithms/grounds/capitals";
import {
	blockAt,
	blockLength,
	neighbourhoods,
	streetFloor,
	streetPlan,
} from "../../algorithms/grounds/capitals/street";
import type { Site } from "../../places/capitals/scene";
import type { StagePlan } from "../../play";
import { lane } from "../lane";

/** A name cuts a scene from the walled town. A distance cuts one from the growing street, measured north in metres. */
export function capitalSetting(
	town: Capital,
	setting: string | number,
	lateral = 0,
) {
	const street = typeof setting === "number";
	let name: string, origin: Setting;
	let covered = false;
	const alley = street ? laneStage(town, lateral, -setting) : undefined;
	if (street) {
		const n = blockAt(-setting);
		const kind = streetPlan(town, n).kind;
		name = neighbourhoods[kind];
		covered =
			(kind === "arch" || kind === "gate") &&
			Math.abs(setting - n * blockLength) < 9;
		if (alley) {
			name = "路地裏";
			origin = [alley.x, alley.z, alley.side];
			covered = town.values.city === "changan" && !!alley.side;
		} else origin = [0, -setting];
	} else {
		const options = settingsFor(town);
		if (!Object.hasOwn(options, setting))
			throw new RangeError("この都にはない舞台です");
		name = setting;
		origin = options[setting]!;
	}
	const [x, z, side] = origin;
	const site: Site = { town, street, at: [x, z] };
	const height = street ? streetFloor : floor;
	const y = height(town, x, z)!;
	const point = (a: number, b: number): [number, number] =>
		side ? [side * b, -side * a] : [a, b];
	const aim = (a: number, b: number, c: number): [number, number, number] => {
		const [u, v] = point(a, c);
		// On the far slope the camera can be higher than the performers.
		const base =
			street && c !== 0 ? Math.max(y, height(town, x + u, z + v) ?? y) : y;
		return [u, base + b, v];
	};
	const mark = (means: string, a: number) => ({
		means,
		at: [a, 0] as const,
		spot: [a, 0.54] as const,
	});
	const marks = {
		left: mark("左手の立ち位置", -0.98),
		middle: mark("受け渡しの中央", 0),
		right: mark("右手の立ち位置", 0.98),
	};
	const placed: Record<string, StagePlan["marks"][string]> = Object.fromEntries(
		Object.entries(marks).map(([key, m]) => [
			key,
			{ ...m, at: point(...m.at), spot: point(...m.spot) },
		]),
	);
	const ways: StagePlan["ways"][number][] = lane(marks, 0.71).map((w) => ({
		...w,
		by: w.by?.map(([u, v]) => point(u, v)),
	}));
	if (street && !alley) {
		// Keep a clear approach from either direction, including under gates and across bridges.
		for (const [key, d] of [
			["north", -12],
			["south", 12],
		] as const) {
			placed[key] = {
				means: d < 0 ? "通りの北から入る" : "通りの南から入る",
				at: [0, d],
				spot: [0, d * 0.95],
			};
			for (const [
				target,
				{
					at: [u],
				},
			] of Object.entries(marks)) {
				ways.push({
					between: [key, target],
					by: [
						[0, d * 0.24],
						[u, d * 0.12],
					],
				});
			}
		}
		ways.push({
			between: ["north", "south"],
			by: [
				[0.88, -3],
				[0.88, 3],
			],
		});
	}
	const outside = !street && z > town.gates[0]!;
	const plan: StagePlan = {
		version: 1,
		means: name,
		marks: placed,
		ways,
		reach: [
			["left", "middle"],
			["middle", "right"],
		],
		streams: {},
		shots: {
			wide: {
				means: "周囲の景色と全員",
				eye: aim(0.37, 1.61, side || alley ? 4.5 : 6.4),
				to: aim(0, outside ? 2.57 : 1.91, 0),
				fov: outside ? 59 : 54,
			},
			medium: {
				means: "受け渡しを正面から",
				eye: aim(-0.21, 1.48, 3.2),
				to: aim(0, 1.18, 0),
				fov: 34,
			},
			above: {
				means: "俯瞰で位置関係",
				eye: covered
					? aim(0.12, alley ? 2.92 : 3.64, 1.82)
					: aim(0.35, 6.1, 4.2),
				to: covered ? aim(0, 0, 0) : aim(0, 1.25, -1.9),
				fov: covered ? 48 : 63,
			},
			reverse: {
				means: "反対側から",
				eye: aim(-0.44, 1.58, -3.7),
				to: aim(0, 1.28, 0),
				fov: 43,
			},
		},
		opening: "wide",
	};
	return { site, plan };
}
