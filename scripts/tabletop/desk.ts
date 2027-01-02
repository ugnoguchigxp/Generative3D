import { Model, steel, brass, list, turn, print, type V } from "./shape";

function ruler() {
	const model = new Model();
	const p = model.part("ruler");
	const wood = p.use(["maple", 0xcc985d, 0, 0.54]);
	wood.solid(
		[-80, 80].map((x) => [
			[x, 0.6, 12],
			[x, 2, 12],
			[x, 4, 7],
			[x, 4, -7],
			[x, 2, -12],
			[x, 0.6, -12],
			[x, 0, -11.4],
			[x, 0, 11.4],
		]),
	);
	const face = p.use(
		print(
			"scale",
			1280,
			192,
			"#dcae73",
			`<g stroke="#835430" opacity=".22">${list(15, (i) => `<path d="M0 ${12 * i + 5}q230 ${(i % 5) * 3} 500 0t800 0" fill="none"/>`).join("")}</g>
<g fill="#372d25" font-family="serif" text-anchor="middle" font-size="34">${list(151, (i) => `<path d="M${40 + 8 * i} 0v${i % 10 === 0 ? 54 : i % 5 === 0 ? 38 : 24}" stroke-width="${i % 5 === 0 ? 2.8 : 1.8}" stroke="#3c2e21"/>${i % 10 === 0 ? `<text x="${40 + 8 * i}" y="91">${i / 10}</text>` : ""}`).join("")}
<path d="M0 133H1280M0 144H1280" stroke="#865131" stroke-width="2"/>
<text x="640" y="180" font-size="24" letter-spacing="4">15 cm</text></g>`,
		),
	);
	face.grid(
		[
			[-12, 2],
			[-7, 4],
			[7, 4],
			[12, 2],
		].map(([z, h]) => [
			[-80, h! + 0.04, z!],
			[80, h! + 0.04, z!],
		]),
		false,
		false,
		undefined,
		[0, 5 / 24, 19 / 24, 1],
	);
	model.mark("zero", [-75, 2, -12]);
	model.mark("end", [75, 2, -12]);
	return model;
}

function eraser() {
	const model = new Model();
	const p = model.part("eraser");
	const rubber = p.use(["rubber", 0xeaddc1, 0, 0.98]);
	rubber.board(0, 5.8, 0, 54, 10.4, 21.6, 2.4, 1.4);
	const sleeve = p.use(["sleeve", 0x234e61, 0, 0.51]);
	const contour = (x: number, k: number): V[] => [
		[x, 0.96 - k, 10.95 + k],
		[x, 10.73 + k, 10.95 + k],
		[x, 11.23 + k, 10.4 + k],
		[x, 11.23 + k, -10.4 - k],
		[x, 10.73 + k, -10.95 - k],
		[x, 0.96 - k, -10.95 - k],
		[x, 0.45 - k, -10.4 - k],
		[x, 0.45 - k, 10.4 + k],
	];
	sleeve.grid(
		[
			contour(-16, 0),
			contour(-16, 0.45),
			contour(19, 0.45),
			contour(19, 0),
			contour(-16, 0),
		],
		true,
	);
	const top = p.use(
		print(
			"label",
			350,
			216,
			"#234e61",
			`<path d="M0 160L350 58V216H0Z" fill="#e4af60"/><path d="M0 180L350 78V216H0Z" fill="#faf1d4"/>
<text x="20" y="91" fill="#fff5dc" font-weight="bold" font-family="sans-serif" font-size="66">ERASER</text>
<text x="328" y="184" fill="#234e61" text-anchor="end" font-family="sans-serif" letter-spacing="4" font-size="35">SOFT</text>`,
		),
	);
	top.grid(
		[-10.8, 10.8].map((z) => [
			[-16, 11.73, z],
			[19, 11.73, z],
		]),
	);
	model.mark("grip", [0, 5.8, 0]);
	return model;
}

function scissors() {
	const model = new Model();
	const pivot: V = [0, 4.7, 0];
	for (const s of [1, -1]) {
		const p = model.part(s === 1 ? "upper" : "lower", pivot);
		const y = 4.7 + s * 0.93;
		const blade = p.use(steel);
		const profile: [number, number, number, number][] = [
			[-32, -24, 3, 0.8],
			[-30, -22, 3.5, 0.91],
			[-25, -16, 3.8, 0.91],
			[-18, -8.5, 4, 0.91],
			[-8, -1.5, 4.95, 0.91],
			[0, 0, 6, 0.91],
			[7, 1.6, 5.9, 0.91],
			[25, 5.5, 4.96, 0.88],
			[58, 11.32, 3.4, 0.76],
			[74, 13.92, 2, 0.58],
			[78, 14.25, 1.14, 0.42],
			[79, 14.2, 0.4, 0.26],
		];
		blade.solid(
			profile.map(([x, z, w, h]) => {
				const at = (u: number, v: number): V => [
					x,
					y + v * h * s,
					(z + u * w) * s,
				];
				return [
					at(1, -0.96),
					at(1, 0.21),
					at(0.86, 0.9),
					at(-0.57, 1),
					at(-1, -0.78),
					at(-1, -0.96),
				];
			}),
		);
		const grip = p.use(["grip", 0x294e51, 0.06, 0.36]);
		const path = list<V>(29, (i) => {
			const a = turn(i, 28);
			return [
				-50 + 20 * Math.cos(a),
				4.7,
				-s * (28.5 + 13 * Math.sin(a) - 2.5 * Math.cos(a)),
			];
		});
		grip.wire(path, 4.7, 8);
		grip.shaft(
			[
				[-33, 4.7, 4.7, 4.32, -s * 25],
				[-30, 5.27, 4.7, 4.11, -s * 21.5],
				[-25, 5.04, 4.7, 3.56, -s * 16],
				[-22, 4.48, 4.7, 3, -s * 12.91],
			],
			10,
		);
		if (s === 1) {
			const screw = p.use(brass);
			screw.lathe(
				0,
				0,
				[
					[1.7, 3.33],
					[2.35, 4.15],
					[3.05, 3.78],
					[6.48, 3.78],
					[6.74, 4.24],
					[7.7, 4.05],
					[8.31, 3.15],
					[8.43, 2.45],
				],
				16,
			);
			p.use(["slot", 0x4e3928]).board(0, 8.43, 0, 4.8, 0.15, 0.73, 0.25);
		}
	}
	model.mark("pivot", pivot);
	return model;
}

function clip() {
	const model = new Model();
	const p = model.part("clip");
	const half = (x: number, y: number, r: number, direction: number) =>
		list<V>(19, (i) => {
			const a = turn(i, 36);
			return [x + direction * r * Math.sin(a), y, -direction * r * Math.cos(a)];
		});
	p.use(steel).wire(
		[
			[-8, 0.56, -4.9],
			...half(10, 0.56, 4.9, 1),
			[-7, 0.56, 4.9],
			...half(-11, 0.67, 4.3, -1),
			[6, 0.76, -3.63],
			...half(9, 0.79, 3.16, 1),
			[-8, 0.94, 2.63],
		],
		0.55,
		10,
	);
	model.mark("grip", [11, 0.56, 0]);
	return model;
}
export const desk = { ruler, eraser, scissors, "paper-clip": clip };
