import { woodenRib } from "../boat/small";
import {
	bar,
	frame,
	point,
	quad,
	turned,
	within,
	type Frame,
	type Of,
} from "../house/pieces";
import type { V } from "../vector";
import { oak, iron, stone, tools, type Drawing } from "./details";
import type { Site } from "./index";

// Frame centred on the bridge. The walking route is always on the near bank.
export function canalOf(site: Site) {
	if (site.region !== "amsterdam" || site.district !== "edge") return;
	const length = site.to - site.from;
	return {
		middle: 9.5 * site.open,
		half: 5,
		start: 5,
		end: length - 5,
		surface: -0.86,
	};
}

export function quay(
	draw: Drawing,
	canal: NonNullable<ReturnType<typeof canalOf>>,
) {
	const out = draw.shape;
	const { middle, half, start, end } = canal;
	const length = end - start;
	const f = frame([(start + end) / 2, 0, middle]);
	const brick: Of = { stuff: "brick", tint: [0.46, 0.29, 0.22] };
	const { box } = tools(out, f);
	for (const side of [-1, 1]) {
		// Brick retaining walls and a stone coping. Leave a gap at the stairs.
		box(side * (length / 2 + 0.12), -1.1, half, 0.28, 1.12, 2 * half, brick);
		box(0, -1.12, side * (half + 0.12) + 0.14, length, 1.12, 0.28, brick);
		for (const end of [-1, 1]) {
			const span = length / 2 - 1.62;
			box(
				end * (1.62 + span / 2),
				-0.04,
				side * half + 0.22,
				span,
				0.16,
				0.44,
				stone,
			);
			const n = Math.max(1, Math.ceil(span / 2.55));
			const post = (i: number, drop: number): V => [
				end * (1.84 + (i * (span - 0.46)) / n),
				0.79 - drop,
				side * half,
			];
			if (n >= 5 && end === side * Math.sign(middle)) {
				const centre = Math.floor(n / 2);
				const at = post(centre, 0);
				const skiff = within(f, [
					at[0],
					canal.surface - 0.31,
					side * (half - 1.39),
				]);
				mooredBoat(draw, skiff, end < 0);
				for (const sign of [-1, 1]) {
					const mooring = post(centre + sign, 0.49);
					bar(
						out,
						f,
						[
							at[0] + sign * end * 2.42,
							canal.surface + 0.64,
							at[2] - side * 0.92,
						],
						mooring,
						0.038,
						0.034,
						oak,
					);
				}
			}
			for (let j = 0; j <= n; j++) {
				const [x, , z] = post(j, 0);
				turned(
					out,
					f,
					[x, 0.12, z],
					[
						[0.111, 0],
						[0.076, 0.13],
						[0.051, 0.6],
						[0.089, 0.68],
						[0.052, 0.75],
						[0, 0.77],
					],
					iron,
					8,
				);
				if (!j) continue;
				for (let k = 0; k < 5; k++) {
					const link = (t: number) => post(j - 1 + t, 0.78 * t * (1 - t));
					bar(out, f, link(k / 5), link((k + 1) / 5), 0.026, 0.026, iron);
				}
			}
		}
	}
	const bridge = within(f, [0, 0, 0], Math.PI / 2);
	const deck = tools(out, bridge);
	deck.box(0, -1.12, 1.51, 0.66, 1.62, 3.02, brick);
	deck.box(0, 0.48, 1.58, 2 * half + 0.35, 0.14, 3.16, stone);
	for (const side of [-1, 1]) {
		const span = half - 0.33;
		deck.arch(side * (0.33 + span / 2), -0.54, 1.5, span, 0.91, 3, brick);
		for (let j = 0; j < 4; j++)
			deck.box(
				side * (half + 0.38 + j * 0.4),
				-0.09,
				1.56,
				0.41,
				0.71 - j * 0.155,
				3.12,
				stone,
			);
		deck.rail(0, 0.62, side * 1.46, 2 * half + 0.36, 0.91);
		for (const end of [-1, 1]) {
			const x = end * (half + 0.18);
			bar(
				out,
				bridge,
				[x, 1.5, side * 1.43],
				[x + end * 1.6, 0.88, side * 1.43],
				0.076,
				0.087,
				iron,
			);
			for (let j = 1; j <= 4; j++)
				deck.box(
					x + end * (0.4 * j - 0.17),
					0.62 - (j - 1) * 0.155,
					side * 1.43 + 0.026,
					0.052,
					0.82,
					0.052,
					iron,
				);
		}
	}
}

// The keel is below the canal surface. The common wooden boat section
// gives both the strakes and the actual width available for each thwart.
function mooredBoat(draw: Drawing, f: Frame, loaded: boolean) {
	const g = draw.shape;
	const { box } = tools(g, f);
	const beam = 1.128,
		length = 3.54;
	const rib = (t: number, a: number, sign: number): V => {
		const { aside, up } = woodenRib(beam, t, a, sign);
		return [length * t, up, aside];
	};
	const green: Of = {
		stuff: "old-paint",
		tint: [0.097, 0.262, 0.233],
		seed: 37,
	};
	const trim: Of = { stuff: "old-wood", tint: [0.589, 0.373, 0.185], seed: 47 };
	for (const side of [-1, 1]) {
		for (let j = -10; j < 10; j++) {
			const a = j / 10,
				b = (j + 1) / 10;
			for (let k = 0; k < 5; k++) {
				const lo = k / 5,
					hi = (k + 1) / 5;
				quad(
					g,
					f,
					[
						rib(a, lo, side),
						rib(b, lo, side),
						rib(b, hi, side),
						rib(a, hi, side),
					],
					k === 4 ? green : oak,
				);
			}
			bar(g, f, rib(a, 1, side), rib(b, 1, side), 0.116, 0.093, trim);
			bar(g, f, rib(a, 0.82, side), rib(b, 0.82, side), 0.038, 0.064, trim);
		}
		const tip = rib(side, 1, 0);
		box(tip[0], 0.08, 0.074, 0.114, tip[1], 0.148, oak);
		const thwart = rib(side * 0.684, 0.891, 1);
		box(
			thwart[0],
			thwart[1] - 0.066,
			thwart[2],
			0.327,
			0.074,
			2 * thwart[2],
			trim,
		);
	}
	box(0, 0.38, 0.69, 3.945, 0.084, 1.38, { ...trim, stuff: "planks" });
	for (const x of [-1.5, -0.5, 0.5, 1.5])
		box(x, 0.451, 0.681, 0.074, 0.061, 1.36, oak);
	if (loaded) {
		for (const x of [-1.01, -0.04, 0.96])
			for (const d of [-1, 1])
				draw.fittings.push({
					at: point(f, [x, 0.464, d * 0.337]),
					name: "cask",
					turn: x + d,
				});
		for (const x of [-0.57, 0.39])
			box(x, 0.462, 0.56, 0.27, 0.82, 1.123, {
				stuff: "old-boards",
				tint: trim.tint,
			});
	} else {
		for (const x of [-0.83, 0.83])
			box(x, 0.699, 1.056, 0.325, 0.073, 2.112, trim);
		for (const s of [-1, 1])
			bar(
				g,
				f,
				[-1.41, 0.825, s * 0.69],
				[1.489, 0.825, s * 0.242],
				0.064,
				0.062,
				oak,
			);
	}
}
