/** Headwear of the Three Kingdoms. Everything is in metres on the wearer's own head. */
import { add, dirOf, type P, type Skull } from "../hair-head";
import type { Solids } from "../hair-mesh";
import type { Shape } from "../hat-shapes";

/** Two lengths of cloth tied behind, falling clear of the nape. */
function tails(all: Solids, skull: Skull) {
	for (const side of [-1, 1]) {
		const from = skull.at(dirOf(93, side * 153), 0.013);
		const path = Array.from({ length: 10 }, (_, i) => {
			const t = i / 9;
			const point = add(
				from,
				[side * 0.043 * t, -0.245 * t, -0.024 * Math.sin(t * 4)],
				skull.big,
			);
			return skull.clear(point, false, 0.016);
		});
		all.lock(path, { wide: 0.034, thick: 0.006, full: 14, line: 1, strip: 3 });
	}
}

/** The tilted tablet of the ceremonial crown. Thread the beads before and behind the head. */
function tablet(all: Solids, skull: Skull, top: P) {
	const at = (x: number, y: number, z: number) =>
		add(top, [x, y - z * 0.095, z], skull.big);
	const corners = [
		[-1, -1],
		[-1, 1],
		[1, 1],
		[1, -1],
	] as const;
	const points = [0.008, -0.006].flatMap((height) =>
		corners.map(([x, z]) => at(x * 0.095, height, z * 0.166)),
	);
	const faces = [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6];
	for (let i = 0; i < 4; i++) {
		const j = (i + 1) % 4;
		faces.push(i, i + 4, j, j, i + 4, j + 4);
	}
	all.plain(
		points,
		faces,
		points.flatMap(() => [0.207, 0.4]),
		points.map(() => 1),
	);
	for (const side of [-1, 1]) {
		const z = side * 0.157;
		all.lock(
			[-0.097, 0, 0.097].map((x) => at(x, -0.003, z)),
			{
				wide: 0.009,
				thick: 0.009,
				root: 1,
				full: 20,
				strip: 1,
			},
		);
		for (let i = -5.5; i <= 5.5; i++) {
			const path = Array.from({ length: 17 }, (_, j) =>
				at(i * 0.015, -0.005 - j * 0.006, z),
			);
			all.lock(path, {
				wide: 0.0048,
				thick: 0.0048,
				root: 1,
				full: 20,
				knots: 0.6,
				strip: 1,
				line: 0.2,
			});
		}
	}
}

/** Pins pass through the bound hair and project a little on each side. */
function hairpin(all: Solids, skull: Skull, top: P) {
	all.lock(
		[-0.137, -0.124, 0, 0.124, 0.145].map((x) =>
			add(top, [x, -0.042, 0], skull.big),
		),
		{
			wide: 0.012,
			thick: 0.012,
			root: 1,
			full: 12,
			strip: 1,
		},
	);
}

/** The pair of pheasant feathers rises from the brow and sweeps back behind the helmet. */
function pheasants(all: Solids, skull: Skull, top: P) {
	for (const side of [-1, 1]) {
		const plume = Array.from({ length: 37 }, (_, i) => {
			const t = i / 36;
			return add(
				top,
				[
					side * (0.036 + 0.16 * t),
					-0.033 + 0.327 * Math.sin(t * Math.PI) - 0.102 * t,
					0.079 - 0.48 * t * t - 0.058 * Math.max(0, 1 - 6 * t),
				],
				skull.big,
			);
		});
		all.lock(plume, {
			wide: 0.023,
			thick: 0.013,
			full: 3,
			root: 0.7,
			strip: 0,
		});
		for (let i = 2; i < 32; i += 3)
			all.lock(plume.slice(i, i + 3), {
				wide: 0.024,
				thick: 0.014,
				full: 6,
				root: 1,
				strip: 1,
				line: 0.1,
			});
	}
}

const helmet: Shape = {
	label: "漢の兜",
	weave: "bronze",
	sits: [64, 86, 104],
	crown: [
		[0.018, 1.07],
		[0.057, 1.05],
		[0.09, 0.94],
		[0.117, 0.68],
		[0.137, 0.3],
		[0.14, 0],
	],
	ribbon: 0.018,
	ribs: true,
	button: true,
	brim: { wide: [0.014, 0.025, 0.038], fall: [0.5, 0.9, 1.1] },
};

export const hanHats = {
	guanJin: {
		label: "孔明の綸巾",
		weave: "felt",
		sits: [65, 78, 100],
		crown: [
			[0.019, 1.06],
			[0.05, 1.08],
			[0.09, 1.04],
			[0.133, 0.97],
			[0.153, 0.88],
			[0.155, 0.61],
			[0.15, 0.28],
			[0.145, 0],
		],
		corners: [0.12, 0.017],
		lean: 0.03,
		even: true,
		ribbon: 0.019,
		finish(all, skull, top) {
			// Deep, rounded folds of the headcloth, rising in ribs over the brow.
			for (let i = -2; i <= 2; i++) {
				const x = i * 0.031;
				const h = 0.012 - Math.abs(i) * 0.005;
				const path = [
					skull.at(dirOf(62, i * 19), 0.013),
					skull.at(dirOf(47, i * 20), 0.038),
					add(top, [x, h - 0.03, 0.124 - 0.006 * Math.abs(i)], skull.big),
					add(top, [x, h + 0.006, 0.092], skull.big),
					add(top, [x, h + 0.021, 0.035], skull.big),
					add(top, [x, h + 0.013, -0.052], skull.big),
					add(top, [x, h - 0.017, -0.085], skull.big),
				];
				all.lock(path, {
					wide: 0.036,
					thick: 0.025,
					root: 0.65,
					full: 8,
					strip: 3,
					line: 0.6,
				});
			}
			tails(all, skull);
		},
	},
	mianGuan: {
		label: "帝王の冕冠",
		weave: "uniform",
		sits: [61, 74, 87],
		crown: [
			[0.025, 1.01],
			[0.073, 0.91],
			[0.134, 0.72],
			[0.151, 0.66],
			[0.152, 0],
		],
		ribbon: 0.025,
		even: true,
		sign: true,
		finish: tablet,
	},
	warScarf: {
		label: "武将の頭巾",
		weave: "felt",
		sits: [64, 79, 99],
		crown: [
			[0.029, 1.035],
			[0.046, 1.05],
			[0.072, 0.98],
			[0.103, 0.82],
			[0.119, 0.56],
			[0.123, 0.25],
			[0.122, 0],
		],
		ribbon: 0.029,
		sign: true,
		lean: 0.048,
		finish: tails,
	},
	hanCap: {
		label: "漢の文官の冠",
		weave: "uniform",
		sits: [60, 73, 87],
		crown: [
			[0.02, 1.01],
			[0.063, 0.96],
			[0.084, 0.74],
			[0.143, 0.56],
			[0.151, 0.49],
			[0.151, 0],
		],
		ribbon: 0.02,
		lean: 0.016,
		rise: 0.055,
		corners: [0.13, 0.004],
	},
	travelCap: {
		label: "旅装の小冠",
		weave: "felt",
		sits: [60, 75, 91],
		crown: [
			[0.018, 1.03],
			[0.064, 0.9],
			[0.087, 0.64],
			[0.093, 0.47],
			[0.129, 0.4],
			[0.132, 0],
		],
		ribbon: 0.023,
		lean: 0.016,
		finish: hairpin,
	},
	beamCrown: {
		label: "丞相の梁冠",
		weave: "uniform",
		sits: [61, 74, 89],
		crown: [
			[0.025, 1.05],
			[0.06, 0.97],
			[0.11, 0.79],
			[0.142, 0.63],
			[0.143, 0],
		],
		ribbon: 0.025,
		rise: 0.069,
		lean: 0.012,
		corners: [0.07, 0.004],
		sign: true,
		finish(all, skull, top) {
			hairpin(all, skull, top);
			for (let i = -2; i <= 2; i++) {
				const x = i * 0.027;
				all.lock(
					[
						skull.at(dirOf(50, i * 18), 0.024),
						add(top, [x, 0.009, 0.092], skull.big),
						add(top, [x, 0.047, 0.081], skull.big),
						add(top, [x, 0.051, 0.04], skull.big),
						add(top, [x, 0.018, -0.044], skull.big),
						add(top, [x, -0.048, -0.047], skull.big),
					],
					{ wide: 0.012, thick: 0.012, root: 1, full: 8, strip: 1 },
				);
			}
		},
	},
	silkScarf: {
		label: "都督の絹の頭巾",
		weave: "felt",
		sits: [64, 78, 99],
		crown: [
			[0.023, 1.06],
			[0.057, 1.06],
			[0.118, 0.86],
			[0.142, 0.58],
			[0.14, 0.24],
			[0.136, 0],
		],
		lean: 0.074,
		ribbon: 0.022,
		pleats: 12,
		finish: tails,
	},
	princeCap: {
		label: "金縁の王冠",
		weave: "gold",
		sits: [61, 76, 91],
		crown: [
			[0.019, 1.045],
			[0.064, 0.91],
			[0.095, 0.66],
			[0.136, 0.5],
			[0.144, 0.4],
			[0.14, 0],
		],
		ribs: true,
		sign: true,
		button: true,
		ribbon: 0.028,
		finish: hairpin,
	},
	hanHelmet: helmet,
	wingedHelmet: {
		...helmet,
		label: "両脇に翼飾りを付けた兜",
		sign: true,
		finish(all, skull) {
			for (const side of [-1, 1]) {
				const base = skull.at(dirOf(72, side * 76), 0.006);
				for (let k = 0; k < 3; k++) {
					const path = Array.from({ length: 10 }, (_, i) => {
						const t = i / 9;
						return add(
							base,
							[
								side * (0.058 * t + 0.01 * Math.sin(Math.PI * t)),
								(0.148 - 0.034 * k) * t,
								-(0.056 + 0.043 * k) * t * t,
							],
							skull.big,
						);
					});
					all.lock(path, {
						wide: 0.032,
						thick: 0.016,
						root: 0.9,
						full: 2.4,
						strip: 1,
						line: 0.35,
					});
				}
			}
		},
	},
	plumedHelmet: {
		...helmet,
		label: "房飾りの兜",
		sign: true,
		finish(all, skull, top) {
			for (let i = -2; i <= 2; i++) {
				const path = Array.from({ length: 12 }, (_, j) => {
					const t = j / 11;
					return add(
						top,
						[
							i * 0.012 * Math.sin(t * 2),
							0.136 * Math.sin(Math.PI * t * 0.83) - Math.abs(i) * 0.01 * t,
							-0.184 * t * t,
						],
						skull.big,
					);
				});
				all.lock(path, {
					wide: 0.031,
					thick: 0.025,
					root: 0.3,
					full: 2,
					strip: 0,
				});
			}
		},
	},
	pheasantCrown: {
		label: "呂布の双雉尾冠",
		weave: "bronze",
		sits: [60, 78, 96],
		crown: [
			[0.02, 1.06],
			[0.063, 0.96],
			[0.105, 0.76],
			[0.128, 0.52],
			[0.158, 0.32],
			[0.163, 0],
		],
		ribbon: 0.027,
		sign: true,
		ribs: true,
		button: true,
		finish: pheasants,
	},
} satisfies Record<string, Shape>;
