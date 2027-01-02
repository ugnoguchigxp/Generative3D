/** What stands about in the yards of a castle that people live in: along its walls and by its houses, out of everybody's way. */
import { randomOf } from "../random";
import type { V } from "../vector";
import {
	areaOf,
	gap,
	isInside,
	offLine,
	offRim,
	type P,
	sidesOf,
} from "./ground";
import { cornersOf, type House, roomTo } from "./houses";
import type { Castle } from "./index";
import type { Mount } from "./shape";

export const things = [
	"tun",
	"hamper",
	"haycart",
	"woodpile",
	"rick",
	"spearrack",
	"butt",
] as const;
type Thing = (typeof things)[number];
/** How far each reaches from its middle, in metres; those that stand in a group reach as far as all of it. */
const reach: Record<Thing, number> = {
	tun: 0.75,
	hamper: 0.6,
	haycart: 1.75,
	woodpile: 1.35,
	rick: 1.55,
	spearrack: 1.1,
	butt: 1.05,
};
/** What stands by a house, the likeliest first; and by a wall with none near it. */
const near: Record<House["kind"] | "wall", readonly Thing[]> = {
	kitchen: ["woodpile", "tun", "hamper", "tun"],
	barn: ["rick", "haycart", "hamper", "rick", "tun"],
	hall: ["tun", "spearrack", "woodpile"],
	lodging: ["woodpile", "tun", "hamper"],
	chapel: ["woodpile"],
	wing: ["tun", "hamper"],
	keep: ["spearrack", "tun", "woodpile"],
	wall: ["tun", "spearrack", "haycart", "butt", "woodpile", "rick", "hamper"],
};
/** Whoever lives in a palace has none of that before the windows. */
const rough = new Set<Thing>(["rick", "spearrack", "butt", "woodpile"]);
/** From the outline of a ward to the inner face of its wall, and what is left between that and a thing. */
const [WALL, SLACK] = [2.6, 0.25] as const;

export function clutterOf(c: Castle): Mount[] {
	const { state, age } = c.values;
	if (state === "ruin") return [];
	const r = randomOf(c.seed, 151);
	const fine = age === "palace" || age === "romantic";
	const houses = c.houses.map((house) => ({ house, rim: cornersOf(house) }));
	const doors = c.houses.map(({ at, turn, broad }): P => {
		const out = broad / 2 + 1;
		return [at[0] + Math.sin(turn) * out, at[1] + Math.cos(turn) * out];
	});
	const mounts: Mount[] = [];
	const stand: { at: P; reach: number }[] = [
		...[c.well && { ...c.well, reach: 2.6 }].flatMap((it) => it ?? []),
		...[c.engine && { ...c.engine, reach: 6 }].flatMap((it) => it ?? []),
	];
	for (const ward of c.wards) {
		if (ward.role === "motte" || ward.role === "ring") continue;
		const sides = sidesOf(ward.rim);
		const many = Math.min(
			state === "old" ? 5 : 26,
			Math.round(areaOf(ward.rim) / (fine ? 210 : state === "old" ? 400 : 85)),
		);
		let left = many;
		for (let n = 0; n < many * 30 && left > 0; n++) {
			const side = sides[Math.floor(r() * sides.length)]!;
			const [along, pick, own, turned] = [r(), r(), r(), r()];
			const inward: P = [-side.out[0], -side.out[1]];
			const foot: P = [
				side.a[0] + side.on[0] * side.long * along,
				side.a[1] + side.on[1] * side.long * along,
			];
			// By the wall, or, where a house stands there, before that.
			let kind: House["kind"] | "wall" = "wall";
			const by = houses.find(
				({ rim }) =>
					roomTo(rim, [foot[0] + inward[0] * 5, foot[1] + inward[1] * 5], 0) <
					3.5,
			);
			if (by) kind = by.house.kind;
			const choice = near[kind];
			const name = choice[Math.floor(pick * choice.length)]!;
			if (fine && rough.has(name)) continue;
			const size = reach[name];
			let [at, turn]: [P, number] = [
				[
					foot[0] + inward[0] * (WALL + SLACK + size * 0.62),
					foot[1] + inward[1] * (WALL + SLACK + size * 0.62),
				],
				Math.atan2(inward[0], inward[1]),
			];
			if (by && own < 0.75) {
				const { house } = by;
				const [s, o] = [Math.sin(house.turn), Math.cos(house.turn)];
				const across = (along - 0.5) * (house.long - size);
				const out = house.broad / 2 + size * 0.62 + 0.15;
				at = [
					house.at[0] + s * out + o * across,
					house.at[1] + o * out - s * across,
				];
				turn = house.turn;
			}
			const free =
				isInside(ward.rim, at) &&
				offRim(ward.rim, at) > WALL + size * 0.55 &&
				houses.every(({ rim }) => roomTo(rim, at, 0) > size * 0.5) &&
				doors.every((p) => gap(p, at) > size + 0.9) &&
				c.towers.every((t) => gap(t.at, at) > t.r * 1.42 + size) &&
				c.gates.every((g) => gap(g.at, at) > g.half + size + 3) &&
				c.route.every(
					(p, i) => offLine(at, p, c.route[i + 1] ?? p) > size + 1.7,
				) &&
				stand.every((it) => gap(it.at, at) > it.reach + size + 0.3);
			if (!free) continue;
			stand.push({ at, reach: size });
			left--;
			const place = (dx: number, dz: number, more = 0): Mount => ({
				name,
				at: [
					at[0] + Math.cos(turn) * dx + Math.sin(turn) * dz,
					ward.level,
					at[1] - Math.sin(turn) * dx + Math.cos(turn) * dz,
				] as V,
				turn: turn + more,
			});
			if (name === "tun")
				for (let k = 0; k < 2 + Math.floor(own * 3); k++)
					mounts.push(
						place(
							-0.42 + (k % 3) * 0.55,
							k < 3 ? -0.1 + 0.1 * (k % 2) : 0.48,
							k * 2.1,
						),
					);
			else if (name === "hamper")
				for (let k = 0; k < 2 + Math.floor(own * 2); k++)
					mounts.push(place(-0.3 + k * 0.47, 0.12 * ((k * 2) % 3), k * 1.7));
			else if (name === "haycart")
				mounts.push(place(0, 0, Math.PI / 2 + (turned - 0.5) * 0.7));
			else mounts.push(place(0, 0, (turned - 0.5) * 0.16));
		}
	}
	return mounts;
}
