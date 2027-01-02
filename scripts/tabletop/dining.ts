import { Model, brass, steel, list, turn, type V } from "./shape";

function cutlery(end: "fork" | "spoon" | "knife") {
	const model = new Model();
	const p = model.part("handle");
	model.mark("grip", [-42, 8, 0]);
	const wood = p.use(["walnut", 0x814633, 0.04, 0.33]);
	const gold = p.use(brass);
	const silver = p.use(steel);
	wood.shaft(
		[
			[-96, 6.4, 5.3, 4],
			[-94, 8, 5.3, 5],
			[-88, 9, 5.5, 5.5],
			[-80, 9, 5.8, 5.6],
			[-65, 8.3, 6.8, 5.4],
			[-42, 7.2, 8, 4.8],
			[-21, 6.9, 9.1, 4.3],
			[-14, 7.1, 9.5, 4.4],
			[-9, 7.1, 9.6, 4.5],
		],
		16,
	);
	gold.shaft(
		[
			[-99, 2.5, 5.4, 1.7],
			[-98.3, 4.7, 5.4, 3],
			[-96, 6.55, 5.3, 4.2],
			[-94.7, 7.6, 5.3, 4.85],
		],
		12,
	);
	for (const [x, y] of [
		[-82, 11.4],
		[-29, 13.15],
	] as const) {
		gold.lathe(
			x,
			0,
			[
				[y - 0.8, 1.65],
				[y, 1.65],
				[y + 0.18, 1.32],
				[y + 0.23, 0.9],
			],
			10,
		);
	}
	gold.shaft(
		[
			[-13, 7.22, 9.5, 4.55],
			[-11.4, 7.25, 9.55, 4.6],
		],
		12,
	);
	silver.shaft(
		[
			[-9.5, 7.2, 9.6, 4.6],
			[-8.6, 7.5, 9.6, 4.8],
			[-4, 7.5, 9.8, 4.8],
			[-2, 6.8, 9.9, 4.35],
			[0, 5.4, 10, 3.3],
		],
		16,
	);
	if (end === "knife") {
		// The spine is thick. Only the forward edge is ground to a fine line.
		const profile: [number, number, number, number][] = [
			[0, -5, 5, 2.55],
			[6, -6, 6, 1.9],
			[8, -6.3, 11.5, 1.65],
			[10, -6.5, 12.7, 1.5],
			[29, -7.6, 13.3, 1.38],
			[73, -8.7, 13.2, 1.18],
			[91, -9, 11.8, 1],
			[101, -8.7, 9, 0.9],
			[108, -7.9, 4.8, 0.75],
			[112, -6, 1, 0.62],
			[113, -4, -1, 0.46],
		];
		silver.solid(
			profile.map(([x, a, b, h]) => {
				const y = 10 - x * 0.08375;
				return (
					[
						[b, 0.13],
						[b - (b - a) * 0.14, h * 0.49],
						[a + 0.65, h],
						[a, h * 0.75],
						[a, -h * 0.75],
						[a + 0.65, -h],
						[b - (b - a) * 0.14, -h * 0.49],
						[b, -0.13],
					] as [number, number][]
				).map<V>(([z, r]) => [x, y + r, z]);
			}),
		);
		model.mark("tip", [113, 0.536, -2.5]);
	} else if (end === "fork") {
		silver.shaft(
			[
				[0, 5.35, 10, 3.25],
				[5, 4.6, 10.25, 2.25],
				[14, 4.3, 10.5, 1.8],
				[23, 4.9, 10.1, 1.5],
				[31, 7, 9, 1.3],
				[39, 10.2, 6.4, 1.23],
				[45, 11.45, 4.2, 1.18],
				[52, 11.9, 2.35, 1.15],
				[57, 11.7, 1.5, 1.08],
			],
			12,
		);
		for (const s of [-1.5, -0.5, 0.5, 1.5]) {
			silver.shaft(
				[
					[49, 2.7, 3.1, 0.9, s * 5.45],
					[54, 2.85, 1.95, 1.04, s * 5.68],
					[59, 2.25, 1.29, 1.02, s * 5.9],
					[66, 1.98, 1, 0.97, s * 5.87],
					[78, 1.65, 1.6, 0.89, s * 5.72],
					[89, 1.36, 3.2, 0.76, s * 5.48],
					[96, 1, 4.72, 0.58, s * 5.25],
					[99, 0.49, 5.5, 0.37, s * 5.17],
					[99.6, 0.25, 5.63, 0.22, s * 5.16],
				],
				8,
			);
		}
		model.mark("tip", [99.6, 5.63, 0]);
	} else {
		silver.shaft(
			[
				[0, 5.35, 10, 3.25],
				[6, 4.7, 10.9, 2.2],
				[17, 4.35, 11.8, 1.85],
				[26, 4.1, 12.1, 1.55],
				[32, 4.75, 11.65, 1.35],
				[36, 5.3, 10.6, 1.1],
				[39, 5.75, 9.1, 0.87],
			],
			12,
		);
		// A pressed bowl with matching outer and inner curves and a rolled lip.
		const bowl: [number, number][] = [
			[0.09, 0],
			[0.26, 0.55],
			[0.44, 1.72],
			[0.62, 3.46],
			[0.78, 5.92],
			[0.9, 8.55],
			[0.98, 10.78],
			[1, 11.55],
			[0.997, 11.95],
			[0.983, 12.08],
			[0.967, 11.92],
			[0.938, 10.92],
			[0.86, 8.65],
			[0.74, 6.21],
			[0.58, 3.89],
			[0.4, 2.15],
			[0.22, 1.18],
			[0.09, 0.84],
		];
		silver.solid(
			bowl.map(([r, y]) =>
				list<V>(30, (i) => {
					const a = turn(i, 30);
					return [
						66 + 32.6 * r * Math.cos(a),
						y,
						21.1 * r * Math.sin(a) * (1 + 0.18 * r * Math.cos(a)),
					];
				}),
			),
		);
		model.mark("tip", [98.6, 11.55, 0]);
	}
	return model;
}

function chopsticks() {
	const model = new Model();
	for (const s of [-1, 1]) {
		const z = 6.8 * s;
		const p = model.part(s < 0 ? "far" : "near", [-48, 3.4, z]);
		const lacquer = p.use(["lacquer", 0x5a2a27, 0.1, 0.24]);
		const gold = p.use(brass);
		const foot = p.use(["ebony", 0x2d2526, 0.08, 0.32]);
		const ring = (x: number, r: number) =>
			list<V>(8, (i) => [
				x,
				r + (r * Math.sin(turn(i, 8) + Math.PI / 8)) / Math.cos(Math.PI / 8),
				z + (r * Math.cos(turn(i, 8) + Math.PI / 8)) / Math.cos(Math.PI / 8),
			]);
		const segment = (m: typeof gold, profile: [number, number][]) =>
			m.solid(profile.map(([x, r]) => ring(x, r)));
		segment(lacquer, [
			[-113, 3.6],
			[-110, 3.85],
			[-60, 3.6],
			[12, 2.96],
			[64, 2.18],
			[76, 2],
		]);
		segment(foot, [
			[76, 2],
			[103, 1.46],
			[114, 1.27],
			[115, 0.96],
		]);
		segment(gold, [
			[-115, 2.65],
			[-114.6, 3.38],
			[-113, 3.6],
		]);
		for (const [x, w] of [
			[-107, 1],
			[-104, 1],
			[-85, 2.6],
			[-80, 1],
			[-62, 1.6],
		] as const) {
			const r = 3.91 - (x + 110) * 0.005;
			segment(gold, [
				[x, r],
				[x + w, r - 0.005 * w],
			]);
		}
		for (const x of [-99, -94, -89]) {
			gold.grid([
				[
					[x - 2, 7.8, z],
					[x, 7.8, z - 1.28],
				],
				[
					[x, 7.8, z + 1.28],
					[x + 2, 7.8, z],
				],
			]);
		}
		model.mark(s < 0 ? "farTip" : "nearTip", [115, 0.96, z]);
	}
	return model;
}
export const dining = {
	knife: () => cutlery("knife"),
	fork: () => cutlery("fork"),
	spoon: () => cutlery("spoon"),
	chopsticks,
};
