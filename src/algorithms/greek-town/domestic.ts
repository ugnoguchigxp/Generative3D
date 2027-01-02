import {
	bar,
	turned,
	within,
	type Built,
	type Frame,
	type Of,
} from "../house/pieces";
import { brass, dark, wood } from "./build";
import {
	coil,
	cord,
	dishes,
	fabric,
	flax,
	indigo,
	jar,
	lamp,
	line,
	madder,
	ochre,
	potHerbs,
	tub,
} from "./craft";
import { face } from "./ornament";

export type Household =
	"herbs" | "stores" | "drying" | "workbench" | "loom" | "shelf";

export function household(shape: Built, f: Frame, piece: Household, trim: Of) {
	const { block, disc } = face(shape, f);
	const dye = trim.tint[0] < 0.4 ? indigo : madder;
	if (piece === "herbs") {
		potHerbs(shape, within(f, [-0.372, 0, 0]));
		block(wood, -0.076, 0.323, -0.214, 0.726, 0.062, 0.422);
		for (const x of [-0.011, 0.49])
			block(dark, x, 0, -0.155, 0.072, 0.323, 0.313);
		potHerbs(shape, within(f, [0.175, 0.385, 0], 0.8));
		dishes(shape, within(f, [0.504, 0.385, 0.054]), 2, 0.121, ochre);
	} else if (piece === "stores") {
		jar(shape, within(f, [-0.201, 0, 0.042], 0.565), 0.868, 0, true);
		tub(shape, within(f, [0.438, 0, 0.026], -0.42));
	} else if (piece === "shelf") {
		for (const x of [-0.746, 0.746]) {
			block(dark, x - 0.052, 0, 0, 0.104, 1.774, 0.139);
			bar(shape, f, [x, 0.478, 0.084], [x, 0.848, 0.458], 0.069, 0.081, wood);
			disc(brass, x, 1.581, 0.136, 0.038, 0.016);
		}
		block(wood, -0.924, 0.841, 0.034, 1.848, 0.077, 0.451);
		block(wood, -0.873, 1.691, 0.06, 1.746, 0.077, 0.084);
		for (let j = 0; j < 2; j++)
			potHerbs(shape, within(f, [-0.416 + 0.507 * j, 0.918, 0.246], j * 2));
		jar(shape, within(f, [0.548, 0.918, 0.294], -0.53), 0.395, 1);
		tub(shape, within(f, [-0.441, 0, 0.283], 0.24));
		coil(shape, within(f, [0.376, 0, 0.264]), 0.2);
	} else if (piece === "drying") {
		const span = 1.522;
		const rope = (x: number) => 2.503 - 0.154 * (1 - (x * x) / (span * span));
		for (const s of [-1, 1]) {
			const x = s * span;
			block(wood, x - 0.045, 2.44, 0, 0.09, 0.102, 0.615);
			bar(shape, f, [x, 2.163, 0], [x, 2.46, 0.426], 0.066, 0.057, wood);
			disc(brass, x, 2.49, 0.615, 0.035, 0.015);
		}
		line(
			shape,
			f,
			Array.from({ length: 25 }, (_, i) => {
				const x = span * (i / 12 - 1);
				return [x, rope(x), 0.528];
			}),
			cord,
			0.019,
		);
		for (const [i, mid] of [-0.866, 0.013, 0.916].entries()) {
			const w = [0.975, 0.572, 0.845][i]!,
				height = [1.21, 0.764, 1.013][i]!;
			const shade = [dye, flax, trim.tint[0] < 0.4 ? flax : indigo][i]!;
			fabric(shape, f, shade, i === 1 ? 3 : i + 1, (u, v) => {
				const x = mid + (u - 0.5) * w;
				return [
					x,
					rope(x) + 0.011 - (1 - v) * (height + 0.028 * Math.sin(13 * u)),
					0.528 +
						(0.062 * Math.sin(17 * u + 0.8 * v) + 0.035 * Math.cos(9 * u)) *
							(1 - v),
				];
			});
			for (const x of [mid - w * 0.38, mid + w * 0.38])
				block(wood, x - 0.022, rope(x) - 0.074, 0.499, 0.044, 0.116, 0.063);
		}
	} else if (piece === "workbench") {
		dishes(shape, within(f, [1.254, 0.55, 0.208]), 4, 0.161);
		lamp(shape, within(f, [1.711, 0.55, 0.204], -0.382));
		jar(shape, within(f, [2.116, 0.55, 0.237]), 0.392, 2);
		coil(shape, within(f, [1.461, 0.007, 0.232]), 0.191);
		tub(shape, within(f, [0.73, 0.007, 0.821]));
		potHerbs(shape, within(f, [2.728, 0.007, 0.196], 0.17));
	} else {
		// A warp weighted loom. The vertical threads terminate in pairs on clay weights.
		for (const x of [-0.684, 0.684]) {
			bar(shape, f, [x, 0, 0.359], [x, 2.342, 0], 0.084, 0.092, wood);
			bar(shape, f, [x, 0.009, -0.041], [x, 0.947, 0.21], 0.066, 0.072, dark);
		}
		block(wood, -0.83, 2.102, -0.027, 1.66, 0.13, 0.149);
		block(dark, -0.795, 0.82, 0.166, 1.59, 0.072, 0.109);
		fabric(
			shape,
			f,
			dye,
			1,
			(u, v) => [(u - 0.5) * 1.257, 1.042 + v * 1.073, 0.241 - v * 0.163],
			12,
			2,
		);
		for (let i = 0; i < 18; i++) {
			const x = (i - 8.5) * 0.069;
			for (const s of [-1, 1])
				line(
					shape,
					f,
					[
						[x + 0.022 * s, 1.049, 0.234],
						[x, 0.366, 0.257],
					],
					flax,
					0.008,
				);
			turned(
				shape,
				f,
				[x, 0.196, 0.257],
				[
					[0.022, 0],
					[0.032, 0.038],
					[0.024, 0.143],
					[0.005, 0.178],
				],
				ochre,
				8,
			);
		}
	}
}
