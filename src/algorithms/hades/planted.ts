/** What grows down there, and the lights that drift over the meadow. */
import { randomOf } from "../random";
import { fbm2 } from "../value-noise";
import type { V } from "../vector";
import {
	groundAt,
	landAt,
	nearest,
	rimAt,
	river,
	styx,
	tartarus,
} from "./plan";
import type { HadesValues } from "./values";

export type TreeName = "poplar" | "willow" | "cypress" | "elm";
export type Tree = {
	name: TreeName;
	x: number;
	y: number;
	z: number;
	tall: number;
};
/** An asphodel: its place, how high it is, how far it is turned, and a chance of its own. */
type Flower = readonly [
	x: number,
	y: number,
	z: number,
	high: number,
	turn: number,
	own: number,
];

export function planted(seed: number, { green, souls }: HadesValues) {
	const chance = randomOf(seed, 733);
	const trees: Tree[] = [];
	const plant = (name: TreeName, x: number, z: number, tall: number) =>
		void trees.push({
			name,
			x,
			y: groundAt(x, z),
			z,
			tall: tall * (0.88 + 0.24 * chance()),
		});
	const clear = (x: number, z: number, apart: number) =>
		trees.every((it) => Math.hypot(it.x - x, it.z - z) > apart);
	// The great elm by the landing place, in which false dreams hang.
	plant("elm", -17, 159.4, 14.5);
	// Persephone's groves: poplars in a row on this side, and with willows among them on the other.
	for (let x = -30; x > -94; x -= 6.8 / green)
		plant(
			Math.round(x * 3) % 4 === 0 ? "willow" : "poplar",
			x,
			161 + 1.6 * chance(),
			chance() > 0.5 ? 17 : 14,
		);
	for (let k = 0, left = Math.round(46 * green); k < 900 && left > 0; k++) {
		const [x, z] = [-158 + 222 * chance(), river.to + 7 + 24 * chance() ** 1.4];
		if (!clear(x, z, 5.2) || landAt(x, z) < 0.2 || Math.abs(x + 6) < 15)
			continue;
		const wet = z < river.to + 14;
		plant(wet && chance() > 0.35 ? "willow" : "poplar", x, z, wet ? 11 : 18);
		left--;
	}
	for (const side of [-1, 1]) {
		for (const z of [-7, -13.5, -20]) plant("cypress", side * 26.5, z, 11);
		for (const z of [-5, -16]) plant("cypress", side * 38, z, 12.5);
		for (let row = 0; row < 6; row++)
			plant("cypress", side * 94, 142 - row * 22.5, 8.5);
	}
	const flowers: Flower[] = [];
	for (let k = 0; k < 26000 * green; k++) {
		const [x, z] = [-170 + 260 * chance(), river.to + 5 + 140 * chance()];
		const thick =
			fbm2(x / 17, z / 17, seed + 21) + 0.18 * fbm2(x / 5, z / 5, seed + 22);
		const own = chance();
		if (thick < 0.5 + 0.17 * own || rimAt(x, z) > 0.86) continue;
		if (
			Math.hypot(x - tartarus.x, z - tartarus.z) < tartarus.foot - 12 ||
			nearest(styx.way, x, z).far < 8
		)
			continue;
		const y = landAt(x, z);
		if (y < 0.1 || y > 9) continue;
		flowers.push([x, y, z, 0.75 + 0.5 * chance(), chance() * 6.283, own]);
	}
	const drifting: V[] = [];
	for (let k = 0; k < 900 * souls; k++) {
		const [x, z] = [-165 + 235 * chance(), river.to + 10 + 130 * chance()];
		if (
			rimAt(x, z) > 0.88 ||
			Math.hypot(x - tartarus.x, z - tartarus.z) < tartarus.foot
		)
			continue;
		drifting.push([x, landAt(x, z) + 0.9 + 1.2 * chance(), z]);
	}
	return { trees, flowers, souls: drifting };
}
