import { net } from "../algorithms/boat/hull";
import {
	bent,
	meshOf,
	oval,
	raised,
	solid,
	spun,
	type Flat,
	type V,
} from "../algorithms/solid";
import { colours, pigments } from "./kit/pigments";
import { thing, type Part } from "./kit/thing";
import { woods } from "./kit/woods";

const edge = [
	"paint1",
	"paint2",
	"paint3",
	"paint4",
	"paint5",
	"paint6",
	"paint7",
	"paint8",
] as const;
const middle = ["mix1", "mix2", "mix3"] as const;
const paints = [...colours, "none"] as const;
const slot = (means: string, usual: (typeof paints)[number]) => ({
	means,
	usual,
	of: paints,
});

/** A bead squeezed from a tube. The base trails away from the peak, which
 * curls over where the tube has been lifted. Its foot lies on the board. */
function dab(phase: number) {
	const paint = solid();
	spun(
		paint,
		[
			[1, 0, 0.9, 0.4],
			[0.85, 0.08, 0.55, 0.84],
			[0.68, 0.22, 0.72, 0.69],
			[0.54, 0.46, 0.86, 0.51],
			[0.42, 0.61, 0.64, 0.77],
			[0.23, 0.72, 0.6, 0.8],
			[0.09, 0.87, 0.8, 0.6],
			[0, 1, 0, 1],
		],
		24,
	);
	bent(paint, ([x, y, z]) => {
		const swell = 1 + 0.09 * Math.sin(5 * x + phase) * Math.cos(6 * z - phase);
		return [
			x * swell + 0.42 * y ** 3 - 0.24 * x * x,
			y * (1 + 0.15 * Math.sin(phase + 7 * z + 2 * y)),
			z * swell + 0.18 * Math.sin(x * 3 + phase + y * 2) * y,
		];
	});
	return paint;
}

/** A swipe across the mixing area, low and curved, with ridges left by
 * bundles of hairs. Each strip meets the wood at both ends. */
function smear(phase: number) {
	const paint = solid();
	const bend = 0.48 * Math.cos(phase);
	const rows = Array.from({ length: 19 }, (_, i) => {
		const z = i / 9 - 1;
		const grain = Math.sin(phase + 2.4 * i) * Math.cos(i * 0.63);
		const ridge = (1 - Math.abs(z) ** 6) * (0.78 + 0.32 * grain);
		return Array.from({ length: 9 }, (_, k): V => {
			const t = k / 8;
			const x = (2 * t - 1) * (1 - 0.27 * z * z + 0.11 * grain) + z * 0.27;
			return [
				x,
				ridge * Math.sin(Math.PI * t) ** 0.48 * (1.3 - 0.68 * t),
				z * (1 - 0.46 * t) + bend * (x * x - 0.5),
			];
		});
	});
	net(paint, rows, 1);
	return paint;
}

export const palette = thing({
	means:
		"An artist's palette with a thumb hole, eight dabs of oil paint and three places for mixing colours",
	values: {
		kind: {
			means: "shape of the board",
			usual: "kidney",
			of: ["kidney", "oval"],
		},
		wide: {
			means: "width from side to side",
			usual: 0.32,
			least: 0.26,
			most: 0.42,
		},
		deep: {
			means: "depth from front to back",
			usual: 0.22,
			least: 0.17,
			most: 0.28,
		},
		thick: {
			means: "thickness of the board",
			usual: 0.006,
			least: 0.004,
			most: 0.012,
		},
		stuff: {
			means: "wood or white porcelain",
			usual: "oak",
			of: [...woods, "porcelain"],
		},
		load: {
			means: "amount of paint on the palette, zero for a bare board",
			usual: 0.78,
			least: 0,
			most: 1,
		},
		paint1: slot("first dab, at the left edge", "white"),
		paint2: slot("second dab clockwise", "yellow"),
		paint3: slot("third dab clockwise", "ochre"),
		paint4: slot("fourth dab clockwise", "red"),
		paint5: slot("fifth dab clockwise", "violet"),
		paint6: slot("sixth dab clockwise", "blue"),
		paint7: slot("seventh dab clockwise", "green"),
		paint8: slot("last dab, near the right edge", "brown"),
		mix1: slot("colour brushed out on the left", "orange"),
		mix2: slot("colour brushed out towards the back", "cyan"),
		mix3: slot("colour brushed out towards the front", "none"),
	},
	make(values, chance) {
		const { kind, wide, deep, thick, stuff, load } = values;
		const w = wide / 2,
			d = deep / 2;
		const board = solid();
		// The near edge curves in to make room for the hand. Preserve the
		// outside dimensions, and keep the thumb hole sized for a real hand.
		const sides = 96;
		const rim = oval(wide, deep, sides)(0);
		const edgePoints = rim.flatMap(({ at: [x, y] }, i): Flat[] => {
			if (kind === "oval" || y >= 0) return [[x, y]];
			// Follow the tighter curve above the wrist more closely.
			const steps = Math.abs(x / w + 0.1) > 0.65 ? [0] : [0, 1 / 3, 2 / 3];
			return steps.map((step): Flat => {
				const a = ((i + step) * 2 * Math.PI) / sides;
				const u = Math.cos(a);
				const inset = 0.43 * Math.exp(-(((u + 0.1) / 0.3) ** 2));
				return [w * u, d * Math.sin(a) * (1 - inset)];
			});
		});
		const front = -Math.min(...edgePoints.map(([, y]) => y));
		const outline = edgePoints.map(([x, y]): Flat => [
			x,
			y < 0 ? (y * d) / front : y,
		]);
		const thumb = oval(0.034, 0.025, 32)(0);
		const hole = thumb.map(({ at: [x, y] }): Flat => [
			-0.52 * w + 0.8 * x - 0.6 * y,
			-0.42 * d + 0.6 * x + 0.8 * y,
		]);
		raised(board, [outline, hole], [0, thick], {
			bevel: 0.0015,
			edges: { steps: 2 },
		});
		bent(board, ([x, y, z]) => [x, z, -y]);
		const parts: Part[] = [{ name: "board", stuff, shape: meshOf(board) }];
		const scale = 0.6 + load * 0.4;
		function add(
			name: (typeof edge)[number] | (typeof middle)[number],
			mixed: boolean,
			x: number,
			z: number,
			angle: number,
		) {
			// Take the same sample even for an empty slot. Changing one colour
			// must not redraw the rest of a palette between shots.
			const phase = chance() * 2 * Math.PI;
			const colour = values[name];
			if (colour === "none" || load === 0) return;
			const paint = mixed ? smear(phase) : dab(phase);
			const rx = (mixed ? 0.204 + 0.024 * Math.cos(phase) : 0.105) * scale;
			const rz = (mixed ? 0.124 + 0.034 * Math.sin(phase) : 0.124) * scale;
			const high =
				(mixed ? 0.0035 : 0.012) *
				Math.sqrt(load) *
				(1 + 0.16 * Math.cos(phase));
			const c = Math.cos(angle),
				s = Math.sin(angle);
			bent(paint, ([u, v, t]) => [
				w * (x + rx * u * c - rz * t * s),
				thick + high * v,
				d * (z + rx * u * s + rz * t * c),
			]);
			parts.push({ name, stuff: pigments[colour], shape: meshOf(paint) });
		}
		edge.forEach((name, i) => {
			const angle = ((i * 32 - 180) * Math.PI) / 180;
			add(
				name,
				false,
				0.79 * Math.cos(angle),
				0.76 * Math.sin(angle),
				angle + chance() - 0.5,
			);
		});
		add(middle[0], true, -0.32, -0.08, -0.78);
		add(middle[1], true, 0.14, -0.23, -0.21);
		add(middle[2], true, 0.07, 0.21, 0.53);
		return {
			parts,
			grips: {
				one: {
					palm: [-0.52 * w, 0, 0.72 * d],
					into: [0, 1, 0],
					along: [0, 0, -1],
					about: thick,
				},
			},
			uses: { show: { at: [0, thick, 0] } },
		};
	},
});
