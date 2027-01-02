import { flat, sheetOf, type Surface, type Plan, type Laid } from "../floors";
import type { Rgb } from "../house/pieces";

// One quadrant of the pebble inlay. Black and ochre tesserae trace a palmette and a key border.
function mosaic(w: number, d: number): Plan {
	const nx = Math.round(w / 0.085),
		nz = Math.round(d / 0.085);
	const cell: [number, number] = [w / 2 / nx, d / 2 / nz];
	const cells = new Uint8Array(nx * nz);
	for (let j = 0; j < nz; j++)
		for (let i = 0; i < nx; i++) {
			const x = (i + 0.5) * cell[0],
				z = (j + 0.5) * cell[1];
			const edge = Math.min(nx - i, nz - j);
			const along = edge === nx - i ? j : i;
			const r = Math.hypot(x, z),
				a = Math.atan2(z, x);
			const petal = Math.pow(Math.abs(Math.cos(a * 6)), 0.58);
			let c = 0;
			if (edge <= 2 || edge === 11 || edge === 14) c = 1;
			else if (edge <= 10) {
				const k = along % 10;
				const step = k < 2 ? 5 : k < 5 ? 8 : k < 7 ? 6 : 4;
				c =
					edge === step ||
					((k === 2 || k === 7) && edge >= 4 && edge <= 8) ||
					(k === 5 && edge > 6 && edge <= 8)
						? 1
						: 3;
			} else if (edge === 12 || edge === 13) c = 2;
			else if (r < 1.21) {
				c =
					r > 1.11 || r < 0.19
						? 1
						: r > 1.04
							? 2
							: r > 0.98
								? 1
								: r < 0.26 + 0.69 * petal
									? Math.cos(a * 6) > 0
										? 2
										: 4
									: 3;
			}
			cells[j * nx + i] = c;
		}
	return { nx, nz, cell, cells };
}
const stone: Rgb = [0.758, 0.677, 0.554],
	light: Rgb = [0.856, 0.778, 0.644],
	dark: Rgb = [0.412, 0.341, 0.271];
const paving = {
	street: {
		by: "points",
		unit: [0.42, 0.34],
		loose: 0.71,
		rounded: 0.1,
		joint: 0.011,
		deep: 0.016,
		bevel: 0.028,
		tilts: 0.077,
		varies: 0.21,
	},
	agora: {
		by: "mixed",
		unit: [0.32, 0.32],
		joint: 0.011,
		deep: 0.013,
		bevel: 0.027,
		tilts: 0.029,
		varies: 0.162,
	},
	portico: {
		by: "bricks",
		unit: [0.41, 0.46],
		joint: 0.006,
		deep: 0.005,
		bevel: 0.014,
		varies: 0.114,
	},
	clay: {
		by: "rows",
		unit: [0.312, 0.312],
		joint: 0.009,
		deep: 0.006,
		bevel: 0.011,
		varies: 0.17,
	},
	mosaic: {
		by: "rows",
		unit: [0.042, 0.042],
		joint: 0.002,
		deep: 0.0013,
		bevel: 0.003,
		varies: 0.24,
	},
} as const satisfies Record<string, Laid>;
type Finish = keyof typeof paving;
const colours: Record<Finish, readonly Rgb[]> = {
	street: [[0.66, 0.592, 0.5]],
	agora: [stone],
	portico: [light],
	clay: [[0.712, 0.44, 0.297]],
	mosaic: [
		light,
		[0.27, 0.248, 0.216],
		[0.64, 0.276, 0.17],
		[0.91, 0.844, 0.697],
		[0.313, 0.434, 0.422],
	],
};
export function pavement(
	kind: Finish,
	x: number,
	y: number,
	z: number,
	w: number,
	d: number,
	thick = 0.06,
) {
	const plan = kind === "mosaic" ? mosaic(w, d) : undefined;
	const palette = colours[kind];
	const skin: Surface = {
		size: [w, d],
		corner: 0,
		laid: plan ? { ...paving.mosaic, unit: plan.cell } : paving[kind],
		plan,
		rough: kind === "portico" ? 0.72 : 0.83,
		pores: kind === "street" ? 0.68 : 0.48,
		worn: kind === "street" ? 0.58 : 0.24,
		grain:
			kind === "mosaic"
				? undefined
				: {
						long: kind === "clay" ? 0.047 : 0.073,
						wide: 0.022,
						shows: kind === "street" ? 0.31 : 0.19,
						high: kind === "street" ? 0.0028 : 0.0013,
					},
		mottle: {
			wide: kind === "mosaic" ? 0.056 : 0.16,
			high: 0.0035,
			shows: kind === "street" ? 0.3 : 0.19,
		},
	};
	return {
		kind,
		x: x + w / 2,
		y,
		z: z + d / 2,
		skin,
		colours: Array.from({ length: 8 }, (_, i) =>
			i === 7 ? dark : (palette[i] ?? palette[0]!),
		),
		mesh: sheetOf({ line: flat(d), half: () => w / 2, thick, off: -thick }),
	};
}
