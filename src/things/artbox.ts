import {
	block,
	plate,
	post,
	rounds,
	solid,
	spun,
	type Flat,
	type Solid,
} from "../algorithms/solid";
import type { StuffName } from "../parts/household/kinds";
import { colours, pigments } from "./kit/pigments";
import { moved, partsOf, put } from "./kit/soft";
import { thing } from "./kit/thing";

/** A dip pen study of a bridge and its construction, with ARCO written from right to left. */
function studies(ink: Solid, red: Solid, notes: boolean) {
	function path(out: Solid, ...points: Flat[]) {
		for (let i = 1; i < points.length; i++) {
			const [x, z] = points[i - 1]!,
				[a, b] = points[i]!;
			const d = 0.00085 / Math.hypot(a - x, b - z),
				u = (b - z) * d,
				v = (x - a) * d;
			plate(
				out,
				[
					[x - u, z - v],
					[x + u, z + v],
					[a + u, b + v],
					[a - u, b - v],
				],
				"y",
				[0.022, out === ink ? 0.0225 : 0.0228],
			);
		}
	}
	const arc = (x: number, z: number, r: number, n = 18) =>
		Array.from({ length: n + 1 }, (_, i): Flat => [
			x - r * Math.cos((Math.PI * i) / n),
			z - r * Math.sin((Math.PI * i) / n),
		]);
	path(red, [-0.165, 0.015], [-0.019, 0.015]);
	path(red, [-0.092, -0.076], [-0.092, 0.045]);
	for (const r of [0.049, 0.06]) path(ink, ...arc(-0.092, 0.015, r));
	for (let i = 0; i <= 8; i++) {
		const p = (r: number): Flat => [
			-0.092 + r * Math.cos((Math.PI * i) / 8),
			0.015 - r * Math.sin((Math.PI * i) / 8),
		];
		path(ink, p(0.049), p(0.06));
	}
	path(
		ink,
		[-0.156, 0.015],
		[-0.156, -0.061],
		[-0.028, -0.061],
		[-0.028, 0.015],
	);
	if (!notes) return;
	for (const x of [0.05, 0.094, 0.138]) {
		path(ink, [x - 0.017, -0.009], ...arc(x, -0.038, 0.017, 10), [
			x + 0.017,
			-0.009,
		]);
	}
	path(red, [0.024, -0.069], [0.164, -0.069]);
	path(ink, [0.024, -0.008], [0.164, -0.008]);
	// A, R, C, O in the direction in which the writer's hand travels.
	const letters: Flat[][] = [
		[
			[0, 1],
			[0.4, 0],
			[0.8, 1],
			[0.6, 0.55],
			[0.2, 0.55],
		],
		[
			[0, 1],
			[0, 0],
			[0.65, 0],
			[0.8, 0.25],
			[0.65, 0.5],
			[0, 0.5],
			[0.8, 1],
		],
		[
			[0.8, 0.15],
			[0.6, 0],
			[0.2, 0],
			[0, 0.25],
			[0, 0.75],
			[0.2, 1],
			[0.6, 1],
			[0.8, 0.85],
		],
		[
			[0.2, 0],
			[0.6, 0],
			[0.8, 0.25],
			[0.8, 0.75],
			[0.6, 1],
			[0.2, 1],
			[0, 0.75],
			[0, 0.25],
			[0.2, 0],
		],
	];
	for (const [i, glyph] of letters.entries())
		path(
			red,
			...glyph.map(([x, z]): Flat => [
				0.136 - 0.022 * i - 0.02 * x,
				0.011 + 0.02 * z,
			]),
		);
	for (const x of [-0.027, 0.157])
		for (let i = 0; i < 5; i++) {
			const z = 0.054 + i * 0.009;
			for (let j = 0; j < 3; j++) {
				const a = x - 0.045 * j;
				path(
					ink,
					[a, z],
					[a - 0.006, z - 0.002],
					[a - 0.014, z],
					[a - 0.035 + 0.005 * ((i + j) % 3), z - 0.001],
				);
			}
		}
}

export const artbox = thing({
	means:
		"A tabletop set for an artist's workshop: an open book of geometric studies with rulers and an inkwell, a tempera grinding slab with egg yolk, or a stocked paint box with a brush rinse and cloth",
	values: {
		kind: {
			means: "what work is in progress",
			usual: "tempera",
			of: ["tempera", "manuscript", "case"],
		},
		pigment: {
			means: "colour in the large dish and on the grinding stone",
			usual: "blue",
			of: colours,
		},
		page: {
			means: "progress of the bridge drawing in the manuscript",
			usual: "notes",
			of: ["blank", "arch", "notes"],
		},
	},
	make({ kind, pigment, page }) {
		const parts = new Map<StuffName, Solid>();
		const of = (stuff: StuffName) => {
			if (!parts.has(stuff)) parts.set(stuff, solid());
			return parts.get(stuff)!;
		};
		function turned(
			stuff: StuffName,
			x: number,
			y: number,
			z: number,
			profile: Flat[],
			sides = 16,
		) {
			const out = of(stuff);
			put(out, () => spun(out, rounds(profile), sides), moved(x, y, z));
		}
		function pot(x: number, y: number, z: number, hue: StuffName, wet = false) {
			turned("stoneware", x, y, z, [
				[0, 0],
				[0.024, 0],
				[0.039, 0.029],
				[0.039, 0.035],
				[0.034, 0.035],
				[0.03, 0.023],
				[0, 0.023],
			]);
			turned(
				hue,
				x,
				y,
				z,
				[
					[0, 0.022],
					[0.031, 0.022],
					[0.032, 0.027],
					[0.019, wet ? 0.027 : 0.036],
					[0, wet ? 0.027 : 0.04],
				],
				16,
			);
		}
		const hue = pigments[pigment];
		if (kind === "manuscript") {
			block(of("brown-leather"), [-0.185, 0, -0.126], [0.185, 0.006, 0.126]);
			for (const s of [-1, 1]) {
				block(
					of("eggshell"),
					[0.004 * s, 0.006, -0.119],
					[0.18 * s, 0.019, 0.119],
				);
				block(
					of("paper"),
					[0.003 * s, 0.019, -0.119],
					[0.18 * s, 0.022, 0.119],
					0.0008,
				);
			}
			if (page !== "blank")
				studies(of("brown-edge"), of("clay-red"), page === "notes");
			turned("tube-glass", 0.239, 0, -0.078, [
				[0, 0],
				[0.036, 0],
				[0.036, 0.036],
				[0.023, 0.05],
				[0.024, 0.067],
				[0.017, 0.067],
				[0.017, 0.052],
				[0, 0.052],
			]);
			turned("ink", 0.239, 0, -0.078, [
				[0, 0.052],
				[0.017, 0.052],
				[0.017, 0.054],
				[0, 0.054],
			]);
			turned("brass", 0.239, 0, -0.078, [
				[0.023, 0.057],
				[0.027, 0.057],
				[0.027, 0.064],
				[0.023, 0.064],
			]);
			block(of("beech"), [-0.257, 0, -0.15], [-0.221, 0.007, 0.15], 0.0008);
			for (let i = -14; i <= 14; i++)
				block(
					of("brown-edge"),
					[-0.221, 0.007, i * 0.01 - 0.00065],
					[-0.221 - (i % 5 ? 0.008 : 0.019), 0.0076, i * 0.01 + 0.00065],
					0,
				);
			block(of("brass"), [0.198, 0, -0.008], [0.212, 0.006, 0.123], 0.0007);
			block(of("brass"), [0.212, 0, 0.109], [0.305, 0.006, 0.123], 0.0007);
			plate(
				of("brass"),
				[
					[0.212, -0.008],
					[0.212, 0.016],
					[0.286, 0.109],
					[0.305, 0.109],
				],
				"y",
				[0, 0.006],
			);
		} else if (kind === "tempera") {
			block(of("marble"), [-0.241, 0, -0.136], [0.076, 0.026, 0.136], 0.004);
			turned(
				hue,
				-0.078,
				0.026,
				0.014,
				[
					[0, 0],
					[0.081, 0],
					[0.071, 0.003],
					[0.053, 0.005],
					[0, 0.006],
				],
				24,
			);
			turned("river-stone", -0.11, 0.031, 0.013, [
				[0, 0],
				[0.048, 0],
				[0.048, 0.014],
				[0.03, 0.034],
				[0.018, 0.068],
				[0.023, 0.083],
				[0.021, 0.096],
				[0, 0.099],
			]);
			pot(0.134, 0, -0.064, hue);
			pot(0.226, 0, -0.064, "ink-red");
			pot(0.134, 0, 0.048, "ink-yellow");
			pot(0.226, 0, 0.048, "wool-cream", true);
			turned("sign-yellow", 0.226, 0.027, 0.048, [
				[0, 0],
				[0.021, 0],
				[0.017, 0.011],
				[0.01, 0.015],
				[0, 0.016],
			]);
			for (const x of [0.123, 0.176])
				turned(
					"eggshell",
					x,
					0,
					0.12,
					[
						[0, 0],
						[0.01, 0],
						[0.019, 0.009],
						[0.021, 0.022],
						[0.019, 0.022],
						[0.017, 0.01],
						[0.008, 0.002],
						[0, 0.002],
					],
					12,
				);
		} else {
			const wood = of("walnut");
			block(wood, [-0.269, 0, -0.122], [0.097, 0.01, 0.122]);
			for (const z of [-0.117, 0.117, -0.013])
				block(wood, [-0.269, 0.01, z - 0.005], [0.097, 0.059, z + 0.005]);
			for (const x of [-0.264, 0.092])
				block(wood, [x - 0.005, 0.01, -0.112], [x + 0.005, 0.059, 0.112]);
			block(of("brass"), [-0.11, 0.025, 0.122], [-0.062, 0.052, 0.129]);
			for (const [i, ink] of (
				[hue, "ink-red", "ink-yellow", "ink-green"] as const
			).entries())
				pot(-0.217 + i * 0.087, 0.01, -0.064, ink);
			for (let i = 0; i < 4; i++) {
				const z = 0.013 + i * 0.026;
				post(
					of("beech"),
					[-0.184, 0.016, z],
					[0.068, 0.016, z],
					[0.012, 0.01],
					{ sides: 8 },
				);
				post(
					of("brass"),
					[-0.209, 0.016, z],
					[-0.183, 0.016, z],
					[0.014, 0.012],
					{ sides: 8 },
				);
				post(
					of("brown-edge"),
					[-0.242, 0.016, z],
					[-0.209, 0.016, z],
					[0.002, 0.014],
					{ sides: 8, bevel: 0 },
				);
			}
			turned("terracotta", 0.192, 0, -0.057, [
				[0, 0],
				[0.037, 0],
				[0.048, 0.087],
				[0.049, 0.095],
				[0.042, 0.095],
				[0.04, 0.067],
				[0, 0.067],
			]);
			turned("water", 0.192, 0, -0.057, [
				[0, 0.067],
				[0.04, 0.067],
				[0.04, 0.07],
				[0, 0.07],
			]);
			for (let i = 0; i < 3; i++)
				block(
					of("box-cloth"),
					[0.127 + 0.004 * i, i * 0.008, 0.016],
					[0.267, 0.008 + i * 0.008, 0.121 - 0.004 * i],
					0.003,
				);
			for (const x of [0.16, 0.167])
				block(of("linen"), [x, 0.024, 0.019], [x + 0.003, 0.0246, 0.11], 0);
		}
		return {
			parts: partsOf([...parts].map(([name, out]) => [name, name, out])),
		};
	},
});
