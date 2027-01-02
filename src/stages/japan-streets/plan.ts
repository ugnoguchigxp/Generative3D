/** Stage settings from the very same parcels that are visible on the walk. Metres along x and z. */
import { lanePoint, landmarks, wares, type Street } from "../../algorithms/edo";
import { onFoot, type Step } from "../../algorithms/japan-streets";
import type { StagePlan } from "../../play";
import { lane } from "../lane";
import { longWay } from "../long-way";

export type Use = "shop" | "gate" | "well" | "road" | "landmark";
export type Setting = { use: Use; lot: number; shop: number; people: 2 | 3 };
type Stage = {
	key: Setting;
	title: string;
	x: number;
	z: number;
	plan: StagePlan;
};

function meeting(
	title: string,
	side: number,
	well: boolean,
	people: number,
): StagePlan {
	const mark = (means: string, x: number) => ({
		means,
		at: [side * x, 0] as const,
		spot: [side * x, side * 0.53] as const,
	});
	const marks: StagePlan["marks"] = {
		"edo-host": mark("迎える人", -0.48),
		"edo-guest": mark("訪れる人", 0.48),
	};
	const places =
		people === 3
			? { ...marks, "edo-other": mark("通りから来る人", 2.1) }
			: marks;
	const shot = (
		means: string,
		x: number,
		y: number,
		z: number,
		fov: number,
	) => ({
		means,
		eye: [side * x, y, side * z] as const,
		to: [side * (well ? -0.52 : people === 3 ? 0.68 : 0), 1, 0] as const,
		fov,
	});
	return {
		version: 1,
		means: title,
		marks: places,
		ways: well
			? [{ between: ["edo-host", "edo-guest"] }]
			: lane(places, side * 1.2),
		...(well ? { narrow: true as const } : {}),
		reach: [["edo-host", "edo-guest"]],
		streams: {},
		shots: {
			wide: well
				? shot("木戸側から井戸端を見る", 0.21, 1.58, 3.7, 49)
				: shot("通りから見る", -0.8, 1.58, 3.85, 45),
			medium: well
				? shot("井戸のそば", 0.22, 1.48, 2.19, 55)
				: shot("受け渡しを見る", 0.18, 1.46, 2.48, 49),
			above: well
				? shot("井戸と路地を見下ろす", 0, 5.3, 0.8, 51)
				: shot("店と表通りを見下ろす", 0.4, 7.1, 1.75, 50),
		},
		opening: "wide",
	};
}

/** A stable identifier rather than the rank of a result. Rebuild all coordinates on import. */
export function edoSetting(street: Street, key: Setting): Stage {
	const { use, people, lot, shop } = key;
	if (
		(people !== 2 && people !== 3) ||
		!Number.isInteger(lot) ||
		!Number.isInteger(shop)
	)
		throw new RangeError("人数か場所");
	if (use === "road" && lot === -1 && shop === -1) {
		const title = "表通りを歩く";
		const plan = longWay({
			version: 1,
			means: title,
			called: "edo",
			way: "the main street",
			side: 1,
			row: 0.98,
			lane: 0,
			out: 2.18,
			over: 12,
		});
		return { key, title, x: 0, z: 0, plan };
	}
	const house = street.lots[lot];
	if (!house || (use !== "shop" && shop !== -1)) throw new RangeError("敷地");
	const side = house.face;
	let title: string;
	let [x, , z] = lanePoint(house, 1.93);
	if (use === "well" && people === 2) {
		title = "井戸端の立ち話";
		[x, , z] = lanePoint(house, -11.24);
	} else if (use === "landmark" && house.landmark) {
		title = landmarks[house.landmark] + "の前";
	} else if (use === "gate" && !house.landmark) {
		title = "裏木戸で出迎える";
	} else if (use === "shop") {
		const store = house.shops[shop];
		if (!store || store.trade === "closed") throw new RangeError("店");
		const name =
			store.trade === "paper"
				? "紙問屋"
				: store.trade === "silk"
					? "呉服店"
					: wares[store.trade].name;
		title = name + "の店先";
		x = house.centre + side * store.x;
	} else throw new RangeError("用途と人数");
	const plan = meeting(title, side, use === "well", people);
	if (use === "landmark") {
		const watch = house.landmark === "watch";
		const shrine = house.landmark === "shrine";
		const toward = house.gate > 0 ? -side : side;
		// Look across the open passage so that the neighbouring eaves cannot
		// hide the foot of the tower. Frame the top of the roof as well as the marks.
		plan.shots = {
			...plan.shots,
			wide: {
				means: "通りから目印を見上げる",
				eye: [-toward * (watch ? 7.6 : shrine ? 2 : 3.3), 1.62, side * 4.35],
				to: [
					toward * (shrine ? 0.34 : 1.2),
					watch ? 4.26 : shrine ? 1.94 : 2.41,
					-side * 2.2,
				],
				fov: watch ? 62 : shrine ? 56 : 60,
			},
			above: {
				means: "目印と路地を見下ろす",
				eye: [0, watch ? 15 : 11, side * 3.72],
				to: [0, 0, -side * 2.05],
				fov: 56,
			},
		};
	}
	for (const { at, spot } of Object.values(plan.marks)) {
		for (const [dx, dz] of [at, spot])
			if (!onFoot(street, x + dx, z + dz)) throw new RangeError("立ち位置");
	}
	return { key, title, x, z, plan };
}

/** Nearer settings first. Show one per use before showing another of the same kind. */
export function settingsNear(
	street: Street,
	from: Step,
	use: Use | "any",
	people: 2 | 3,
) {
	const choices: Stage[] = [];
	function add(kind: Use, lot = -1, shop = -1) {
		if (use !== "any" && use !== kind) return;
		const key = { use: kind, lot, shop, people };
		if (lot >= 0) {
			const h = street.lots[lot]!;
			const u = shop >= 0 ? h.shops[shop]!.x : h.gate;
			// Leave the entire set, including its entrance and the lens, in one block.
			if (Math.abs(h.centre + h.face * u) > street.values.long / 2 - 3) return;
		}
		choices.push(edoSetting(street, key));
	}
	add("road");
	street.lots.forEach((h, i) => {
		add(h.landmark ? "landmark" : "gate", i);
		if (people === 2) add("well", i);
		h.shops.forEach((shop, k) => {
			if (shop.trade !== "closed") add("shop", i, k);
		});
	});
	const d = (s: Stage) => Math.hypot(from.x - s.x, from.z - s.z);
	choices.sort((a, b) => d(a) - d(b));
	const first: Stage[] = [],
		more: Stage[] = [];
	for (const s of choices) {
		const same = first.some((t) => t.title === s.title);
		(same ? more : first).push(s);
	}
	return [...first, ...more];
}
