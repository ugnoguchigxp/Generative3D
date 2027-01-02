/** A kasa rests on a small hoop under a single roof. Its outline is independent of the shape of the head. */
import { blend } from "./hair-art";
import { COLUMNS, sheet } from "./hair-dome";
import { add, dirOf, type P, type Skull } from "./hair-head";
import type { Solids } from "./hair-mesh";
import type { Art } from "./piece";

export interface Kasa {
	kind: "cone" | "rounded" | "iron";
	/** From centre to edge, horizontally and vertically, in metres. */
	radius: number;
	drop: number;
}

// The traveller's sandogasa is shallow across the top, bending down at the outer edge.
const rounded = [
	[0, 0],
	[0.1, 0.01],
	[0.35, 0.045],
	[0.55, 0.105],
	[0.7, 0.18],
	[0.79, 0.27],
	[0.86, 0.41],
	[0.92, 0.62],
	[0.97, 0.84],
	[1, 1],
] as const;
const cone = [
	[0, 0],
	[0.04, 0.015],
	[0.12, 0.1],
	[1, 1],
] as const;

export function kasa(all: Solids, skull: Skull, { kind, radius, drop }: Kasa) {
	const { big, c, crown, chin, ear } = skull;
	const soft = kind === "rounded";
	const profile = soft ? rounded : cone;
	const top =
		crown + big * (soft ? 0.022 : 0.012 + 0.06 * (drop / radius) ** 2);
	// Tip the front up a little to clear the eyes. Keep the rim circular, even behind the ears.
	const point = (x: number, z: number, down: number): P => [
		c[0] + x * big,
		top + (0.038 * z - down) * big,
		c[2] + z * big,
	];
	const ring = (r: number, down: number) =>
		Array.from({ length: COLUMNS + 1 }, (_, i) => {
			const angle = 2 * Math.PI * (i / COLUMNS - 0.5);
			return point(r * Math.sin(angle), r * Math.cos(angle), down);
		});
	// Carry the same surface back underneath the rolled edge. V follows the length of the rushes.
	const rows: P[][] = [];
	const v: number[] = [];
	for (const [r, d] of profile) {
		rows.push(ring(r * radius, d * drop));
		v.push(0.01 + 0.64 * (0.7 * r + 0.3 * d));
	}
	rows.push(ring(radius - 0.003, drop + 0.004));
	v.push(0.69);
	for (const [r, d] of profile.toReversed().slice(1)) {
		rows.push(ring(r * (radius - 0.004), d * drop + 0.004));
		v.push(0.99 - 0.29 * r);
	}
	sheet(
		all,
		rows,
		(j) => v[j]!,
		(j) => (j && j < rows.length - 1 ? 1 : 0),
	);

	// A hoop between the roof and the temples, with the cord passing just in front of each ear.
	const hoop = 0.084;
	const seat = soft ? 0.008 : (hoop * drop) / radius + 0.0015;
	sheet(
		all,
		[
			ring(hoop, seat),
			Array.from({ length: COLUMNS + 1 }, (_, i) =>
				skull.at(dirOf(56, 360 * (i / COLUMNS - 0.5)), 0.004),
			),
		],
		() => 0.98,
		() => 0.45,
	);
	const cord = (side: number): P[] => [
		point(side * 0.079, 0.028, seat + 0.002),
		[c[0] + side * 0.079 * big, ear.high, ear.z + 0.03 * big],
		[c[0] + side * 0.074 * big, ear.low, ear.z + 0.041 * big],
		[
			c[0] + side * 0.055 * big,
			skull.jaw(0.055 * big) - 0.004 * big,
			c[2] + 0.055 * big,
		],
		[c[0] + side * 0.032 * big, chin - 0.002 * big, c[2] + 0.064 * big],
	];
	const tie: P = [c[0], chin - 0.006 * big, c[2] + 0.069 * big];
	const path = [...cord(-1), tie, ...cord(1).reverse()];
	all.band(
		path,
		path.map(() => ({ wide: 0.006, thick: 0.004, line: 0.32 })),
		0,
	);
	for (const side of [-1, 1])
		all.lock(
			[
				tie,
				add(tie, [side * 0.009, -0.012, 0.006], big),
				add(tie, [side * 0.016, side < 0 ? -0.028 : -0.021, 0.012], big),
			],
			{ wide: 0.007, thick: 0.004, root: 1, full: 5, strip: 0 },
		);
}

export function kasaStuff(colour: string, kind: Kasa["kind"]): Art {
	const iron = kind === "iron";
	const dark = blend(colour, "#20130c", iron ? 0.35 : 0.58);
	const light = blend(colour, "#fff2cd", iron ? 0.18 : 0.32);
	return {
		key: `kasa ${kind} ${colour}`,
		width: 512,
		height: 512,
		draw(on) {
			const fill = (
				x: number,
				y: number,
				w: number,
				h: number,
				ink: string,
			) => {
				on.fillStyle = ink;
				on.fillRect(x, y, w, h);
			};
			fill(0, 0, 512, 512, iron ? "#75604c" : "#f0e1bf");
			fill(128, 0, 384, 512, iron ? colour : blend(colour, light, 0.36));
			fill(128, 352, 384, 160, blend(colour, "#261d17", 0.38));
			// The leaves radiate from the binding. Only the stitching runs round the hat.
			if (!iron) {
				const fibre = blend(colour, dark, 0.19);
				const thread = blend(colour, dark, 0.48);
				for (let x = 128; x < 512; x += 3)
					fill(x, 8, 1.5, 326, x % 4 ? light : fibre);
				for (let y = 27; y < 330; y += 16)
					for (let x = 128; x < 512; x += 6) fill(x, y, 4, 2, thread);
				if (kind === "rounded")
					for (let x = 128; x < 512; x += 48) {
						fill(x, 8, 6, 68, fibre);
						fill(x + 1, 8, 5, 66, light);
					}
			}
			// Folded leaves or the joints of the lacquered plates; bamboo ribs underneath.
			for (let x = 128; x < 512; x += iron ? 32 : 16) {
				if (iron) {
					fill(x, 6, 2, 330, dark);
					fill(x + 2, 6, 1, 327, light);
				}
				fill(x, 355, 2, 143, dark);
			}
			fill(128, 0, 384, 15, dark);
			fill(128, 15, 384, 3, light);
			fill(128, 325, 384, 5, light);
			fill(128, 330, 384, 22, dark);
		},
	};
}
