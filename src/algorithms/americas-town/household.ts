/** Local +z points out of the doorway. Fixtures on this side occupy the strips in the plan. */
import { bar, board, quad, turned, within, type Frame } from "../house/pieces";
import type { V } from "../vector";
import {
	bowl,
	dark,
	hamper,
	hanging,
	line,
	loom,
	loop,
	pot,
	reed,
	stone,
	tau,
	thread,
	timber,
	tint,
	type Batch,
} from "./craft";
import type { Site, Wing } from "./index";

const ash = tint("earth", [0.293, 0.248, 0.215]),
	clay = tint("earth", [0.594, 0.321, 0.186]),
	indigo = tint("cloth", [0.176, 0.293, 0.33]),
	ochre = tint("cloth", [0.736, 0.463, 0.22]),
	madder = tint("cloth", [0.52, 0.138, 0.078]);

export function hearth(b: Batch, f: Frame) {
	turned(
		b.shape,
		f,
		[0, 0, 0],
		[
			[0.47, 0],
			[0.398, 0.033],
			[0, 0.033],
		],
		ash,
		16,
	);
	for (let j = 0; j < 3; j++) {
		const s = within(f, [0, 0, 0], (j * tau) / 3);
		turned(
			b.shape,
			s,
			[0, 0.017, 0.213],
			[
				[0.121, 0],
				[0.14, 0.098],
				[0.093, 0.187],
				[0, 0.19],
			],
			stone,
			7,
		);
		line(b, s, [0.07, 0.065, -0.486], [0, 0.081, 0.081], 0.062, dark);
	}
	turned(
		b.shape,
		f,
		[0, 0.203, 0],
		[
			[0, 0],
			[0.228, 0],
			[0.309, 0.14],
			[0.239, 0.361],
			[0.25, 0.394],
			[0.218, 0.39],
			[0.183, 0.24],
			[0, 0.21],
		],
		dark,
		20,
	);
	for (const x of [-0.319, 0.319])
		loop(b, f, [x, 0.426, 0], 0.072, 0.029, ash, true);
	bowl(b, f, 0.54, 0, 0.33, 0.17, true);
}
function bench(b: Batch, f: Frame, w: number, d: number, h: number) {
	const m = b.shape;
	for (const x of [w * -0.38, w * 0.38]) {
		for (const z of [-d * 0.32, d * 0.32])
			line(b, f, [x * 1.06, 0, z * 1.08], [x, h - 0.044, z], 0.067, timber);
		line(
			b,
			f,
			[x, h - 0.093, -d * 0.44],
			[x, h - 0.093, d * 0.44],
			0.076,
			reed,
		);
	}
	for (let j = 0; j < 4; j++)
		board(
			m,
			f,
			[-w / 2, h - 0.066, d * (j / 4 - 0.5)],
			[w / 2, h, d * (j / 4 - 0.25) - 0.004],
			j % 3 ? timber : reed,
		);
}
function folds(b: Batch, f: Frame, w: number, d: number, n: number) {
	const colors = [indigo, thread, madder, ochre];
	for (let j = 0; j < n; j++) {
		const layer = within(f, [0, j * 0.067, 0], 0.077 * Math.cos(j * 5));
		board(
			b.shape,
			layer,
			[-w / 2, 0, -d / 2],
			[w / 2, 0.065, d / 2],
			colors[j % 4]!,
		);
		for (const s of [-1, 1]) {
			const x = s * w * 0.33;
			board(
				b.shape,
				layer,
				[x - 0.025, 0.002, -d / 2 - 0.003],
				[x + 0.025, 0.068, d / 2 + 0.004],
				colors[(j + 1) % 4]!,
			);
		}
	}
}
function hooks(b: Batch, f: Frame, width: number, y: number) {
	line(b, f, [-width / 2, y, 0.081], [width / 2, y, 0.081], 0.06, timber);
	for (const s of [-1, 1])
		line(
			b,
			f,
			[s * 0.41 * width, y, -0.05],
			[s * 0.41 * width, y, 0.16],
			0.046,
			timber,
		);
}
export function net(b: Batch, f: Frame, w: number, y: number) {
	hooks(b, f, w, y);
	const p = (i: number, j: number): V => {
		const u = (i + (j % 2) * 0.5) / 20,
			v = j / 15;
		return [
			w * (u - 0.5) * (0.89 - 0.14 * v),
			y -
				v * (0.84 + 0.35 * Math.sin(Math.PI * u)) -
				0.035 * Math.abs(Math.sin(12 * u)),
			0.105 + 0.1 * v + 0.024 * Math.sin(15 * u),
		];
	};
	for (let j = 0; j < 15; j++)
		for (let i = 0; i <= 20; i++) {
			const a = p(i, j);
			line(b, f, a, p(i, j + 1), 0.009, thread);
			const k = i + (j % 2 ? 1 : -1);
			if (k >= 0 && k <= 20) line(b, f, a, p(k, j + 1), 0.009, thread);
			if (j === 0 && i % 3 === 0)
				turned(
					b.shape,
					f,
					a,
					[
						[0, -0.035],
						[0.039, -0.032],
						[0.04, 0.028],
						[0, 0.04],
					],
					reed,
					8,
				);
			if (j === 14 && i % 2 === 0)
				turned(
					b.shape,
					f,
					p(i, 15),
					[
						[0, -0.055],
						[0.024, -0.04],
						[0.017, 0.022],
						[0, 0.03],
					],
					ash,
					7,
				);
		}
}
function tools(b: Batch, f: Frame, w: number, paddles: boolean) {
	hooks(b, f, w, 1.23);
	for (let i = 0; i < 3; i++) {
		const x = (i - 1) * w * 0.28,
			h = (paddles ? 1.81 : 1.39) + 0.21 * Math.sin(i * 9.1);
		const a = x - 0.092,
			k = x + 0.08;
		line(b, f, [a, 0.04, 0.35], [k, h, 0.044], 0.046, timber);
		line(b, f, [k - 0.065, h, 0.044], [k + 0.065, h, 0.044], 0.038, reed);
		if (paddles) {
			const width = 0.113;
			quad(
				b.shape,
				f,
				[
					[a - width, 0.006, 0.37],
					[a + width, 0.006, 0.37],
					[a + 0.123, 0.46, 0.29],
					[a - 0.034, 0.46, 0.29],
				],
				reed,
			);
			bar(
				b.shape,
				f,
				[a, 0.045, 0.363],
				[a + 0.05, 0.487, 0.286],
				0.12,
				0.039,
				timber,
			);
		} else line(b, f, [a, 0.038, 0.35], [a + 0.041, 0.27, 0.306], 0.084, stone);
	}
}
export function firewood(
	b: Batch,
	f: Frame,
	w: number,
	d: number,
	r: () => number,
) {
	for (let j = 0; j < 5; j++) {
		const n = Math.floor(w / 0.12) - j;
		for (let k = 0; k < n; k++) {
			const x = (k - (n - 1) / 2) * 0.115,
				y = 0.058 + j * 0.095;
			const z = d * 0.39 - r() * 0.09;
			bar(
				b.shape,
				f,
				[x, y, -d * 0.43],
				[x + 0.018, y, z],
				0.105,
				0.103,
				r() > 0.5 ? timber : dark,
			);
			board(
				b.shape,
				f,
				[x - 0.025, y - 0.04, z],
				[x + 0.062, y + 0.041, z + 0.007],
				reed,
			);
		}
	}
}
function yarn(b: Batch, f: Frame, w: number) {
	for (let j = 0; j < 3; j++) {
		const x = (j - 1) * w * 0.3,
			dyed = [madder, ochre, indigo][j]!;
		for (let k = 0; k < 5; k++)
			loop(
				b,
				f,
				[x, 1.57 - k * 0.023, 0.14 + 0.011 * k],
				0.16,
				0.027,
				dyed,
				true,
			);
		line(b, f, [x, 1.88, 0.089], [x, 1.684, 0.16], 0.02, thread);
		line(b, f, [x, 1.4, 0.16], [x + 0.031, 1.045, 0.2], 0.02, dyed);
	}
	hooks(b, f, w, 1.88);
	bench(b, within(f, [0, 0, 0.302]), w, 0.46, 0.42);
	folds(b, within(f, [-0.28, 0.42, 0.3]), 0.66, 0.391, 4);
	for (let i = 0; i < 3; i++) {
		const x = 0.19 + i * 0.18;
		turned(
			b.shape,
			f,
			[x, 0.42, 0.32],
			[
				[0.081, 0],
				[0.081, 0.034],
				[0.049, 0.05],
				[0.049, 0.209],
				[0.078, 0.219],
				[0.078, 0.24],
				[0, 0.24],
			],
			reed,
		);
		for (let j = 0; j < 7; j++)
			loop(
				b,
				f,
				[x, 0.059 + 0.42 + j * 0.022, 0.32],
				0.058,
				0.022,
				[ochre, madder, indigo][i]!,
			);
	}
}
function roll(
	b: Batch,
	f: Frame,
	x: number,
	y: number,
	z: number,
	w: number,
	length: number,
) {
	for (let i = 0; i < Math.floor(length / 0.032); i++) {
		const h = y - i * 0.032;
		line(
			b,
			f,
			[x - w / 2, h, z],
			[x + w / 2, h, z],
			0.03,
			i % 5 === 0 ? timber : reed,
		);
	}
	const bottom = y - length;
	line(b, f, [x - w / 2, bottom, z], [x + w / 2, bottom, z], 0.074, reed);
	for (const k of [-0.34, 0, 0.34])
		line(
			b,
			f,
			[x + k * w, y, z + 0.025],
			[x + k * w, bottom, z + 0.037],
			0.014,
			dark,
		);
}
export function inside(
	b: Batch,
	f: Frame,
	w: number,
	d: number,
	wing: Wing,
	r: () => number,
) {
	const { use } = wing;
	const back = -d + 0.21;
	const floor = within(f, [0, 0.125, 0]);
	const center = within(floor, [0, 0, back + 0.56]);
	if (use === "kitchen") {
		hearth(b, within(floor, [0.15, 0, -0.27]));
		bench(b, center, 1.8, 0.54, 0.5);
		pot(b, center, -0.52, 0.5, 0, 0.51, 0.81);
		bowl(b, center, 0.11, 0.5, 0, 0.213, true);
		bowl(b, center, 0.62, 0.5, 0, 0.158, false);
	} else if (use === "home") {
		const low = within(floor, [0, 0, back + 0.79]);
		bench(b, low, 2.23, 1.12, 0.347);
		folds(
			b,
			within(low, [0.57, 0.347, 0]),
			0.76,
			0.67,
			2 + Math.floor(r() * 3),
		);
		hanging(b, f, 0.14, 1.79, back + 0.058, 1.35, 0.978, Math.floor(r() * 10));
		for (let j = 0; j < 29; j++) {
			const x = -0.64 + j * 0.044;
			board(
				b.shape,
				f,
				[x, 0.125, -0.22],
				[x + 0.043, 0.146, d - 0.13],
				j % 7 === 1 ? timber : reed,
			);
		}
	} else if (use === "store") {
		for (const y of [0, 0.73]) {
			bench(b, within(center, [0, y, 0]), 2.27, 0.63, 0.73);
			for (let j = -1; j <= 1; j++) {
				if ((j === 0) === (y === 0))
					hamper(
						b,
						center,
						j * 0.669,
						y + 0.73,
						0,
						0.25,
						0.393 + r() * 0.128,
						true,
					);
				else
					pot(
						b,
						center,
						j * 0.669,
						y + 0.73,
						0,
						0.42 + r() * 0.2,
						0.69 + r() * 0.39,
					);
			}
		}
	} else if (use === "weaving") {
		hanging(b, f, -0.56, 2.14, back + 0.03, 1.44, 1.36, 7);
		yarn(b, within(floor, [0.47, 0, back]), 1.33);
	} else if (use === "fishing") {
		net(b, within(floor, [0.12, 0, back]), 2.25, 1.85);
		hamper(b, center, -0.32, 0, 0, 0.37, 0.52, false);
		hamper(b, center, 0.46, 0, 0, 0.29, 0.42, true);
	} else {
		tools(b, within(floor, [0.45, 0, back]), 1.06, false);
		hamper(b, center, -0.51, 0, 0.04, 0.34, 0.64, true);
	}
	// A few rafters visible above the opening.
	for (let u = -w + 0.29; u < w; u += 0.6)
		line(
			b,
			f,
			[u, wing.height - 0.142, -d],
			[u, wing.height - 0.142, d],
			0.1,
			timber,
		);
}

export function frontage(
	b: Batch,
	f: Frame,
	w: number,
	wing: Wing,
	site: Site,
	r: () => number,
) {
	for (const fit of wing.fittings) {
		const { x, width, depth } = fit;
		const base = within(f, [x, 0, 0]);
		const mid = within(base, [0, 0, depth / 2]);
		switch (fit.kind) {
			case "loom":
				loom(b, within(base, [0, 0, 0.09]));
				break;
			case "yarn":
				yarn(b, within(base, [0, 0, 0.086]), width);
				break;
			case "firewood":
				firewood(b, mid, width, depth, r);
				break;
			case "grains":
				hamper(
					b,
					mid,
					-width * 0.196,
					0,
					0,
					Math.min(width * 0.24, depth * 0.4),
					0.53 + r() * 0.25,
					true,
				);
				bowl(b, mid, width * 0.276, 0, 0, Math.min(width * 0.16, 0.19), true);
				break;
			case "net":
				net(b, base, width, 1.93);
				hamper(b, mid, -0.51, 0, 0, 0.23, 0.45, false);
				hamper(b, mid, 0.16, 0, 0, 0.253, 0.54, true);
				for (let j = 0; j < 5; j++)
					loop(b, mid, [0.681, 0.021 + 0.032 * j, 0], 0.205, 0.033, thread);
				break;
			case "paddles":
			case "tools":
				tools(b, base, width, fit.kind === "paddles");
				break;
			case "seat":
				bench(b, mid, width, depth * 0.89, 0.42);
				folds(
					b,
					within(mid, [-0.19 * width, 0.42, 0]),
					width * 0.43,
					depth * 0.72,
					2 + Math.floor(r() * 3),
				);
				bowl(b, mid, 0.267 * width, 0.42, 0.024, width * 0.18, true);
				break;
			case "vessels":
				pot(b, mid, -0.423, 0, 0, 0.58, 0.7);
				pot(b, mid, 0.09, 0, 0.03, 0.481, 1.1);
				bowl(b, mid, 0.52, 0, 0, 0.168, false);
				break;
			case "shelf":
				for (const y of [0, 0.64]) {
					bench(b, within(mid, [0, y, 0]), width, depth * 0.9, 0.64);
					if (y === 0)
						for (const x of [-0.39, 0.23])
							hamper(b, mid, x, 0.64, 0, 0.231, 0.37 + r() * 0.12, true);
					else
						for (const x of [-0.47, 0, 0.47])
							bowl(b, mid, x, 1.28, 0, 0.202, true);
				}
		}
	}
	const { height: h, use } = wing;
	if (site === "ollantaytambo") {
		if (w < 5)
			hanging(
				b,
				f,
				0,
				2.13,
				0.128,
				1.22,
				use === "kitchen" ? 0.86 : 1.06,
				Math.floor(12 * r()),
			);
		return;
	}
	// Narrow tied screens behind the jambs. Some are almost completely rolled up.
	const drop =
		use === "store"
			? 0.84 + r() * 0.77
			: use === "home"
				? 0.33 + r() * 0.51
				: 0.155 + 0.135 * r();
	roll(b, f, 0, 1.92, -0.051, 1.103, drop);
	for (const s of [-1, 1]) {
		const a = 0.63 * s;
		line(b, f, [a, 1.65, 0.088], [a + s * 0.344, 2.015, 0.083], 0.061, timber);
		for (let j = 0; j < 3; j++) {
			line(
				b,
				f,
				[a - 0.091, 1.94 + j * 0.038, 0.105],
				[a + 0.091, 2.033 - j * 0.039, 0.105],
				0.021,
				thread,
			);
			line(
				b,
				f,
				[a - 0.09, 1.97 + j * 0.029, 0.111],
				[a + 0.095, 1.9 + j * 0.024, 0.111],
				0.018,
				thread,
			);
		}
	}
	if (site === "ceren") {
		for (const s of [-1, 1]) {
			const edge = s * (w - 0.127);
			line(b, f, [edge, 0.07, 0.019], [edge, h - 0.047, 0.02], 0.09, timber);
			for (let u = 0.74; u < w - 0.1; u += 0.14)
				line(b, f, [s * u, 1.414, 0.033], [s * u, 1.73, 0.034], 0.032, reed);
			for (let j = 0; j < 3; j++)
				line(
					b,
					f,
					[s * 0.65, 1.449 + j * 0.097, 0.055],
					[edge, 1.449 + j * 0.097, 0.055],
					0.038,
					timber,
				);
		}
		if (use === "home")
			hanging(b, f, 1.132, 1.544, 0.103, 0.63, 0.691, Math.floor(9 * r()));
		if (use !== "kitchen") {
			hooks(b, within(f, [-1.13, 0, 0]), 0.76, 1.36);
			for (let j = 0; j < 4; j++) {
				const x = -1.42 + 0.189 * j,
					low = 1.22 - r() * 0.2;
				line(b, f, [x, 1.36, 0.094], [x, low, 0.122], 0.018, thread);
				turned(
					b.shape,
					f,
					[x, low, 0.122],
					[
						[0, -0.265],
						[0.045, -0.213],
						[0.053, -0.046],
						[0.022, 0],
						[0, 0.03],
					],
					j % 3 ? ochre : clay,
					9,
				);
			}
		}
	} else {
		// A painted frieze and the beam ends below the plaster parapet.
		const h0 = h - 0.409;
		for (let j = 0; j < Math.floor((2 * w) / 0.209); j++) {
			const x = -w + 0.036 + j * 0.209;
			board(
				b.shape,
				f,
				[x, h0, 0.006],
				[x + 0.175, h0 + 0.064, 0.028],
				j % 4 ? madder : indigo,
			);
			board(
				b.shape,
				f,
				[x + 0.094, h0 + 0.064, 0.006],
				[x + 0.175, h0 + 0.145, 0.029],
				j % 4 ? madder : indigo,
			);
		}
		if (w > 5) {
			for (const s of [-1, 1]) {
				const end = s * 2.81;
				line(b, f, [end, 1.77, 0], [end, h - 0.47, 0.465], 0.099, timber);
				hanging(
					b,
					f,
					s * 3.17,
					h - 0.461,
					0.094,
					0.886,
					1.031,
					s === 1 ? 1 : 4,
				);
			}
			for (let i = -15; i <= 15; i++) {
				const x = 0.188 * i;
				bar(
					b.shape,
					f,
					[x, h - 0.29, -0.015],
					[x, h - 0.47, 0.514 + r() * 0.035],
					0.182,
					0.06,
					i % 4 ? reed : timber,
				);
			}
			line(b, f, [-3, h - 0.529, 0.438], [3, h - 0.529, 0.438], 0.082, timber);
		}
	}
}
