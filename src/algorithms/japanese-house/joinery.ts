import {
	builder,
	cedar,
	iron,
	lattice,
	lime,
	roof,
	shoji,
	soot,
	stone,
	tiles,
	wood,
	shadow,
	type Builder,
} from "../edo/build";
import { plankRoof, tiledSkirt } from "./roofs";
import { brass } from "../edo/palace";
import { built, frame, quad, turned, toned, type Of } from "../house/pieces";
import { randomOf } from "../random";
import { opening, type Site, type Plan } from "./plan";

const paper: Of = { ...shoji, tint: [0.93, 0.887, 0.74] };
const oak: Of = { ...wood, tint: [0.52, 0.343, 0.221] };
const hem: Of = { stuff: "cloth", tint: [0.168, 0.213, 0.19], seed: 202 };
const clay: Of = { stuff: "earth", tint: [0.65, 0.519, 0.377] };

/** The long edges carry the border. Alternate the two ends of each pair of rows. */
function tatami(b: Builder, n: number, m: number, unit: number, seed: number) {
	const rand = randomOf(seed, 92);
	function mat(i: number, j: number, across: boolean) {
		const a = b.here(
			[(i + (across ? 1 : 0.5)) * unit, 0, -(j + (across ? 0.5 : 1)) * unit],
			across ? 0 : Math.PI / 2,
		);
		const x = unit - 0.002,
			z = unit / 2 - 0.002;
		const face: Of = {
			stuff: "cloth",
			seed: 201,
			tint: toned([0.768, 0.707, 0.484], 0.94 + 0.1 * rand()),
		};
		a.box(-x, x, -0.046, 0, -z, z, face);
		for (const k of [-1, 1]) {
			const edge = k * (z - 0.017);
			a.box(-x, x, -0.044, 0.002, edge - 0.017, edge + 0.017, hem);
		}
	}
	for (let j = 0; j < m; j++) {
		if (n >= 2) {
			mat(0, 2 * j, false);
			mat(2 * n - 1, 2 * j, false);
			for (let i = 1; i < 2 * n - 1; i += 2) {
				mat(i, 2 * j, true);
				mat(i, 2 * j + 1, true);
			}
		} else {
			mat(0, 2 * j, true);
			mat(0, 2 * j + 1, true);
		}
	}
}

export function deck(b: Builder, wide: number, length: number, seed: number) {
	const count = Math.ceil(length / 0.19),
		roll = randomOf(seed, 8);
	b.box(0, wide, -0.086, -0.046, -length, 0, shadow);
	for (let i = 0; i < count; i++) {
		const z = (-length * i) / count;
		b.box(0, wide, -0.046, 0, z - length / count + 0.003, z, {
			...wood,
			tint: toned(oak.tint, 0.84 + 0.26 * roll()),
			seed: i % 181,
		});
	}
}

function floors(b: Builder, { p, floors }: Site) {
	const { w, l, f, d, y, u, bays, front, back, merchant, farm, walk, zStep } =
		p;
	b.box(l, w, 0.035, y - 0.047, -d, 0, soot);
	const inside = b.here([-w, y, 0]);
	if (p.headman) {
		tatami(inside, 2, front, u / 2, p.seed);
		deck(b.here([-u / 2, y, 0]), 3 * u, f, p.seed);
		tatami(b.here([-w, y, -f]), 2, back, u / 2, p.seed + 1);
		tatami(b.here([-u / 2, y, -f]), 3, back, u / 2, p.seed + 2);
	} else if (farm || merchant) deck(inside, 2 * w, f, p.seed);
	else tatami(inside, bays, front, u / 2, p.seed);
	if (!p.headman) tatami(b.here([-w, y, -f]), bays, back, u / 2, p.seed + 1);
	if (p.wing)
		tatami(b.here([l, y, 0]), p.wing, front + back, u / 2, p.seed + 2);
	floors.push({ area: [l, w, -d - walk, 0], height: y });
	const v = b.here([l, y, -d]);
	deck(v, w - l, walk, p.seed + 3);
	v.box(0, w - l, -0.23, -0.076, -walk, 0, wood);
	for (let i = 0; i <= p.bays + p.wing; i++) {
		const x = i * u;
		v.box(
			x - 0.061,
			x + 0.061,
			-y + 0.06,
			-0.19,
			-walk + 0.073,
			-walk + 0.2,
			soot,
		);
		v.box(x - 0.14, x + 0.14, -y, -y + 0.093, -walk, -walk + 0.28, stone);
	}
	for (const z of [-d - walk / 2, zStep]) {
		const backDoor = z < -d;
		const lo = backDoor ? p.exit - 0.58 : w,
			hi = backDoor ? p.exit + 0.58 : w + 0.37;
		const a = backDoor ? -d - walk - 0.45 : z - 0.68,
			end = backDoor ? -d - walk : z + 0.68;
		const of = backDoor ? stone : oak;
		b.box(
			lo,
			hi,
			0.01,
			y / 2 - 0.045,
			a + 0.04,
			end - 0.04,
			backDoor ? stone : soot,
		);
		b.box(lo, hi, y / 2 - 0.046, y / 2, a, end, of);
		floors.push({ area: [lo, hi, a, end], height: y / 2 });
	}
	b.box(w - 0.045, w + 0.019, y - 0.14, y + 0.007, -d, 0, oak);
}

function post(b: Builder, x: number, z: number, h: number, r = 0.072) {
	const a = b.here([x, 0, z]);
	a.box(-0.122, 0.122, 0, 0.104, -0.122, 0.122, stone);
	a.box(-r, r, 0.09, h, -r + 0.006, r - 0.006, wood);
	a.box(-r + 0.006, r - 0.006, 0.094, h, -r, r, wood);
	for (const k of [-1, 1])
		for (const s of [-1, 1]) {
			const edge = a.here([k * (r - 0.005), 0, s * (r - 0.005)], Math.PI / 4);
			edge.box(-0.0052, 0.0052, 0.094, h, -0.0052, 0.0052, oak);
		}
}

// A turned, recessed pull, its axis perpendicular to the leaf.
export function pull(b: Builder, x: number, y: number, z: number) {
	const f = b.here([x, y, z]).f;
	const plane = { ...f, y: f.z, z: [0, -1, 0] as const };
	turned(
		b.out,
		plane,
		[0, 0, 0],
		[
			[0.048, 0],
			[0.049, 0.004],
			[0.046, 0.009],
			[0.041, 0.009],
			[0.037, 0.004],
			[0.001, 0.003],
		],
		iron,
		32,
	);
	turned(
		b.out,
		plane,
		[0, 0, 0],
		[
			[0.046, 0.009],
			[0.045, 0.011],
			[0.043, 0.011],
			[0.042, 0.009],
		],
		brass,
		32,
	);
	for (const k of [-1, 1])
		turned(
			b.out,
			plane,
			[k * 0.031, 0.003, 0],
			[
				[0.0025, 0],
				[0.0025, 0.0018],
				[0.0001, 0.0025],
			],
			brass,
			8,
		);
}
const leafHeight = 1.92;
function leaf(b: Builder, width: number, side: number, painted = 0) {
	const h = leafHeight,
		a = width / 2;
	b.box(-a, a, 0, h, -0.003, 0.003, painted ? lime : paper);
	const edge = painted ? soot : oak;
	for (const s of [-1, 1]) {
		const x = s * (a - 0.018);
		b.box(x - 0.018, x + 0.018, 0, h, -0.018, 0.018, edge);
		const face = s === 1 ? b : b.here([0, 0, 0], Math.PI);
		if (painted) {
			quad(
				face.out,
				face.f,
				[
					[-a, 0, 0.004],
					[a, 0, 0.004],
					[a, h, 0.004],
					[-a, h, 0.004],
				],
				{ stuff: "cloth", seed: painted, tint: [0.9, 0.79, 0.56] },
			);
			// One continuous painted landscape across a pair of leaves, at any bay width.
			const start = s * side < 0 ? 0 : 0.5;
			const uv = face.out.grain;
			for (let i = uv.length - 8; i < uv.length; i += 2) {
				uv[i] = start + uv[i]! / (2 * width);
				uv[i + 1] = uv[i + 1]! / h;
			}
			pull(face, -side * s * (a - 0.098), 0.95, 0.004);
		} else {
			const x = -side * s * (a - 0.058);
			face.box(x - 0.038, x + 0.038, 0.827, 1.073, 0.0036, 0.019, oak);
			face.box(x - 0.016, x + 0.016, 0.863, 1.037, 0.019, 0.021, iron);
			face.box(x - 0.012, x + 0.012, 0.866, 1.034, 0.021, 0.022, shadow);
			for (const t of [-1, 1])
				face.box(
					x + t * 0.017 - 0.001,
					x + t * 0.017 + 0.001,
					0.862,
					1.038,
					0.021,
					0.022,
					brass,
				);
		}
	}
	b.box(-a, a, 0, 0.065, -0.018, 0.018, edge);
	b.box(-a, a, h - 0.039, h, -0.018, 0.018, edge);
	if (painted) return;
	b.box(-a, a, 0.045, 0.249, -0.011, 0.011, wood);
	b.box(-a, a, 0.237, 0.272, -0.016, 0.016, edge);
	const n = Math.ceil(width / 0.19);
	for (let i = 1; i < n; i++) {
		const x = width * (i / n - 0.5);
		b.box(x - 0.006, x + 0.006, 0.27, h - 0.033, -0.01, 0.01, oak);
	}
	for (let i = 1; i < 8; i++) {
		const y = 0.267 + (i * (h - 0.3)) / 8;
		b.box(-a + 0.036, a - 0.036, y - 0.006, y + 0.006, -0.012, 0.012, oak);
	}
}

/** Two tracks. Each inner panel retracts behind its own outer leaf. */
export function shutters(p: Plan) {
	return [-1, 1].map((side) => {
		const mesh = built(),
			a = (p.w - p.exit - 0.07) / 2;
		leaf(
			builder(
				mesh,
				frame([p.exit + (side * a) / 2, p.y + 0.021, -p.d - 0.025]),
			),
			a + 0.026,
			side,
		);
		return { mesh, travel: side * a };
	});
}
function rail(b: Builder, w: number, high: number, fine: boolean) {
	const h = leafHeight + 0.024;
	for (const y of [0, h]) {
		b.box(-w, w, y - 0.018, y + 0.014, -0.071, 0.071, oak);
		for (const z of [-0.024, 0.024])
			b.box(-w, w, y + 0.014, y + 0.015, z - 0.012, z + 0.012, shadow);
	}
	b.box(-w, w, h + 0.01, h + 0.125, -0.08, 0.08, wood);
	b.box(-w, w, h + 0.041, h + 0.073, -0.091, 0.091, oak);
	const l = h + 0.134,
		t = high - 0.22;
	b.box(-w, w, t, high, -0.082, 0.082, wood);
	const n = Math.ceil(w / (fine ? 0.155 : 0.076)),
		dx = (2 * w) / n;
	for (let i = 0; i < n; i++) {
		const x = -w + dx * i;
		if (!fine) {
			b.box(x, x + 0.024, l - 0.015, t, -0.019, 0.019, soot);
			continue;
		}
		const m = (l + t) / 2;
		for (const s of [l, t]) {
			b.bar([x, m, 0], [x + dx / 2, s, 0], 0.018, 0.016, oak);
			b.bar([x + dx / 2, s, 0], [x + dx, m, 0], 0.018, 0.016, oak);
			b.bar([x, m, 0], [x + dx / 2, m + (s - m) * 0.58, 0], 0.012, 0.01, wood);
			b.bar(
				[x + dx / 2, m + (s - m) * 0.58, 0],
				[x + dx, m, 0],
				0.012,
				0.01,
				wood,
			);
		}
	}
}
function divide(b: Builder, p: Plan, w: number) {
	rail(b, w, p.top - p.y, p.formal || p.store);
	const print =
		p.merchant ||
		p.kind === "ashigaru" ||
		(p.farm && !p.headman) ||
		Math.abs(b.f.z[0]) > 0.5
			? 208
			: 206;
	for (const s of [-1, 1]) {
		leaf(b.here([s * w * 0.75, 0.021, 0.025]), w / 2, s, print);
		leaf(b.here([s * (w * 0.75 - 0.083), 0.021, -0.025]), w / 2, s, print);
	}
}

function wall(b: Builder, wide: number, p: Plan) {
	const w = wide / 2,
		h = p.top;
	b.box(-w, w, 0.08, h, -0.046, 0.046, p.farm && !p.headman ? clay : lime);
	b.box(-w, w, 0, 0.17, -0.063, 0.063, stone);
	for (const y of [0.17, p.y - 0.05, 1.02, p.y + 1.96, h - 0.16])
		b.box(-w, w, y, y + 0.075, -0.066, 0.066, wood);
	const count = Math.ceil(wide / 0.174);
	for (let i = 0; i < count; i++)
		b.box(
			-w + (i * wide) / count,
			-w + ((i + 1) * wide) / count - 0.004,
			0.187,
			1.02,
			-0.055,
			0.055,
			oak,
		);
}

function cover(b: Builder, p: Plan) {
	const { top, l, r, d, farm, walk, u } = p;
	const x = (l + r) / 2,
		span = r - l + 0.8;
	if (p.port) plankRoof(b.here([x, 0, 0]), span, d, top, walk + 0.24, p.seed);
	else if (!farm) {
		const loft = p.merchant && p.kind !== "shop" ? 1.29 : 0;
		if (loft) {
			b.box(l, r, top, top + loft, -d, 0, lime);
			const count = Math.ceil((r - l) / u);
			for (let i = 0; i < count; i++) {
				const a = b.here([l + ((i + 0.5) * (r - l)) / count, top, 0]);
				const w = (r - l) / count / 2;
				a.box(-w, w, 0, loft, -0.03, 0.052, soot);
				a.box(-w + 0.149, w - 0.149, 0.143, loft - 0.15, 0.052, 0.063, shadow);
				for (let j = -w + 0.13; j < w - 0.1; j += 0.084)
					a.box(j, j + 0.021, 0.135, loft - 0.125, 0.062, 0.107, oak);
				a.box(-w, w, 0.088, 0.152, 0.058, 0.136, cedar);
			}
			roof(
				b.here([x, 0, 0.49]),
				span,
				0.95,
				top + 0.19,
				0.38,
				0.51,
				tiles,
				wood,
			);
		}
		roof(
			b.here([x, 0, 0]),
			span,
			d,
			top + loft + 0.14,
			p.grand ? 0.39 : 0.348,
			walk + 0.25,
			tiles,
			lime,
		);
	} else {
		// Hipped thatch with a thick dressed edge and lashings across the ridge.
		const a = span / 2 + (p.headman ? 0 : 0.68),
			t = d / 2 + (p.headman ? 0.4 : walk + 0.38),
			g = a * 0.38,
			base = top + (p.headman ? 0.29 : -0.56),
			h = base + t * (p.headman ? 0.9 : 0.68);
		const own = b.here([x, 0, -d / 2]);
		if (p.headman) tiledSkirt(own, a, t, top + 0.15);
		for (const end of [own, own.here([0, 0, 0], Math.PI)]) {
			const straw: Of = {
				stuff: "straw",
				tint: p.headman ? [0.438, 0.347, 0.236] : [0.512, 0.416, 0.276],
			};
			quad(
				b.out,
				end.f,
				[
					[-a, base, t],
					[a, base, t],
					[g, h, 0],
					[-g, h, 0],
				],
				straw,
			);
			quad(
				b.out,
				end.f,
				[
					[a, base, t],
					[a, base, -t],
					[g, h, -0.001],
					[g, h, 0.001],
				],
				straw,
			);
			end.box(-a, a, base - 0.22, base, -t, -t + 0.39, straw);
			end.box(-a, -a + 0.39, base - 0.22, base, -t, t, straw);
			for (let i = -a + 0.09; i < a; i += 0.18)
				end.bar(
					[i, base - 0.197, t],
					[(i * g) / a, h - 0.23, 0],
					0.071,
					0.071,
					wood,
				);
			for (let i = -g; i < g; i += 0.43)
				end.bar([i, h - 0.3, 0.39], [i, h + 0.39, -0.25], 0.06, 0.067, soot);
		}
		if (p.headman) {
			for (const s of [-1, 1]) {
				own.box(
					-g - 0.201,
					g + 0.201,
					h - 0.13,
					h + 0.083,
					s * 0.18 - 0.048,
					s * 0.18 + 0.048,
					wood,
				);
				for (let j = 0; j < 7; j++) {
					const pos = s * (g - 0.065 - j * 0.083);
					own.box(
						pos - 0.018,
						pos + 0.018,
						h + 0.136,
						h + 0.178,
						-0.219,
						0.219,
						cedar,
					);
				}
			}
			for (let z = 0; z >= -d - 0.01; z -= u) {
				const rise = Math.min((d / 2 - Math.abs(z + d / 2)) * 0.84, t * 0.84);
				for (const edge of [l, r])
					b.bar([edge, top - 0.04, z], [x, top + rise, z], 0.126, 0.185, soot);
			}
		}
		own.box(-g - 0.12, g + 0.12, h - 0.134, h + 0.139, -0.193, 0.193, soot);
	}
	if (!farm || p.headman) {
		const limit = p.headman ? -u / 2 : r,
			front = p.port ? -p.f : 0;
		b.box(l, limit, top - 0.014, top + 0.029, -d, front, wood);
		for (let z = front - 0.17; z > -d; z -= 0.35)
			b.box(l, limit, top - 0.053, top, -0.022 + z, z + 0.022, oak);
		if (p.headman)
			for (let x = l + 0.16; x < limit; x += u / 3)
				b.box(x - 0.032, x + 0.032, top - 0.068, top, -d, 0, oak);
	}
	for (let z = 0; z >= -d - 0.01; z -= u) {
		b.box(
			l - 0.16,
			r + 0.16,
			top - 0.24,
			top + 0.004,
			z - 0.081,
			z + 0.081,
			soot,
		);
		if (farm && !p.headman) {
			b.bar([l, top, z], [x, top + 1.62, z], 0.146, 0.15, wood);
			b.bar([x, top + 1.62, z], [r, top, z], 0.146, 0.15, wood);
		}
	}
}

export function houseFrame(b: Builder, site: Site) {
	const { p, blocks } = site;
	const { w, l, r, f, d, top, y, merchant, farm, u, walk, door } = p;
	floors(b, site);
	for (const x of [l, r]) {
		wall(b.here([x, 0, -d / 2], Math.PI / 2), d, p);
		blocks.push([x - 0.07, x + 0.07, -d, 0]);
		for (let i = 0; i <= p.front + p.back; i++) post(b, x, -i * u, top);
	}
	for (const z of [0, -f, -d]) {
		post(b, w, z, top);
		if (p.wing) post(b, -w, z, top);
	}
	for (const z of [0, -d]) {
		b.box(w, r, y + 1.92, top, z - 0.06, z + 0.06, wood);
		b.box(
			w + 0.082,
			r - 0.082,
			y + 2.02,
			top - 0.18,
			z - 0.064,
			z + 0.064,
			lime,
		);
		for (const x of [w, r])
			blocks.push([x - 0.072, x + 0.072, z - 0.071, z + 0.071]);
	}
	// Half-open sliding door for the service lane.
	if (r - w > 2.36)
		for (const z of [0, -d]) {
			const x = r - 0.54;
			blocks.push([x, r, z - 0.05, z + 0.05]);
			for (let i = 0; i < 6; i++)
				b.box(
					x + i * 0.09,
					x + i * 0.09 + 0.088,
					0,
					2.38,
					z - 0.022,
					z + 0.022,
					wood,
				);
			for (const h of [0.23, 0.87, 2.14])
				b.box(x, r, h, h + 0.072, z - 0.037, z + 0.037, soot);
		}
	b.box(w - 0.084, w + 0.084, top - 0.26, top, -d, 0, soot);
	// A shoe step opens into the front room. Goods can continue past it to the rear.
	if (!farm) {
		wall(b.here([w, 0, -(d + f) / 2], Math.PI / 2), d - f, p);
		blocks.push([w - 0.066, w + 0.066, -d, -f + 0.068]);
	}
	if (p.formal) {
		const clear = p.zStep - 0.82;
		wall(b.here([w, 0, (clear - f) / 2], Math.PI / 2), f + clear, p);
		blocks.push([w - 0.07, w + 0.07, -f, clear]);
		post(b, w, clear, top);
		const opening = b.here([w, y, clear / 2], Math.PI / 2);
		opening.box(clear / 2, -clear / 2, 1.97, 2.07, -0.085, 0.085, soot);
		for (let x = clear / 2 + 0.06; x < -clear / 2; x += 0.089)
			opening.box(x, x + 0.018, 2.07, top - y - 0.23, -0.022, 0.022, wood);
	}
	if (p.headman) reception(b, site);
	else if (!merchant) {
		rail(b.here([0, y, 0]), w, top - y, p.formal);
		for (let i = 0; i < 2 * p.bays; i++)
			leaf(
				b.here([-w + ((i + 0.5) * u) / 2, y + 0.021, i % 2 ? 0.022 : -0.022]),
				u / 2,
				i % 2 ? 1 : -1,
			);
	} else {
		b.box(-w, w, 2.42, top, -0.077, 0.077, soot);
		for (let i = 0; i < p.bays; i++)
			b.box(
				-w + i * u + 0.085,
				-w + (i + 1) * u - 0.085,
				2.5,
				top - 0.142,
				-0.079,
				0.079,
				lime,
			);
	}
	if (!p.headman) blocks.push([l, w, -0.065, 0.065]);
	if (!farm) {
		divide(b.here([0, y, -f]), p, w);
		for (const s of [-1, 1])
			blocks.push([
				s < 0 ? -w : w / 2 - 0.084,
				s < 0 ? -w / 2 + 0.084 : w,
				-f - 0.06,
				-f + 0.06,
			]);
	}
	if (p.grand) {
		for (const z of [0, -d]) {
			wall(b.here([(l - w) / 2, 0, z]), -w - l, p);
			blocks.push([l, -w, z - 0.073, z + 0.073]);
		}
		divide(b.here([-w, y, -f / 2], Math.PI / 2), p, f / 2);
		for (const z of [0, -f * 0.75 + 0.084])
			blocks.push([-w - 0.06, -w + 0.06, z === 0 ? -f / 4 - 0.084 : -f, z]);
		wall(b.here([-w, 0, -(f + d) / 2], Math.PI / 2), d - f, p);
		blocks.push([-w - 0.06, -w + 0.06, -d, -f]);
		divide(b.here([(l - w) / 2, y, -f]), p, (-w - l) / 2);
		for (const x of [l, -w - u / 2 - 0.084])
			blocks.push([x, x === l ? l + u / 2 + 0.084 : -w, -f - 0.06, -f + 0.06]);
	}
	const half = w - p.exit;
	const rear = b.here([p.exit, y, -d]);
	rail(rear, half, top - y, p.formal || p.store);
	for (const s of [-1, 1]) {
		leaf(
			rear.here([s * (half - 0.07) * 0.75, 0.021, 0.024]),
			(half - 0.07) / 2,
			s,
		);
		const stop = opening(p);
		blocks.push([
			s < 0 ? p.exit - half : p.exit + stop,
			s < 0 ? p.exit - stop : w,
			-d - 0.055,
			-d + 0.055,
		]);
	}
	b.box(
		l,
		w,
		top - 0.241,
		top - 0.07,
		-d - walk + 0.03,
		-d - walk + 0.17,
		soot,
	);
	for (const x of [l, w]) {
		post(b, x, -d - walk + 0.11, top - 0.13, 0.056);
		blocks.push([x - 0.06, x + 0.06, -d - walk + 0.05, -d - walk + 0.18]);
	}
	b.box(w, r, -0.012, 0, -d, 0, clay);
	cover(b, p);
	const lampX = merchant ? -w + 0.29 : door - 0.48;
	b.box(lampX - 0.025, lampX + 0.025, 2.47, 2.52, -0.02, 0.48, soot);
	b.box(lampX - 0.006, lampX + 0.006, 2.32, 2.49, 0.399, 0.411, iron);
	site.items.push({ name: "edo-lantern", at: [lampX, 1.75, 0.405] });
}

// The guest entrance and the earth-floored service entrance belong to separate bays.
function reception(b: Builder, site: Site) {
	const { p, blocks, floors } = site;
	const { guest: c, l, w, u, d, f, top, y } = p;
	const cuts = [l, -w, -u / 2, w];
	for (let i = 0; i < 3; i++) {
		const a = cuts[i]!,
			end = cuts[i + 1]!,
			x = (a + end) / 2,
			h = (end - a) / 2;
		divide(b.here([x, y, -f]), p, h);
		blocks.push(
			[a, x - h / 2 + 0.084, -f - 0.06, -f + 0.06],
			[x + h / 2 - 0.084, end, -f - 0.06, -f + 0.06],
		);
		if (i === 0) {
			wall(b.here([x, 0, -d]), 2 * h, p);
			blocks.push([a, end, -d - 0.07, -d + 0.07]);
		} else if (i === 1) {
			rail(b.here([x, y, -d]), h, top - y, true);
			for (let j = 0; j < 4; j++)
				leaf(
					b.here([a + ((j + 0.5) * u) / 2, y + 0.021, -d]),
					u / 2,
					j % 2 ? 1 : -1,
				);
			blocks.push([a, end, -d - 0.07, -d + 0.07]);
		}
		const front = b.here([x, y, 0]);
		rail(front, h, top - y, i < 2);
		for (let j = 0; j < (i === 2 ? 6 : 4); j++) {
			if (i === 0 && (j === 1 || j === 2)) continue;
			const frame = front.here([
				-h + ((j + 0.5) * u) / 2,
				0.021,
				j % 2 ? 0.021 : -0.021,
			]);
			leaf(frame, u / 2, j % 2 ? 1 : -1);
			if (i !== 1)
				lattice(frame, u / 4 - 0.04, 0.04, 1.89, 0.074, 0.077, wood, paper);
		}
		if (i > 0) blocks.push([a, end, -0.095, 0.12]);
	}
	for (const x of [-w, -u / 2]) {
		if (x !== -w) for (const z of [0, -f, -d]) post(b, x, z, top);
		for (const [from, to] of [
			[-f, 0],
			[-d, -f],
		] as const) {
			const h = (to - from) / 2;
			divide(b.here([x, y, to - h], Math.PI / 2), p, h);
			blocks.push(
				[x - 0.06, x + 0.06, from, from + h / 2 + 0.084],
				[x - 0.06, x + 0.06, to - h / 2 - 0.084, to],
			);
		}
	}
	for (const s of [-1, 1]) {
		const x = c + (s * u) / 2;
		post(b, x, 0, top, 0.098);
		for (const h of [y + 0.072, y + 1.84]) {
			b.box(x - 0.098, x + 0.098, h, h + 0.103, 0.094, 0.106, iron);
			for (const dx of [-0.069, 0.069])
				b.box(
					x + dx - 0.007,
					x + dx + 0.007,
					h + 0.043,
					h + 0.056,
					0.105,
					0.111,
					brass,
				);
		}
		blocks.push([s < 0 ? l : x - 0.1, s < 0 ? x + 0.1 : -w, -0.12, 0.12]);
		b.box(x - 0.095, x + 0.095, 0, y / 2 - 0.056, 0.07, 0.716, stone);
	}
	b.box(c - u * 0.71, c + u * 0.71, y / 2 - 0.085, y / 2, 0, 0.81, cedar);
	b.box(
		c - u * 0.71,
		c + u * 0.71,
		y / 2 - 0.084,
		y / 2 - 0.063,
		0.81,
		0.814,
		soot,
	);
	floors.push({ area: [c - u * 0.71, c + u * 0.71, 0, 0.81], height: y / 2 });
}

// Half-bay grid. An odd number of cells leaves one half mat beside the entrance.
export function mats(
	b: Builder,
	n: number,
	m: number,
	a: number,
	seed: number,
) {
	const rand = randomOf(seed, 11);
	function place(i: number, j: number, wide: number, deep: number) {
		const x = i * a,
			z = -j * a,
			w = wide * a,
			d = deep * a;
		b.box(x + 0.001, x + w - 0.001, -0.057, 0, z - d + 0.001, z - 0.001, {
			stuff: "cloth",
			seed: 201,
			tint: toned([0.793, 0.722, 0.531], 0.946 + 0.09 * rand()),
		});
		for (const t of [0, 1]) {
			const edge: Of = {
				stuff: "cloth",
				tint: [0.186, 0.236, 0.247],
				seed: 217,
			};
			if (wide > deep)
				b.box(
					x,
					x + w,
					-0.023,
					0.003,
					z - t * (d - 0.031) - 0.031,
					z - t * (d - 0.031),
					edge,
				);
			else
				b.box(
					x + t * (w - 0.031),
					x + t * (w - 0.031) + 0.031,
					-0.023,
					0.003,
					z - d,
					z,
					edge,
				);
		}
	}
	const tail = n % 2;
	if (tail)
		for (let j = 0; j < m; j += 2)
			place(0, m - j - Math.min(2, m - j), 1, Math.min(2, m - j));
	for (let i = tail; i < n; i += 2)
		for (let j = 0; j < m; j++) place(i, j, 2, 1);
}
