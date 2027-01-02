import { Model, list, print, turn, brass, type V } from "./shape";
const ivory = ["sheets", 0xefe3c6, 0, 0.83] as const;
function memo() {
	const model = new Model();
	const p = model.part("pad");
	p.use(["back", 0x365552]).board(0, 1, 0, 92, 2, 132, 3, 0.6);
	const paper = p.use(ivory);
	const rim = p.use(["edge", 0xc3af88]);
	paper.board(0, 5, 0, 89, 6, 129, 2, 0.67);
	for (const y of [3, 4.9, 6.9]) rim.board(0, y, 0, 89.2, 0.25, 129.28, 2);
	const page = p.use(
		print(
			"ruled",
			356,
			516,
			"#fff5d7",
			`<path d="M48 38V516" stroke="#c87168" stroke-width="2"/>
<g stroke="#839fae" stroke-width="1.6">${list(14, (i) => `<path d="M6 ${79 + i * 31}h344"/>`).join("")}</g>
<g fill="#564d41">${list(9, (i) => `<circle cx="${18 + i * 40}" cy="23" r="7"/>`).join("")}</g>`,
		),
	);
	const zs = [-64.4, -50, 32, 55, 64];
	const front = zs.map((z, j) =>
		[-44, -10, 18, 33, 44].map<V>((x, i) => [
			x,
			8.18 + (i > 2 && j > 2 ? (i - 2) ** 2 * (j - 2) ** 2 * 0.35 : 0),
			z,
		]),
	);
	const back = front.map((row) => row.map<V>(([x, y, z]) => [x, y - 0.16, z]));
	paper.grid(back, false, true);
	paper.grid(front.map((row, i) => [row[4]!, back[i]![4]!]));
	paper.grid([front[4]!, back[4]!]);
	page.grid(
		front,
		false,
		false,
		[0, 34 / 88, 62 / 88, 77 / 88, 1],
		zs.map((z) => (z + 64.4) / 128.4),
	);
	const coil = p.use(brass);
	for (let i = -4; i <= 4; i++)
		coil.wire(
			list<V>(14, (j) => {
				const angle = turn(j, 13);
				return [
					10 * i + 0.9 * Math.sin(angle),
					6.3 + 5.63 * Math.sin(angle),
					-64.8 + 6.24 * Math.cos(angle),
				];
			}),
			0.67,
			5,
		);
	model.mark("page", [0, 8.18, 0]);
	return model;
}

const route = `<g fill="#bcc9b1" stroke="#736952" stroke-width="2"><path d="M0 301L47 292Q49 315 95 308L134 365 109 416H0Z"/><path d="M239 114Q237 85 272 81L280 47 308 64 327 46 343 91 337 111 358 121 327 138 317 172 290 164 276 122Z"/><path d="M146 173l-8 28 17 11 22 -1 8 -19 -16 -5Z M204 205l-5 13 14 2 4 -16Z"/></g>
<g fill="none" stroke="#798e92" stroke-width="1.4">${list(5, (i) => `<path d="M230 ${290 + i * 12}q14 -7 28 0t28 0t28 0t28 0"/>`).join("")}</g>
<path d="M80 339C188 334 302 218 303 128" fill="none" stroke="#a44932" stroke-width="4" stroke-dasharray="11 8"/>
<circle fill="#a44932" cx="80" cy="339" r="7"/><path d="M290 115l26 26m0 -26l-26 26" stroke="#a44932" stroke-width="5"/>
<g transform="translate(72 84)" stroke="#514630"><circle r="44" fill="none" stroke-width="1.8"/><path d="M0 -50L9 -9 43 0 9 9 0 50 -9 9 -43 0 -9 -9Z" fill="#fff1cc"/><path d="M0 -50L9 -9 0 0 -9 9 0 50Z" fill="#713529"/></g>
<g fill="#493e35" font-family="serif" font-style="italic" text-anchor="middle"><text x="72" y="23" font-size="21">N</text><text x="200" y="490" font-size="29">Meet me at the cove.</text><path stroke="#83452f" stroke-width="2" d="M73 505q100 -6 247 0"/></g>`;

function letter(blank: boolean) {
	const model = new Model();
	const p = model.part("sheet");
	const sheet = p.use(
		print(
			"message",
			400,
			560,
			blank ? "#f4e9d4" : "#ebd9b1",
			blank ? "" : route,
		),
	);
	const fold = [-98, -81, -35, -33, -30, 30, 32, 35, 90, 98];
	const lift = [3.4, 1.1, 2.23, 2.85, 2.31, 0.36, 0.2, 0.32, 1.5, 3];
	const points = (inset: number) =>
		fold.map((z, i) =>
			[-70, -58, -15, 32, 55, 70].map<V>((x, j) => [
				x,
				lift[i]! +
					inset +
					(j === 0 && i < 3 ? (3 - i) ** 2 * 0.39 : 0) +
					(j > 3 && i > 7 ? (j - 3) ** 2 * (i - 7) : 0),
				z,
			]),
		);
	const top = points(0);
	const bottom = points(-0.2);
	const underside = p.use(ivory);
	sheet.grid(
		top,
		false,
		false,
		[0, 12 / 140, 55 / 140, 102 / 140, 125 / 140, 1],
		fold.map((z) => (z + 98) / 196),
	);
	underside.grid(bottom, false, true);
	for (const n of [0, 5])
		underside.grid(
			top.map((row, i) => [row[n]!, bottom[i]![n]!]),
			false,
			n === 0,
		);
	for (const n of [0, 9]) underside.grid([top[n]!, bottom[n]!], false, n === 0);
	model.mark("page", [0, 1.34, 0]);
	return model;
}

function envelope() {
	const model = new Model();
	const p = model.part("envelope");
	const flap = p.use(["flap", 0xead4ae]);
	p.use(["vellum", 0xd1b990]).board(0, 1.15, 0, 161, 2.3, 106, 2.7, 0.4);
	const fold = p.use(["fold", 0xe2cba6]);
	for (const s of [-1, 1]) {
		fold.grid(
			[
				[
					[79 * s, 2.35, -51],
					[0.3 * s, 2.37, 5],
				],
				[
					[79 * s, 2.35, 51],
					[77 * s, 2.42, 51],
				],
			],
			false,
			s === 1,
		);
	}
	fold.grid([
		[
			[-2, 2.51, 1],
			[2, 2.51, 1],
		],
		[
			[-79, 2.53, 52],
			[79, 2.53, 52],
		],
	]);
	flap.solid(
		[
			[2.55, 0],
			[2.92, 0.38],
			[3.3, 0.15],
		].map(([y, x]) =>
			(
				[
					[79, -49],
					[6, 12],
					[2, 14],
					[-2, 14],
					[-6, 12],
					[-79, -49],
					[-79, -52],
					[79, -52],
				] as [number, number][]
			).map<V>(([a, z]) => [a + Math.sign(a) * x!, y!, z]),
		),
	);
	const seal = p.use(["sealing-wax", 0x9d392c, 0.08, 0.32]);
	seal.solid(
		[
			[2.33, 12],
			[3.6, 13.6],
			[5, 13.3],
			[5.9, 12.6],
			[6, 11],
			[5.2, 10],
			[4.4, 9.5],
		].map(([y, r]) =>
			list<V>(28, (i) => {
				const t = turn(i, 28),
					radius =
						r! +
						(r! > 11 ? 0.84 : 0.13) * Math.sin(5 * t) +
						0.47 * Math.sin(3 * t);
				return [radius * Math.cos(t), y!, 9 + radius * Math.sin(t)];
			}),
		),
	);
	const design = p.use(["wax-impression", 0xb34a39, 0.06, 0.36]);
	for (let i = 0; i < 8; i++) {
		const a = turn(i, 8);
		const xy = (d: number, w: number): V => [
			Math.cos(a) * d - Math.sin(a) * w,
			4.76,
			9 + d * Math.sin(a) + w * Math.cos(a),
		];
		design.grid([
			[xy(2, 0), xy(4, -1.25)],
			[xy(4, 1.25), xy(i % 2 ? 6 : 8.7, 0)],
		]);
	}
	design.lathe(
		0,
		9,
		[
			[4.4, 2.7],
			[5, 2.3],
		],
		12,
	);
	model.mark("seal", [0, 5, 9]);
	return model;
}
export const paper = {
	memo,
	letter: () => letter(false),
	"loose-sheet": () => letter(true),
	envelope,
};
