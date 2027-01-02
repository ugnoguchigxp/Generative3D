import { Model, brass, steel, ink, print, list, turn, type V } from "./shape";

function pencil() {
	const model = new Model();
	const p = model.part("pencil");
	const lacquer = p.use(["lacquer", 0xd19237, 0.03, 0.36]);
	const cedar = p.use(["cedar", 0xe6be8b]);
	const y = 3.88;
	const facets = list<V>(6, (i) => [
		73,
		y + 4.2 * Math.sin(turn(i, 6)),
		4.2 * Math.cos(turn(i, 6)),
	]);
	const gold = p.use(brass);
	for (const [i, a] of facets.entries()) {
		const b = facets[(i + 1) % 6]!;
		const mid: V = [70.85, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
		const edge = [a, mid, b];
		const section = (x: number) => edge.map<V>(([, h, z]) => [x, h, z]);
		lacquer.grid([section(-72), edge]);
		const ring = (x: number, r: number) =>
			list<V>(3, (j) => [
				x,
				y + r * Math.sin(turn(2 * i + j, 12)),
				r * Math.cos(turn(2 * i + j, 12)),
			]);
		cedar.grid([edge, ring(77, 2.6), ring(84, 0.97)]);
		gold.grid(
			[-62, -61.15].map((x) =>
				section(x).map<V>(([u, h, z]) => [u, y + (h - y) * 1.01, z * 1.01]),
			),
		);
	}
	p.use(["graphite", 0x373536, 0.25, 0.43]).round(y, 0, [
		[83.9, 0.98],
		[85, 0.81],
		[88.85, 0.21],
		[89, 0.12],
	]);
	p.use(["rubber", 0xbe7169]).round(
		y,
		0,
		[
			[-89, 2.6],
			[-88.8, 3.1],
			[-88.1, 3.56],
			[-80, 3.56],
		],
		16,
	);
	p.use(steel).round(
		y,
		0,
		[
			[-81, 3.68],
			[-80.5, 3.82],
			[-80, 3.68],
			[-79.4, 3.82],
			[-78.9, 3.68],
			[-78, 3.68],
			[-77.5, 3.82],
			[-77, 3.68],
			[-73.5, 3.68],
			[-73, 3.84],
			[-72.6, 3.7],
			[-71.7, 3.88],
			[-71, 3.68],
			[-70.8, 3.57],
		],
		16,
	);
	const label = p.use(
		print(
			"imprint",
			256,
			40,
			"#d19237",
			'<path d="M6 20l12 -13 12 13 -12 13Z M35 19H165 M35 23H165" fill="#613e29" stroke="#613e29" stroke-width="1.6"/><text x="186" y="32" fill="#4f3422" font-family="serif" font-size="35" font-weight="bold">HB</text>',
		),
	);
	label.grid(
		[-1.85, 1.85].map((z) => [
			[-57, y + 3.67, z],
			[-33, y + 3.67, z],
		]),
	);
	model.mark("tip", [89, y, 0]);
	model.mark("grip", [49, y, 0]);
	return model;
}

function brush() {
	const model = new Model();
	const p = model.part("brush");
	const wood = p.use(["bamboo", 0xc68c50, 0.04, 0.38]);
	const band = p.use(["lacquer", 0x3b2929, 0.1, 0.24]);
	const gold = p.use(brass);
	const y = 6;
	wood.round(
		y,
		0,
		[
			[-96, 4.7],
			[-79, 4.85],
			[-78, 5.05],
			[-76, 5.06],
			[-74, 4.77],
			[-32, 4.65],
			[22, 4.92],
			[24, 5.16],
			[26, 5.15],
			[28, 4.92],
			[65, 5.2],
		],
		14,
	);
	band.round(
		y,
		0,
		[
			[-103, 3.2],
			[-102, 4.3],
			[-100, 4.8],
			[-95, 4.93],
			[-94, 4.8],
		],
		14,
	);
	band.round(
		y,
		0,
		[
			[63, 5.2],
			[64, 5.5],
			[67, 5.55],
			[70, 5.8],
			[80, 5.82],
			[81, 6],
			[82, 5.95],
			[83, 5.45],
		],
		16,
	);
	for (const [x, r, w] of [
		[-93, 4.9, 1.2],
		[59, 5.35, 2],
		[66, 5.74, 0.95],
		[77, 6, 1.6],
	] as const)
		gold.round(
			y,
			0,
			[
				[x, r],
				[x + w, r],
			],
			14,
		);
	p.use(["cord", 0x994734]).wire(
		list<V>(17, (i) => [
			-110 + 8.4 * Math.cos(turn(i, 16)),
			6,
			4 * Math.sin(turn(i, 16)),
		]),
		0.83,
	);
	const tuft = p.use(["hair", 0xe2c7a4, 0, 0.88]);
	tuft.shaft(
		[
			[82, 5.25, 6, 5.24],
			[86, 5.33, 6, 5.31],
			[91, 5.23, 5.8, 5.19],
			[97, 4.72, 5.4, 4.65],
			[101, 4.08, 4.95, 4.08],
		],
		16,
	);
	p.use(ink).shaft(
		[
			[98, 4.59, 5.28, 4.5],
			[104, 3.77, 4.64, 3.69, 0.21],
			[110, 2.4, 3.43, 2.53, 0.6],
			[115, 1.36, 2.15, 1.45, 1.09],
			[119, 0.54, 0.85, 0.67, 1.86],
			[121, 0.1, 0.12, 0.12, 2.53],
		],
		16,
	);
	const streak = p.use(["bristle", 0x84614c]);
	for (let i = 0; i < 9; i++) {
		const a = turn(i, 9);
		streak.wire(
			[
				[83, 6 + 5.31 * Math.sin(a), 5.3 * Math.cos(a)],
				[90, 5.86 + 5.22 * Math.sin(a), 5.23 * Math.cos(a)],
				[99, 5.13 + 4.31 * Math.sin(a), 4.38 * Math.cos(a)],
			],
			0.094,
			4,
		);
	}
	model.mark("tip", [121, 0.12, 2.53]);
	model.mark("grip", [40, y, 0]);
	return model;
}

function quill() {
	const model = new Model();
	const p = model.part("quill");
	const rachis = p.use(["shaft", 0xe3cfa4, 0.03, 0.38]);
	const shaft = (x: number): V => [
		x,
		2.8 + 0.00055 * (x - 57) ** 2,
		0.00074 * (x - 55) ** 2,
	];
	rachis.shaft(
		[-110, -88, -55, -20, 13, 47, 60, 80, 89, 96].map((x) => {
			const [, y, z] = shaft(x);
			const r = x > 80 ? 2.32 - (x - 80) * 0.05 : 0.32 + 0.0105 * (x + 110);
			return [x, r, y, r, z];
		}),
	);
	// Cut the two vanes at different places. The ridges of each fan lean back towards the tip of the feather.
	for (const side of [-1, 1]) {
		const stations: [number, number][] = [
			[-111, 0.17],
			[-104, 4],
			[-94, 8],
			[-81, 12],
			[-63, 16],
			[-39, 18],
			[-14, 19],
			[9, 18],
			[26, 15],
			[40, 10],
			[48, 5],
			[51, 1],
		];
		const vanes = p.use([
			side === 1 ? "vane" : "fan",
			side === 1 ? 0xc6b8a0 : 0x92a4ac,
			0,
			0.79,
		]);
		const barbs = p.use(["barbs", 0xe7d7b6, 0, 0.63]);
		const rows: V[][] = [];
		for (let j = 0; j < stations.length - 1; j++) {
			const [x, w] = stations[j]!,
				[next, h] = stations[j + 1]!;
			const width = (t: number) =>
				(w + (h - w) * t) * (side === 1 ? 0.82 : 1.04);
			const at = (t: number, f: number, lift: number): V => {
				const u = x + (next - x) * t;
				const [, y, z] = shaft(u);
				const d = width(t) * f;
				return [u - 0.85 * d, y + lift + d * (0.17 - 0.014 * d), z + side * d];
			};
			const section = (t: number, k: number) => {
				const points = [
					at(t, k, 0),
					at(t, k * 0.52, 0.22),
					at(t, 0, 0.15),
					at(t, 0, -0.16),
					at(t, k * 0.52, -0.14),
					at(t, k, -0.17),
				];
				return side === 1 ? points : points.reverse();
			};
			rows.push(section(0, 1));
			if (j >= 2 && (j * side + 12) % 3 !== 0)
				rows.push(
					section(0.36, 1),
					section(0.43, 0.42 + 0.11 * (j % 4)),
					section(0.57, 0.98),
				);
			for (const t of [0.06, 0.22, 0.69, 0.86]) {
				barbs.grid(
					[
						[at(t, 0, 0.24), at(t, 0.5, 0.32), at(t, 0.96, 0.12)],
						[
							at(t + 0.036, 0, 0.24),
							at(t + 0.025, 0.5, 0.32),
							at(t + 0.02, 0.96, 0.12),
						],
					],
					false,
					side === 1,
				);
			}
			if (j === stations.length - 2) rows.push(section(1, 1));
		}
		vanes.solid(rows);
	}
	const gold = p.use(brass);
	gold.shaft([
		[83, 2.29, 3.17, 2.31, 0.6],
		[84, 2.56, 3.21, 2.54, 0.61],
		[89, 2.43, 3.31, 2.42, 0.81],
		[90, 2.22, 3.32, 2.2, 0.85],
	]);
	p.use(ink).shaft([
		[91, 1.95, 3.46, 1.87, 0.96],
		[96, 2.1, 3.4, 1.32, 1.15],
		[99, 1.45, 2.81, 0.73, 1],
		[104, 0.36, 1.03, 0.27, 0.67],
		[106, 0.11, 0.13, 0.13, 0.51],
	]);
	model.mark("tip", [106, 0.13, 0.51]);
	model.mark("grip", [68, 2.87, 0.13]);
	return model;
}

function fountainPen() {
	const model = new Model();
	const p = model.part("pen");
	const body = p.use(["resin", 0x1c464a, 0.12, 0.18]);
	const gold = p.use(brass);
	const y = 6.43;
	body.round(
		y,
		0,
		[
			[-70, 2.6],
			[-69.4, 4.25],
			[-67, 5.13],
			[-58, 5.67],
			[-30, 6.12],
			[16, 6.35],
			[24, 6.2],
			[26, 5.6],
			[27, 5.2],
			[35, 4.86],
			[42, 4.44],
			[46, 4.56],
			[48, 5.1],
			[49, 4.55],
		],
		16,
	);
	for (const [x, r, w] of [
		[-64, 5.56, 2],
		[-60, 5.8, 0.8],
		[22, 6.43, 2.6],
		[26, 5.71, 0.78],
		[47, 5.24, 1.4],
	] as const)
		gold.round(
			y,
			0,
			[
				[x, r],
				[x + w, r],
			],
			16,
		);
	const feed = p.use(ink);
	feed.shaft([
		[48, 3.85, 6, 3.39],
		[54, 3.54, 5.78, 2.55],
		[59, 2.4, 5.66, 1.77],
		[62, 1.21, 5.65, 1.1],
	]);
	for (const s of [-1, 1]) {
		const data: [number, number, number, number][] = [
			[48, 3.1, 9.6, 1.65],
			[54, 4.23, 9.18, 1.41],
			[57, 4.65, 8.72, 1.25],
			[59, 3.84, 8.21, 0.86],
			[64, 1.54, 7.09, 0.44],
			[68, 0.38, 6, 0.06],
			[69, 0.25, 5.66, 0.04],
		];
		gold.solid(
			data.map(([x, w, h, d]) => {
				const inner = x === 57 ? 0.64 : 0.07;
				const row: V[] = [
					[x, h - d, w * s],
					[x, h - d * 0.21, w * 0.52 * s],
					[x, h, inner * s],
					[x, h - 0.36, inner * s],
					[x, h - d * 0.21 - 0.36, w * 0.52 * s],
					[x, h - d - 0.36, w * s],
				];
				return s === 1 ? row : row.reverse();
			}),
		);
	}
	feed.lathe(
		57,
		0,
		[
			[7.41, 0.53],
			[8.68, 0.53],
		],
		10,
	);
	const cap = model.part("cap", [-37, 7.56, 21]);
	cap.use(["resin", 0x1c464a, 0.12, 0.18]).round(
		7.56,
		21,
		[
			[-66, 3.25],
			[-65, 5.3],
			[-63, 6.64],
			[-59, 7.16],
			[-42, 7.45],
			[-8, 7.45],
			[-7, 7.18],
			[-7, 6.32],
			[-8, 6.12],
			[-57, 6.12],
		],
		16,
	);
	const trim = cap.use(brass);
	for (const [x, r, w] of [
		[-60, 7.35, 2.14],
		[-16, 7.56, 1],
		[-13, 7.55, 4],
	] as const)
		trim.grid(
			[
				[x, 7],
				[x, r],
				[x + w, r],
				[x + w, 7],
			].map(([u, r]) =>
				list<V>(16, (i) => [
					u!,
					7.56 + r! * Math.sin(turn(i, 16)),
					21 + r! * Math.cos(turn(i, 16)),
				]),
			),
			true,
		);
	trim.shaft(
		[
			[-59, 1.67, 15, 0.91, 21],
			[-54, 2.34, 16.3, 0.82, 21],
			[-49, 2.44, 16.44, 0.74, 21],
			[-24, 1.78, 16.06, 0.67, 21],
			[-21, 1.82, 15.67, 0.98, 21],
			[-20, 1.11, 15.34, 0.68, 21],
		],
		10,
	);
	model.mark("closedCap", [55, y, 0]);
	model.mark("tip", [69, 5.66, 0]);
	model.mark("grip", [34, y, 0]);
	return model;
}

function inkwell() {
	const model = new Model();
	const p = model.part("bottle");
	const glaze = p.use(["glaze", 0x254654, 0.18, 0.17]);
	glaze.lathe(
		0,
		0,
		[
			[0, 23],
			[1.3, 26],
			[4, 28],
			[9, 28],
			[11, 27],
			[28, 25],
			[33, 23],
			[36, 19],
			[38, 14],
			[42, 13.2],
			[46, 14],
			[47, 13],
			[47, 10.8],
			[45, 10],
			[36, 10],
			[29, 16],
			[25, 18],
		],
		12,
	);
	const gold = p.use(brass);
	for (const [y, r, w] of [
		[5, 28.1, 2],
		[29, 24.85, 1.5],
		[41, 13.81, 2.6],
	] as const)
		gold.grid(
			[
				[y, r - 1],
				[y, r],
				[y + w, r],
				[y + w, r - 1],
			].map(([h, a]) =>
				list<V>(12, (i) => [
					a! * Math.cos(turn(i, 12)),
					h!,
					a! * Math.sin(turn(i, 12)),
				]),
			),
			true,
		);
	p.use(ink).lathe(
		0,
		0,
		[
			[30, 12],
			[37, 10.4],
			[37.6, 9.6],
			[37.25, 8],
		],
		20,
	);
	const cap = model.part("stopper", [46, 0, 0]);
	cap.use(["cork", 0xad7751]).lathe(
		46,
		0,
		[
			[0, 8],
			[0.8, 9],
			[13, 10.7],
			[15, 11.2],
		],
		14,
	);
	cap.use(brass).lathe(
		46,
		0,
		[
			[14, 13.5],
			[14.9, 15],
			[18, 15],
			[19.6, 13],
			[20, 8],
			[22, 6],
			[24, 6],
			[25, 7],
		],
		16,
	);
	cap.use(["glaze", 0x254654, 0.18, 0.17]).lathe(
		46,
		0,
		[
			[24, 7],
			[25, 8],
			[29, 9.25],
			[33, 8],
			[35, 5.7],
			[36, 2],
		],
		14,
	);
	model.mark("closedStopper", [0, 33, 0]);
	model.mark("dip", [0, 37.25, 0]);
	return model;
}
export const writing = {
	pencil,
	quill,
	brush,
	"fountain-pen": fountainPen,
	inkwell,
};
