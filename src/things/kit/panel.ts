import {
	bent,
	block,
	plate,
	solid,
	type Flat,
	type Solid,
} from "../../algorithms/solid";
import type { StuffName } from "../../parts/household/kinds";
import { partsOf, type To } from "./soft";

export const phases = [
	"ground",
	"cartoon",
	"transfer",
	"drawing",
	"underpaint",
	"painted",
] as const;
type Phase = (typeof phases)[number];

/** One drawing for the pierced paper, dotted transfer, ink outline and successive coats of colour.
 * The design is in hundredths of the short side of a portrait panel. */
export function landscape(phase: Phase, to: To) {
	const layers = new Map<StuffName, Solid>();
	function colour(name: StuffName) {
		if (!layers.has(name)) layers.set(name, solid());
		return layers.get(name)!;
	}
	const dark = colour("brown-edge");
	const paper = phase === "cartoon";
	const paint = phase === "painted";
	const dots = phase === "transfer";
	const wash = phase === "underpaint";
	let lift = 0;
	const shape = (
		hue: StuffName,
		outline: Flat[],
		early = false,
		contour = true,
	) => {
		if (paint || (wash && early)) {
			plate(colour(hue), outline, "z", [lift, lift + 0.022]);
			lift += 0.025;
		}
		if (!contour || paint) return;
		for (const [i, [x, y]] of outline.entries()) {
			const [a, b] = outline[(i + 1) % outline.length]!;
			const length = Math.hypot(a - x, b - y);
			if (!dots) {
				const r = paper ? 0.14 : 0.21;
				const u = ((b - y) * r) / length,
					v = ((x - a) * r) / length;
				plate(
					dark,
					[
						[x - u, y - v],
						[x + u, y + v],
						[a + u, b + v],
						[a - u, b - v],
					],
					"z",
					[0.8, 0.83],
				);
			}
			if (paper || dots) {
				const n = Math.ceil(length / 1.85);
				for (let j = 0; j < n; j++) {
					const px = x + ((a - x) * j) / n,
						py = y + ((b - y) * j) / n;
					block(
						dark,
						[px - 0.36, py - 0.36, 0.85],
						[px + 0.36, py + 0.36, 0.9],
						0,
					);
				}
			}
		}
	};
	const rect = (
		hue: StuffName,
		x: number,
		y: number,
		w: number,
		h: number,
		early = false,
		contour = true,
	) =>
		shape(
			hue,
			[
				[x, y],
				[x + w, y],
				[x + w, y + h],
				[x, y + h],
			],
			early,
			contour,
		);
	const circle = (x: number, y: number, r: number, n = 18) =>
		Array.from({ length: n }, (_, i): Flat => [
			x + r * Math.cos((i * 2 * Math.PI) / n),
			y + r * Math.sin((i * 2 * Math.PI) / n),
		]);
	// Beyond the loggia, a Tuscan hillside with a small chapel.
	rect("linen", -48, 2, 96, 108, true, false);
	shape("chalk-yellow", circle(-23, 85, 10), true);
	shape(
		"mat-blue",
		[
			[-48, 48],
			[-48, 70],
			[-30, 64],
			[-4, 76],
			[16, 62],
			[35, 70],
			[48, 66],
			[48, 48],
		],
		true,
	);
	shape(
		"paint-green",
		[
			[-48, 2],
			[-48, 52],
			[-31, 57],
			[0, 47],
			[27, 43],
			[48, 54],
			[48, 2],
		],
		true,
	);
	shape(
		"ink-yellow",
		[
			[-48, 2],
			[-48, 28],
			[-23, 36],
			[6, 34],
			[28, 25],
			[48, 29],
			[48, 2],
		],
		true,
	);
	shape("wool-cream", [
		[-22, 2],
		[2, 20],
		[-3, 31],
		[13, 43],
		[16, 43],
		[4, 31],
		[13, 20],
		[-4, 2],
	]);
	rect("paper", 1, 42, 28, 15);
	shape("terracotta", [
		[-2, 56],
		[10, 65],
		[24, 65],
		[32, 56],
	]);
	rect("wool-cream", 20, 46, 8, 27);
	shape("clay-red", [
		[18, 72],
		[24, 83],
		[30, 72],
	]);
	rect("brown-edge", 23, 63, 2.5, 6, false, false);
	rect("brown-edge", 8, 42, 4, 9);
	shape("brown-edge", circle(10, 53.5, 1.35, 10), false, false);
	for (const [x, y, h] of [
		[-31, 19, 47],
		[-20, 23, 36],
		[36, 29, 37],
	] as const) {
		rect("brown-edge", x - 1, y, 2, 10, false, false);
		shape("ink-green", [
			[x, y + 5],
			[x - 4, y + 10],
			[x - 3, y + h * 0.58],
			[x, y + h],
			[x + 3, y + h * 0.62],
			[x + 4, y + 11],
		]);
		shape(
			"paint-green",
			[
				[x - 1, y + 9],
				[x - 3, y + 13],
				[x, y + h - 5],
			],
			false,
			false,
		);
	}
	const arch = Array.from({ length: 19 }, (_, i): Flat => [
		40 * Math.cos((i * Math.PI) / 18),
		68 + 38 * Math.sin((i * Math.PI) / 18),
	]);
	shape("clay-red", [[-48, 68], [-48, 110], [48, 110], [48, 68], ...arch]);
	for (const x of [-48, 40]) {
		rect("wool-cream", x, 2, 8, 66);
		rect("terracotta", x - 1, 65, 10, 4);
		rect("terracotta", x - 1, 2, 10, 6);
	}
	for (const out of layers.values()) bent(out, to);
	return partsOf(
		[...layers].map(([stuff, piece]) => ["picture-" + stuff, stuff, piece]),
	);
}
