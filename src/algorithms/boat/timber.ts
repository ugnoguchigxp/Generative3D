import { mix, type V } from "../vector";
import { both, rail, slab, launch } from "./outfit";
import { bone, brass, glass, iron, teak, type Painter } from "./paint";
import { rib } from "./structure";
import type { ShipPlan } from "./ship";

const gold: V = [0.825, 0.454, 0.091],
	green: V = [0.026, 0.132, 0.107],
	pitch: V = [0.017, 0.013, 0.011],
	oak: V = [0.206, 0.078, 0.024];
const honey: V = [0.668, 0.312, 0.062];

function frieze(p: Painter, x: number, y: number, a: number, b: number) {
	const s = Math.sign(x);
	p.box(green, [x, y, (a + b) / 2], [0.167, 1.023, b - a]);
	for (const h of [-0.552, 0.554])
		p.box(gold, [x, y + h, (a + b) / 2], [0.219, 0.102, b - a]);
	const count = Math.ceil((b - a) / 1.534),
		dz = (b - a) / count;
	for (let i = 0; i < count; i++) {
		const z = a + dz * (i + 0.5);
		const pt = (v: number, t: number): V => [x + s * 0.111, y + v, z + t * dz];
		p.panel(gold, pt(0.49, 0), pt(0, -0.461), pt(-0.49, 0), pt(0, 0.461));
		p.pipe(green, [x, y, z], [x + s * 0.148, y, z], 0.249, 6);
	}
}

/** Gilded mullions and transoms run all the way around the projecting stern gallery. */
function gallery(p: Painter, plan: ShipPlan) {
	const {
		sails,
		asked: { long },
		deck: { floor: y },
		houses,
	} = plan;
	if (!sails) return;
	const castle = sails.rows === 0,
		room = houses[0]!;
	const w = room.half + 0.411;
	const back = -0.499 * long,
		end = back + long * (castle ? 0.164 : 0.093);
	const height = castle ? 1.833 : 1.962,
		rows = castle ? 1 : 3;
	for (let r = 0; r < rows; r++) {
		const H = y + 0.323 - (rows - r - 1) * height,
			R = w - 0.252 * (rows - r - 1);
		slab(p, oak, [0, H, (back + end) / 2], 2 * R, end - back, height, 0.317);
		for (const v of [0, height - 0.184])
			slab(
				p,
				gold,
				[0, H + v, (back + end) / 2],
				2 * R + 0.274,
				end - back + 0.267,
				0.202,
				0.263,
			);
		for (const s of both) {
			const X = s * R;
			const n = castle ? 4 : 5;
			const bay = (end - back - 0.48) / n;
			for (let k = 0; k < n; k++) {
				const Z = back + 0.24 + bay * (k + 0.5);
				p.box(glass, [X, H + 0.95, Z], [0.092, 1.264, bay * 0.863]);
				for (const t of [-0.47, 0, 0.47])
					p.box(
						gold,
						[X + s * 0.076, H + 0.95, Z + bay * t],
						[0.129, 1.42, t === 0 ? 0.047 : 0.089],
					);
				p.box(brass, [X + s * 0.11, H + 1.141, Z], [0.14, 0.077, bay]);
			}
			const nBack = Math.ceil(R / 1.09);
			for (let i = 0; i < nBack; i++) {
				const a = (s * (i + 0.5) * (R - 0.149)) / nBack;
				const b = (R - 0.149) / nBack;
				p.box(glass, [a, H + 0.957, back - 0.031], [b * 0.79, 1.356, 0.112]);
				for (const v of [-0.46, 0, 0.46])
					p.box(
						gold,
						[a + b * v, H + 0.923, back - 0.097],
						[v ? 0.105 : 0.041, 1.527, 0.142],
					);
				p.box(gold, [a, H + 1.166, back - 0.115], [b, 0.082, 0.153]);
			}
		}
	}
	for (const s of both) {
		if (castle) frieze(p, s * w, y + 2.835, back, end);
		if (!castle) {
			const arch = (t: number): V => [
				s * (w + 0.058),
				y + 2.25 + 0.764 * Math.sin(t * Math.PI),
				mix(back, end, t),
			];
			for (let j = 0; j < 16; j++)
				p.pipe(gold, arch(j / 16), arch((j + 1) / 16), 0.118, 7);
			for (let j = 1; j <= 9; j++) {
				const [, height, dz] = arch(j / 10);
				p.pipe(brass, [s * w, y + 2.16, dz], [s * w, height, dz], 0.095, 7);
			}
		}
		for (let k = 0; k < 4; k++) {
			const Z = back + 0.811 + (k * (end - back - 1.73)) / 3;
			p.pipe(
				brass,
				[s * (w - 0.45), y + 0.336 - height * (rows - 1), Z],
				[s * (w - 1.278), y - 1.335 - height * (rows - 1), Z + 0.648],
				0.241,
				8,
			);
		}
		const X = s * (w - 0.517),
			Z = back + 0.64;
		p.pipe(hewn, [X, y + 2.196, Z], [X, y + 5.009, Z], 0.197, 10);
		p.pipe(brass, [X, y + 4.709, Z], [X, y + 5.656, Z], 0.494, 8, 0.699);
		p.pipe(bone, [X, y + 4.766, Z], [X, y + 5.559, Z], 0.564, 8, 0.702);
		p.pipe(gold, [X, y + 5.53, Z], [X, y + 5.91, Z], 0.834, 8, 0.102);
	}
}
const hewn: V = [0.141, 0.043, 0.013];

export function broadside(p: Painter, upper: Painter, plan: ShipPlan) {
	const {
		sails,
		asked: { long: L, wide, freeboard: F },
		deck: { floor: Y },
		sections,
	} = plan;
	if (!sails) return;
	const early = sails.rows === 0,
		beam = wide / 2;
	const z = (f: number) => L * (f - 0.5);
	// Sections locate every band on the curved hull and keep the ports flush with it.
	for (const s of both) {
		const side = (t: number, f: number, offset: number): V => {
			const Z = z(t),
				k = Math.max(
					1,
					sections.findIndex((v) => v.z >= Z),
				),
				a = sections[k - 1]!,
				b = sections[k]!,
				q = (Z - a.z) / (b.z - a.z);
			const h = mix(a.top, b.top, q),
				keel = mix(a.keel, b.keel, q);
			const up = Math.pow(
				Math.max(0.001, 1 - ((1 - f) * F) / (h - keel)),
				1 / 1.45,
			);
			const A = rib(a, s * up),
				B = rib(b, s * up);
			return [
				mix(A[0], B[0], q) + s * offset,
				mix(A[1], B[1], q),
				mix(A[2], B[2], q),
			];
		};
		const band = (f: number, half: number, tint: V, offset: number) => {
			for (let i = 0; i < 48; i++) {
				const a = i / 48,
					b = (i + 1) / 48;
				p.panel(
					tint,
					side(a, f - half, offset),
					side(a, f + half, offset),
					side(b, f + half, offset),
					side(b, f - half, offset),
				);
			}
		};
		if (early) {
			for (let i = 1; i < 18; i++) band(i / 18, 0.0047, hewn, 0.053);
			for (const f of [0.168, 0.357, 0.55, 0.761, 0.941]) {
				band(f, 0.028, hewn, 0.081);
				band(f, 0.012, teak, 0.116);
			}
			for (let i = 1; i < 12; i++) {
				const t = i / 12;
				for (let k = 0; k < 8; k++)
					p.pipe(
						teak,
						side(t, k / 8, 0.127),
						side(t, (k + 1) / 8, 0.127),
						0.226,
						6,
					);
			}
		} else {
			band(0.047, 0.051, [0.512, 0.181, 0.061], 0.066);
			for (let r = 0; r < sails.rows; r++) {
				const f = 0.217 + r * 0.289;
				band(f, 0.093, [0.856, 0.496, 0.128], 0.121);
				for (const u of [-0.099, 0.099]) band(f + u, 0.0097, honey, 0.145);
				for (let i = 0; i < sails.ports; i++) {
					const t = 0.117 + ((i + (r % 2) * 0.407) * 0.758) / (sails.ports - 1);
					const [x, y, Z] = side(t, f, 0.217);
					const at = (dx: number, dy: number): V => [x + s * dx, y + dy, Z];
					const w = Math.min(1.29, 0.024 * L),
						h = 0.149 * F;
					p.box(pitch, at(0, 0), [0.268, h, w]);
					p.box(hewn, at(0.111, h * 0.474), [0.468, 0.114, w + 0.099]);
					p.pipe(iron, at(0, -0.076), at(0.432, -0.076), 0.367, 10, 0.293);
					p.pipe(pitch, at(0.429, -0.076), at(0.468, -0.076), 0.211, 10);
				}
			}
		}
		for (let i = 0; i < 48; i++) {
			const a = i / 48,
				b = (i + 1) / 48;
			const point = (t: number, h: number): V => {
				const [x, y, Z] = side(t, 1, 0.04);
				return [x, y + h, Z];
			};
			p.panel(
				early ? oak : plan.tint,
				point(a, 0.018),
				point(b, 0.018),
				point(b, 0.593),
				point(a, 0.593),
			);
			for (const h of [0.018, 0.564, 1.083])
				p.pipe(h === 0.564 ? gold : teak, point(a, h), point(b, h), 0.119, 7);
		}
		// Carved volutes join the head rails under the bowsprit.
		const [, , stem] = side(1, 1, 0);
		const base = side(1, 0.795, 0.061);
		for (const k of [0, 1]) {
			const scroll = (f: number): V => {
				const turn = (f * 2.42 - 0.72) * Math.PI;
				const r = (1 - 0.867 * f) * (k ? 0.491 : 0.693);
				return [
					base[0] + s * (0.152 + k * 0.078),
					base[1] + 0.21 + k * 0.641 + r * Math.sin(turn),
					stem + 0.94 + k * 0.255 + r * Math.cos(turn),
				];
			};
			p.pipe(brass, side(0.981, 0.734 + 0.104 * k, 0.177), scroll(0), 0.263, 9);
			for (let j = 0; j < 24; j++)
				p.pipe(
					gold,
					scroll(j / 24),
					scroll((j + 1) / 24),
					0.207 - j * 0.004,
					8,
				);
		}
		// Swept head rails and the scroll below the bowsprit.
		for (const f of [0.54, 0.674, 0.836]) {
			const chin = (t: number): V => {
				const [x, y, a] = side(0.891 + 0.109 * t, f, 0.163);
				return [
					x,
					y + 0.39 * Math.sin(t * 2.1 * Math.PI) + t * t * 0.76,
					a + t ** 3 * 0.981,
				];
			};
			for (let i = 0; i < 23; i++)
				p.pipe(gold, chin(i / 23), chin((i + 1) / 23), 0.134, 7);
		}
	}
	gallery(upper, plan);
	const a = z(0.746),
		b = z(0.926),
		H = Y + (early ? 4.36 : 1.379);
	const w = beam * 0.823;
	const steps = Math.ceil((H + 0.232 - Y) / 0.247);
	const stair = (i: number, x: number): V => [
		x,
		Y + ((H + 0.232 - Y) * i) / steps,
		a + 0.061 - 0.182 * (steps - i),
	];
	for (let i = 1; i <= steps; i++)
		p.box(teak, stair(i, 0), [1.447, 0.096, 0.258]);
	for (const s of both) {
		const bottom = stair(0, s * 0.72),
			top = stair(steps, s * 0.72);
		p.pipe(hewn, bottom, top, 0.141, 8);
		const raised = (point: V): V => [point[0], point[1] + 0.893, point[2]];
		for (const v of [bottom, top]) p.pipe(teak, v, raised(v), 0.106, 7);
		p.pipe(teak, raised(bottom), raised(top), 0.094, 8);
	}
	slab(
		p,
		early ? oak : plan.tint,
		[0, Y, (a + b) / 2],
		2 * w,
		b - a,
		H - Y,
		1.777,
	);
	slab(p, teak, [0, H, (a + b) / 2], 2 * w + 0.314, b - a + 0.22, 0.232, 1.88);
	for (const s of both) {
		rail(p, [s * w, H + 0.24, a + 1], [s * w, H + 0.24, b - 1], teak);
		if (early) {
			frieze(p, s * w, H - 0.673, a + 0.718, b - 0.718);
			for (const f of [0.313, 0.503, 0.697]) {
				const dz = mix(a, b, f);
				p.box(pitch, [s * w, Y + 1.81, dz], [0.117, 1.208, 0.707]);
				for (const d of both)
					p.box(
						teak,
						[s * (w + 0.063), Y + 1.809, dz + d * 0.381],
						[0.107, 1.31, 0.092],
					);
				p.box(brass, [s * (w + 0.102), Y + 1.197, dz], [0.174, 0.084, 0.916]);
				const arch = (i: number): V => [
					s * (w + 0.063),
					Y + 2.405 + 0.437 * Math.sin((i * Math.PI) / 12),
					dz + 0.39 * Math.cos((i * Math.PI) / 12),
				];
				for (let i = 0; i < 12; i++)
					p.pipe(teak, arch(i), arch(i + 1), 0.114, 7);
			}
			for (let i = 0; i < 5; i++) {
				const Z = mix(a + 0.834, b - 0.834, i / 4);
				p.pipe(
					hewn,
					[s * (w - 0.397), Y, Z],
					[s * (w + 0.189), H - 0.923, Z],
					0.349,
					7,
				);
				p.box(oak, [s * w, H + 0.711, Z], [0.389, 0.953, 0.666]);
				p.box(gold, [s * w, H + 1.146, Z], [0.447, 0.136, 0.693]);
			}
		}
		const x = s * (beam - 1.72),
			Z = z(0.612),
			length = 0.15 * L;
		const hoist = 1.491 - length * 0.125;
		launch(p, [x, Y + hoist, Z], length, false);
		for (const k of both) {
			const d = Z + k * 0.317 * length;
			p.pipe(teak, [x + s * 1.056, Y, d], [x + s * 1.056, Y + 2.316, d], 0.174);
			p.pipe(teak, [x + s * 1.056, Y + 2.316, d], [x, Y + 2.67, d], 0.157);
			p.pipe(
				pitch,
				[x, Y + 2.67, d],
				[x, Y + hoist + length * 0.134, d],
				0.057,
				6,
			);
		}
	}
	rail(
		p,
		[-w + 0.81, H + 0.23, b - 0.41],
		[w - 0.81, H + 0.23, b - 0.41],
		teak,
	);
	for (let i = 0; i < 5; i++) {
		const Z = z(0.6) + 0.274 * (i - 2);
		p.box(hewn, [0, Y + 0.354, Z], [2.131, 0.653, 0.265]);
		p.box(teak, [0, Y + 0.724, Z], [2.222, 0.128, 0.268]);
	}
	for (let i = 0; i <= 9; i++) {
		const x = (i - 4.5) * 0.231;
		p.box(hewn, [x, Y + 0.822, z(0.6)], [0.073, 0.085, 1.414]);
	}
}
