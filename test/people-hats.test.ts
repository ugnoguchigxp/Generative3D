import { expect, test } from "bun:test";
import { settled } from "../src/people/asked";
import { dresser } from "../src/people/dress";
import { hairdresser, hairKinds } from "../src/people/hair";
import {
	dirOf,
	downOf,
	headReader,
	roundOf,
	unit,
} from "../src/people/hair-head";
import { isShaped, shapes } from "../src/people/hat-shapes";
import { model } from "./people.fixture";

type P = readonly [number, number, number];
/** How far out a shape reaches from `from` that way; 0 where it is not met. */
function reach(
	{ at, index }: { at: Float32Array; index: ArrayLike<number> },
	[cx, cy, cz]: P,
	[x, y, z]: P,
) {
	let far = 0;
	for (let i = 0; i < index.length; i += 3) {
		const [a, b, c] = [index[i]! * 3, index[i + 1]! * 3, index[i + 2]! * 3];
		const [ax, ay, az] = [at[a]! - cx, at[a + 1]! - cy, at[a + 2]! - cz];
		if (ax * x + ay * y + az * z < 0) continue;
		const [ex, ey, ez] = [
			at[b]! - cx - ax,
			at[b + 1]! - cy - ay,
			at[b + 2]! - cz - az,
		];
		const [fx, fy, fz] = [
			at[c]! - cx - ax,
			at[c + 1]! - cy - ay,
			at[c + 2]! - cz - az,
		];
		const [px, py, pz] = [y * fz - z * fy, z * fx - x * fz, x * fy - y * fx];
		const det = ex * px + ey * py + ez * pz;
		if (Math.abs(det) < 1e-12) continue;
		const u = -(ax * px + ay * py + az * pz) / det;
		if (u < 0 || u > 1) continue;
		const [qx, qy, qz] = [
			-(ay * ez - az * ey),
			-(az * ex - ax * ez),
			-(ax * ey - ay * ex),
		];
		const v = (x * qx + y * qy + z * qz) / det;
		if (v < 0 || u + v > 1) continue;
		far = Math.max(far, (fx * qx + fy * qy + fz * qz) / det);
	}
	return far;
}

/** How far out the hat is, by each step of so many degrees down and round. */
const STEP = 4;
const cell = (down: number, round: number) =>
	Math.round(down / STEP) * 100 + (((Math.round(round / STEP) % 90) + 90) % 90);

const { rig, dress } = dresser(model);
const read = headReader(model, rig);
const comb = hairdresser(model, rig);

test("a compact turban keeps the raised front and wrapped sides", () => {
	for (const person of [
		{ seed: 5236, age: 60, sex: 1, blend: "middleEastern" },
		{ seed: 92, age: 28, sex: -1, blend: "eastAsian" },
	] as const) {
		const dressed = settled({
			...person,
			hair: { kind: "long", hat: "turban" },
		});
		const { made } = dress(dressed);
		const skull = read(made, []);
		const pieces = comb(made, dressed, []);
		const turban = pieces.find(({ name }) => name === "hat")!;
		expect(pieces.some(({ name }) => name === "hair")).toBe(false);
		for (const round of [-169, -112, -66, -3, 51, 92, 132, 179]) {
			const crown = Math.abs(round) < 35 ? [12, 30, 45] : [12, 30, 48, 58];
			for (const down of crown) {
				const direction = dirOf(down, round);
				const lift =
					(reach(turban, skull.c, direction) - skull.radius(direction)) /
					skull.big;
				expect(lift).toBeGreaterThan(0.028);
				expect(lift).toBeLessThan(0.057);
			}
		}
		expect(reach(turban, skull.c, dirOf(62, 0))).toBe(0);
		const { ear, c } = skull;
		for (const side of [-1, 1]) {
			expect(reach(turban, c, dirOf(78, side * 90))).toBeGreaterThan(0);
			const towardEar = unit([
				side * ear.x - c[0],
				(ear.low + ear.high) / 2 - c[1],
				ear.z - c[2],
			]);
			expect(reach(turban, c, towardEar)).toBe(0);
		}
	}
});

test("a kasa slopes all the way to the rim, with no raised crown over a brim", () => {
	for (const hat of ["sandogasa", "jingasa", "kasa"]) {
		const person = settled({ seed: 34, age: 38, hair: { hat } });
		const { made, pieces } = dress(person);
		const cover = pieces.find((p) => p.name === "hat")!;
		const { c, big, eye, chin } = read(made, []);
		const radius = Math.max(...cover.at.filter((_, i) => i % 3 === 0)) - c[0];
		expect(radius / big).toBeGreaterThan(hat === "jingasa" ? 0.15 : 0.19);
		// Look up through the hat from below to measure the outside, clear of the chin cord.
		const up = (t: number) =>
			reach(cover, [c[0] + radius * t, chin, c[2]], [0, 1, 0]);
		const top = up(0.02);
		const drop = top - up(0.98);
		expect(drop / big).toBeGreaterThan(0.08);
		expect(drop / big).toBeLessThan(0.125);
		expect(chin + up(0.98)).toBeGreaterThan(eye);
		for (const t of [0.25, 0.5, 0.75]) {
			const fall = (top - up(t)) / drop;
			if (hat === "sandogasa") expect(fall).toBeLessThan(t * 0.45);
			else expect(Math.abs(fall - t)).toBeLessThan(0.05);
		}
	}
});

// The closest, flattest, steepest and highest hats, plus a crown tilted to one side.
const hats = process.env.HATS?.split(",") ?? [
	"cap",
	"strawHat",
	"kasa",
	"toque",
	"berretta",
	"beret",
	"plumedHat",
	"zucchetto",
	"sandogasa",
	"jingasa",
];

test.each(hats.map((hat, h) => [hat, h] as const))(
	"no hair of any kind comes through %s",
	(hat, h) => {
		const through: string[] = [];
		if (!isShaped(hat)) return;
		for (const sex of [-0.8, 0.8]) {
			const wish = { seed: 5, sex, age: 34, look: { beard: "none" } } as const;
			const { made } = dress(settled(wish));
			const skull = read(made, []);
			const [front, side] = shapes[hat].sits;
			const dressed = (kind: string) =>
				comb(made, settled({ ...wish, hair: { kind, hat, bald: "none" } }), []);
			const cover = dressed("buzz").find(({ name }) => name === "hat")!;
			const far = new Map<number, number>();
			for (let down = 0; down <= side + 12; down += STEP)
				for (let round = -180; round < 180; round += STEP)
					// Behind, the brim is lower than the middle of the head, and hair lies under it.
					if (down < front - 4 || Math.abs(round) <= 84)
						far.set(
							cell(down, round),
							reach(cover, skull.c, dirOf(down, round)),
						);
			for (const [k, { name: kind }] of hairKinds.entries()) {
				// Every kind under every hat, on a woman's head or a man's in turn.
				if ((k + h) % 2 === (sex < 0 ? 0 : 1)) continue;
				const hair = dressed(kind).find(({ name }) => name === "hair");
				let worst = 0;
				for (let v = 0; v < (hair?.at.length ?? 0); v += 3) {
					const p = [0, 1, 2].map((i) => hair!.at[v + i]! - skull.c[i]!) as [
						number,
						number,
						number,
					];
					const d = Math.hypot(...p);
					const way = p.map((n) => n / d) as [number, number, number];
					const out = far.get(cell(downOf(way), roundOf(way)));
					if (out) worst = Math.max(worst, d - out);
				}
				if (worst > 0.004)
					through.push(
						`${hat} ${kind} ${sex}: ${(worst * 1000).toFixed(0)} mm`,
					);
			}
		}
		expect(through).toEqual([]);
	},
	60_000,
);
