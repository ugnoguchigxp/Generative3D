/** Sections of the household's vessels, in millimetres from the axis and above the ground.
 * The same rows go to Blender for the editable originals (scripts/household/make.ts).
 */
import {
	curve,
	meshOf,
	rounds,
	solid,
	spun,
	type Row,
} from "../../algorithms/solid";
import { stuffNumber, type StuffName } from "./kinds";
import type { Thing } from "./pile";

type Profile = {
	name: string;
	sides: number;
	pieces: readonly (readonly [rows: readonly Row[], stuff: StuffName])[];
};
/** An interpolated section can just miss the lowest point. Set it down before it is enlarged. */
function grounded(rows: Row[]): Row[] {
	const low = Math.min(...rows.map((row) => row[1]));
	return rows.map(([out, up, x, y]) => [out, up - low, x, y]);
}
function one(
	name: string,
	sides: number,
	stuff: StuffName,
	rows: Row[],
): Profile {
	return { name, sides, pieces: [[grounded(rows), stuff]] };
}

/** The kitchen on a stage needs only these six. */
export const kitchenVessels = {
	K17_rice_bowl: () =>
		one(
			"bowl",
			44,
			"porcelain",
			curve(
				[
					[0, 5.4],
					[18.6, 5.2],
					[20.4, 0.9],
					[22, 0],
					[23.8, 0.7],
					[25, 6.2],
					[34, 11],
					[46, 21],
					[54, 36],
					[58, 53],
					[59, 60.8],
					[58, 62],
					[56.7, 60.8],
					[55.4, 52],
					[51, 36],
					[43, 23.4],
					[30, 14.6],
					[14, 11.2],
					[0, 10.6],
				],
				30,
				0.2,
			),
		),
	K18_plate: () =>
		one(
			"plate",
			56,
			"porcelain",
			curve(
				[
					[0, 3.2],
					[69, 3.2],
					[72, 0.6],
					[75, 0],
					[77.6, 0.8],
					[80.5, 4.2],
					[92, 8.6],
					[104, 14],
					[115, 19],
					[119.6, 21],
					[119, 22.4],
					[115.4, 21.8],
					[104, 17.4],
					[93, 12.2],
					[84, 8.4],
					[72, 7.4],
					[0, 7.2],
				],
				23,
			),
		),
	/** Bare wood under the foot, black lacquer outside and red within. */
	K19_soup_bowl(): Profile {
		const rows = grounded(
			curve(
				[
					[0, 5],
					[19, 5],
					[22.4, 4],
					[23.4, 0.8],
					[25.4, 0],
					[27.4, 1],
					[27.6, 8.4],
					[36, 13],
					[48, 24],
					[54.5, 40],
					[56, 58],
					[55.8, 65],
					[54.9, 66],
					[53.8, 65],
					[53.2, 56],
					[51.4, 40],
					[45, 26.6],
					[33, 16.6],
					[16, 12.4],
					[0, 12],
				],
				29,
				0.2,
			),
		);
		const foot = rows.findIndex(([r]) => r >= 22.6) - 1;
		const rim = rows.reduce(
			(highest, row, i) => (row[1] > rows[highest]![1] ? i : highest),
			0,
		);
		return {
			name: "bowl",
			sides: 44,
			pieces: [
				[rows.slice(0, foot + 1), "beech-end"],
				[rows.slice(foot, rim + 1), "lacquer"],
				[rows.slice(rim), "lacquer-red"],
			],
		};
	},
	K20_glass: () =>
		one(
			"glass",
			32,
			"glass",
			curve(
				[
					[0, 1.4],
					[21, 1.4],
					[24.4, 0],
					[26.8, 0],
					[28.6, 2.6],
					[29.6, 20],
					[33.4, 88],
					[33.2, 89.8],
					[32.3, 90],
					[31.6, 88.6],
					[28.2, 22],
					[27.2, 12.6],
					[24, 9],
					[17, 8.2],
					[0, 8],
				],
				20,
				0.06,
			),
		),
	K26_tea_cup: () =>
		one(
			"cup",
			40,
			"glaze",
			curve(
				[
					[0, 5],
					[19, 5],
					[20, 0],
					[23, 0],
					[24, 5],
					[34, 13],
					[37.6, 34],
					[38.4, 60],
					[39, 80],
					[37.8, 81.4],
					[36.4, 80],
					[35.6, 60],
					[34.6, 36],
					[28, 16],
					[0, 11],
				],
				20,
			),
		),
	K47_utensil_crock: () =>
		one(
			"crock",
			44,
			"stoneware",
			curve(
				[
					[0, 3.6],
					[40, 3.6],
					[43, 0.6],
					[46, 0],
					[49, 1.4],
					[52, 9],
					[59, 34],
					[63, 66],
					[62, 98],
					[56, 120],
					[51.4, 129],
					[52.4, 138],
					[57, 145],
					[58.4, 149.6],
					[56.4, 152],
					[52, 150],
					[46.4, 141],
					[44, 130],
					[49, 118],
					[55.4, 98],
					[56.6, 66],
					[52, 34],
					[42, 16],
					[28, 11],
					[0, 10.4],
				],
				28,
				0.16,
			),
		),
};

export const otherVessels = {
	D18_small_dish: () =>
		one(
			"dish",
			48,
			"stoneware",
			curve(
				[
					[0, 3.4],
					[32, 3.4],
					[34.6, 0.7],
					[37, 0],
					[39.4, 0.8],
					[41, 4.6],
					[52, 9.8],
					[64, 16.8],
					[72, 22.8],
					[74.9, 25.4],
					[74, 27],
					[71, 26],
					[60, 18.4],
					[46, 12.4],
					[28, 9.4],
					[0, 8.8],
				],
				21,
			),
		),
	D25_flower_pot: () =>
		one(
			"pot",
			44,
			"terracotta",
			rounds(
				[
					[7, 11],
					[7, 0, 1.4],
					[48, 0, 3],
					[62.5, 107],
					[70.6, 107, 1.6],
					[75, 139, 2.6],
					[68.4, 140, 2.4],
					[65, 109, 6],
					[57, 104, 6],
					[44, 11, 5],
					[7, 11, 1.6],
					[7, 5],
				],
				2,
			),
		),
	D26_pot_saucer: () =>
		one(
			"saucer",
			44,
			"terracotta",
			rounds(
				[
					[0, 0],
					[55, 0, 2.6],
					[62, 14.6, 1],
					[66, 16.2, 1.4],
					[70, 27, 2.2],
					[65, 27.4, 2.2],
					[57.8, 8.6, 2.6],
					[45, 8.6, 1.2],
					[43.4, 6, 1.2],
					[0, 6],
				],
				2,
			),
		),
	E10_umbrella_stand: () =>
		one(
			"stand",
			48,
			"stoneware",
			curve(
				[
					[0, 5],
					[90, 5],
					[94, 0.8],
					[98, 0],
					[102, 1.6],
					[104, 9],
					[106, 66],
					[105.6, 122],
					[103.6, 130],
					[98.4, 133],
					[96, 138],
					[91, 270],
					[85.6, 408],
					[84.4, 417],
					[81, 420],
					[77.6, 416],
					[77.8, 400],
					[82, 270],
					[88, 140],
					[92, 66],
					[90, 22],
					[82, 13],
					[0, 12],
				],
				30,
				0.2,
			),
		),
	E19_bud_vase: () =>
		one(
			"vase",
			36,
			"glass",
			curve(
				[
					[0, 2.2],
					[13, 1.8],
					[17, 0],
					[20.4, 0.8],
					[33, 8.6],
					[43.4, 26],
					[46, 43],
					[41.8, 61],
					[29, 77],
					[16, 87],
					[11.8, 95],
					[11.6, 106],
					[15.4, 116],
					[16.4, 118.4],
					[15, 119.2],
					[13, 116.4],
					[9.8, 106],
					[10, 95],
					[14, 85.6],
					[27, 75],
					[39.2, 60],
					[43.2, 43],
					[40.6, 27.4],
					[31, 13],
					[17, 7.6],
					[0, 7],
				],
				28,
			),
		),
	K31_mixing_bowl: () =>
		one(
			"bowl",
			52,
			"steel",
			curve(
				[
					[0, 0],
					[40, 0],
					[45, 0.8],
					[64, 8.4],
					[84, 28],
					[94.6, 58],
					[96.8, 92],
					[97.6, 96.2],
					[100, 97],
					[101.4, 99.4],
					[100.2, 101.8],
					[97.6, 102],
					[95.9, 99],
					[95.4, 90],
					[93.4, 58],
					[83, 28.8],
					[63, 9.6],
					[44, 2],
					[39, 1.2],
					[0, 1.2],
				],
				30,
			),
		),
	S09_pencil_pot: () =>
		one(
			"pot",
			40,
			"beech-up",
			rounds(
				[
					[0, 1.2],
					[31, 1.2],
					[32.4, 0, 0.8],
					[39, 0, 2.4],
					[39, 100, 1.8],
					[34.5, 100, 1.8],
					[34.5, 7, 4],
					[0, 7],
				],
				2,
			),
		),
};

/** Turn each section once. Positions are metres, the coordinates of the glaze and grain stay in millimetres.
 * A large vessel and a small one can share the same parts: scale the placement in the pile.
 */
export function vesselOf({ name, sides, pieces }: Profile): Thing {
	const parts = pieces.map(([rows, kind]) => {
		const shape = solid();
		spun(shape, rows, sides);
		const { position: on, normal, index } = meshOf(shape);
		return {
			names: [name],
			stuff: stuffNumber[kind],
			position: on.map((v) => v / 1000),
			normal,
			on,
			index,
		};
	});
	return { parts, marks: {} };
}

/** Millimetres by which a section may be off where it is seen from a step away. */
const OFF = 0.6;
/** The same vessel with fewer sides, and only those rows that its section needs: for one of many on a shelf or a table. */
export function plainer({ name, sides, pieces }: Profile): Profile {
	const needed = (rows: readonly Row[]): Row[] => {
		const kept = new Set([0, rows.length - 1]);
		const split = (from: number, to: number) => {
			const [[x, y], [u, v]] = [rows[from]!, rows[to]!];
			const long = Math.hypot(u - x, v - y) || 1;
			let most = { off: OFF, at: 0 };
			for (let i = from + 1; i < to; i++) {
				const [a, b] = rows[i]!;
				const off =
					long === 1 && u === x && v === y
						? Math.hypot(a - x, b - y)
						: Math.abs((u - x) * (b - y) - (v - y) * (a - x)) / long;
				if (off > most.off) most = { off, at: i };
			}
			if (!most.at) return;
			kept.add(most.at);
			split(from, most.at);
			split(most.at, to);
		};
		split(0, rows.length - 1);
		return rows.filter((_, i) => kept.has(i));
	};
	return {
		name,
		sides: Math.max(14, Math.round(sides * 0.45)),
		pieces: pieces.map(([rows, stuff]) => [needed(rows), stuff] as const),
	};
}

/** Select the models to use before interpolating any of their sections. */
export function vesselsOf<Name extends string>(
	profiles: Record<Name, () => Profile>,
) {
	return Object.fromEntries(
		(Object.keys(profiles) as Name[]).map((name) => [
			name,
			() => vesselOf(profiles[name]()),
		]),
	) as Record<Name, () => Thing>;
}
