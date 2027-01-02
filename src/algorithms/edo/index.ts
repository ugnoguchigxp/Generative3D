/** A neighbourhood on the two sides of a road along x. Each holding has its own
 * coordinates, with +z looking out of the shop. Depth behind it is negative z. */
import { seeded } from "../limits";
import { seals } from "./build";
import { randomOf } from "../random";
import { understood, type Asked } from "../values";
import { frame, point, type Frame } from "../house/pieces";
import type { V } from "../vector";

export const edoValues = {
	long: { means: "通りの長さ", least: 36, most: 96, usual: 60 },
	road: { means: "道幅", least: 5, most: 14, usual: 8 },
	deep: { means: "北側の奥行き", least: 24, most: 42, usual: 36 },
	opposite: { means: "南側の奥行き", least: 24, most: 42, usual: 36 },
	frontage: { means: "基本の間口", least: 8, most: 12, usual: 10 },
	lane: { means: "路地幅", least: 1.4, most: 1.818, usual: 1.818 },
	district: { means: "町の性格", usual: "market", of: ["market", "craft"] },
	focus: {
		means: "中央の左店",
		usual: "paper",
		of: ["paper", "silk", "closed"],
	},
} as const;
export type EdoValues = Asked<typeof edoValues>;
type Trade = EdoValues["focus"];
export const wares = {
	produce: { name: "八百屋", sign: 20 },
	rice: { name: "米屋", sign: 21 },
	sake: { name: "酒屋", sign: 22 },
	pottery: { name: "瀬戸物屋", sign: 23 },
	umbrella: { name: "傘屋", sign: 55 },
	soba: { name: "蕎麦屋", sign: 56 },
} as const;
export const landmarks = {
	watch: "火の見櫓と番屋",
	shrine: "稲荷の鳥居",
	kura: "白壁の土蔵",
} as const;
export const home = 2.727,
	room = 3.636,
	yard = 9,
	first = 13.5;
export type Shop = {
	x: number;
	wide: number;
	trade: Trade | keyof typeof wares;
	eaves: number;
	pitch: number;
	dye: number;
	mark: string;
};
export type Item = {
	name: "edo-paper" | "edo-silk" | "edo-pail" | "edo-bucket" | "edo-lantern";
	at: V;
};
export type Row = { side: number; doors: number[]; over: number };
export type Holding = {
	landmark?: keyof typeof landmarks;
	face: number;
	centre: number;
	f: Frame;
	seed: number;
	wide: number;
	deep: number;
	gate: number;
	lane: number;
	well: number;
	shops: Shop[];
	rows: Row[];
	props: Item[];
};
export type Street = {
	values: EdoValues;
	seed: number;
	lots: Holding[];
	focus: Holding;
};

/** Number the parcels outwards so that a different trade cannot disturb the layout. */
function widths(length: number, values: EdoValues, seed: number) {
	const { frontage, district } = values;
	const n = Math.min(
		Math.floor(length / 8),
		Math.max(1, Math.round(length / frontage)),
	);
	const unit = length / n;
	const pick = randomOf(seed, 1);
	const result: number[] = [];
	for (let i = 0; i < n;) {
		const take =
			i + 1 < n && pick() < (district === "market" ? 0.32 : 0.12) ? 2 : 1;
		result.push(take * unit);
		i += take;
	}
	return result;
}

function holding(
	values: EdoValues,
	seed: number,
	face: number,
	centre: number,
	wide: number,
	id: number,
): Holding {
	const { lane, road, district } = values;
	const deep = face > 0 ? values.deep : values.opposite;
	const key = seed * 31 + id * 2 + face * 100;
	const pick = randomOf(key, 2);
	// Allow an overhang behind the tenement as well as the space in front.
	const run = room + 0.24;
	const two = wide >= 2 * run + lane;
	const half = wide / 2;
	const side = id === 0 || wide - run - lane < 2.74 || pick() < 0.5 ? -1 : 1;
	const spare = half - lane / 2 - run;
	const gate = two
		? id === 0
			? 0
			: side * Math.min(spare, 0.85) * pick()
		: side * spare;
	const left = gate - lane / 2,
		right = gate + lane / 2;
	const shops: Shop[] = [],
		props: Item[] = [];
	function tradeOf(k: number, use: number): Trade {
		if (id === 0 && k === 0) return face > 0 ? values.focus : "silk";
		if (id === 0 && k === 1 && face > 0) return "silk";
		if (use < (district === "market" ? 0.32 : 0.63)) return "closed";
		return use < (district === "market" ? 0.66 : 0.83) ? "paper" : "silk";
	}
	function shop(a: number, b: number) {
		const k = shops.length;
		const chance = randomOf(key, 3, k);
		const trade = tradeOf(k, chance());
		const x = (a + b) / 2,
			wide = b - a - 0.05;
		const mark = seals[Math.floor(chance() * seals.length)]!;
		const dye = Math.floor(chance() * 6);
		const eaves =
			chance() < (district === "craft" ? 0.5 : 0.24) && id !== 0
				? 3.27 + chance() * 0.22
				: 4.65 + chance() * 0.66;
		shops.push({
			x,
			wide,
			trade,
			eaves,
			pitch: 0.34 + 0.05 * chance(),
			mark,
			dye,
		});
		if (trade === "closed") return;
		const name = trade === "paper" ? "edo-paper" : "edo-silk";
		const stock = randomOf(key, 12, k);
		// Centre whole bundles in the free span between the end posts of each shelf.
		for (const h of [...shelves, counter]) {
			const front = h === counter;
			const step = front ? 0.68 : 0.64;
			const count = Math.floor((wide - (front ? 1.08 : 1.214)) / step);
			const middle = x - (front ? 0.44 : 0.395);
			for (let i = 0; i < count; i++) {
				if (!front && i > 0 && chance() < 0.23) continue;
				const px = middle + step * (i - (count - 1) / 2),
					pz = front ? -0.075 : -1.51;
				props.push({ name, at: [px, h, pz] });
				// Two tied bundles fit between boards. Offset the upper one slightly.
				if (trade === "paper" && stock() < (front ? 0.44 : 0.63))
					props.push({
						name,
						at: [
							px + 0.036 * (stock() - 0.5),
							h + 0.19,
							pz + 0.037 * (stock() - 0.5),
						],
					});
			}
		}
		props.push({ name: "edo-lantern", at: [b - 0.29, 1.5, 0.73] });
	}
	for (const [a, b] of [
		[-half, left],
		[right, half],
	] as const) {
		const count = Math.max(1, Math.floor((b - a) / 4.4));
		for (let i = 0; i < count; i++)
			shop(a + ((b - a) * i) / count, a + ((b - a) * (i + 1)) / count);
	}
	const well = left - 1.47;
	props.push(
		{ name: "edo-bucket", at: [well, 0.913, -11.24] },
		{ name: "edo-pail", at: [well + 0.85, 0.065, -10.76] },
	);
	const rows: Row[] = [];
	for (const dir of two ? [-1, 1] : [side]) {
		const doors = Array.from(
			{ length: Math.floor((deep - first - 1.5) / home) },
			(_, i) => -(first + home * (i + 0.5)),
		);
		rows.push({ side: dir, doors, over: Math.min(0.49, (lane - 0.7) / 2) });
	}
	const f = frame([centre, 0, (-face * road) / 2], face > 0 ? 0 : Math.PI);
	return {
		face,
		centre,
		f,
		seed: key,
		wide,
		deep,
		gate,
		lane,
		well,
		shops,
		rows,
		props,
	};
}
export const shelves = [0.53, 1.02, 1.51],
	counter = 0.68;

export function edoStreet(asked: Partial<EdoValues>, seed: number): Street {
	seeded(seed);
	const values = understood(edoValues, asked);
	const lots: Holding[] = [];
	for (const face of [1, -1]) {
		const half = values.frontage / 2;
		lots.push(holding(values, seed, face, 0, 2 * half, 0));
		for (const side of [-1, 1]) {
			let edge = half;
			const rest = widths(
				values.long / 2 - half,
				values,
				seed * 37 + face * 5 + side,
			);
			for (const [k, wide] of rest.entries()) {
				lots.push(
					holding(
						values,
						seed,
						face,
						side * (edge + wide / 2),
						wide,
						side * (k + 1),
					),
				);
				edge += wide;
			}
		}
	}
	return { seed, values, lots, focus: lots[0]! };
}

/** Centre line from the open road through the gate to the last door, in world coordinates. */
export function lanePoint(lot: Holding, z: number, x = 0, y = 0) {
	return point(lot.f, [lot.gate + x, y, z]);
}

/** Stay in the street or one of its through passages. The well has an apron to stand on. */
export function walkable(plan: Street, x: number, z: number) {
	const { road, long } = plan.values;
	if (Math.abs(x) > long / 2 - 0.35) return false;
	// Keep a shoulder's width off the projecting signs and hanging lanterns.
	if (Math.abs(z) <= road / 2 - 1.46) return true;
	return plan.lots.some((lot) => {
		const u = (x - lot.centre) * lot.face - lot.gate;
		const depth = -lot.face * z - road / 2;
		if (depth < -1.46 || depth > lot.deep - 0.55) return false;
		if (Math.abs(u) <= lot.lane / 2 - 0.39) return true;
		return (
			depth >= 9.55 &&
			depth <= 12.95 &&
			u >= -lot.lane / 2 - 0.27 &&
			u <= lot.lane / 2 + 0.28
		);
	});
}
