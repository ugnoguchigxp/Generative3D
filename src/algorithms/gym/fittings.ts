/** What hangs in a hall and on its walls: lamps, what shows the score, nets between the courts; the boards of a rink. */
import { type P, ringOf, within } from "../stadium/ring";
import { digits } from "../stadium/gate";
import { strip } from "../stadium/strips";
import { circle } from "../stadium/turf";
import { clamp, type V } from "../vector";
import type { Lamp } from "../venue/rig";
import { facing, type Of, type Where, type Writer } from "../venue/writer";
import type { Hall } from "./hall";
import { coal, iron, white } from "./looks";
import type { Laid } from "./rules";
import { spanAt } from "./roof";
import type { Shelf } from "./shelf";
import type { GymAsked } from "./values";

const lit: Of = ["glow", [0.1, 0.14, 0.2]];
const figure: Of = ["glow", [0.95, 0.85, 0.6]];
/** A screen with the score of a game that is not being played: two names' places, the time, and a strip under them. */
function face(
	out: Writer,
	where: Where,
	wide: number,
	high: number,
	y: number,
) {
	const h = wide / 2;
	out.block(where, [-h, y, 0], [h, y + high, 0.02], lit, "b");
	const size = high * 0.26;
	digits(out, where, 24, y + high * 0.42, size, 0.02, figure);
	for (const [s, n] of [
		[-1, 68],
		[1, 71],
	] as const) {
		const [c, d] = [Math.cos(where.turn), Math.sin(where.turn)];
		const x = s * wide * 0.3;
		const own: Where = {
			at: [where.at[0] + x * c, where.at[1], where.at[2] - x * d],
			turn: where.turn,
		};
		digits(out, own, n, y + high * 0.36, size * 1.35, 0.02, [
			"glow",
			[0.9, 0.9, 0.86],
		]);
		out.block(
			own,
			[-wide * 0.12, y + high * 0.8, 0.02],
			[wide * 0.12, y + high * 0.9, 0.03],
			["glow", s > 0 ? [0.55, 0.3, 0.27] : [0.3, 0.42, 0.56]],
			"b",
		);
	}
	out.block(
		where,
		[-h * 0.9, y + high * 0.08, 0.02],
		[h * 0.9, y + high * 0.17, 0.03],
		["glow", [0.24, 0.3, 0.38]],
		"b",
	);
}
export function scores(out: Writer, asked: GymAsked, hall: Hall) {
	const { roof, skin, up } = hall;
	if (asked.board === "none") return;
	const wide = asked.boardWide;
	if (asked.board === "centre") {
		const high = wide * 0.56;
		const [x, z] = [0, 0];
		const beam = roof.under([x, z]);
		const foot = Math.max(5, beam - high * 1.5 - 1.2);
		const h = wide / 2 + 0.25;
		// Four faces, a ring of light under them and a narrower one over them.
		out.box([-h, foot + high * 0.2, -h], [h, foot + high * 1.28, h], coal);
		for (let i = 0; i < 4; i++) {
			const turn = (i * Math.PI) / 2;
			const where: Where = {
				at: [Math.sin(turn) * h, 0, Math.cos(turn) * h],
				turn,
			};
			face(out, where, wide, high, foot + high * 0.24);
		}
		const ring = (r: number, y0: number, y1: number, of: Of) => {
			const line = circle([0, 0], r, 28);
			line.forEach((a, i) => {
				const b = line[(i + 1) % line.length]!;
				out.sheet(a, b, [y0, y1], [a[0] + b[0], a[1] + b[1]], of, [
					[a[0] / r, a[1] / r],
					[b[0] / r, b[1] / r],
				]);
			});
			for (const [y, up2] of [
				[y0, false],
				[y1, true],
			] as const)
				out.level([line], y, up2, coal);
		};
		ring(h * 0.86, foot, foot + high * 0.16, ["glow", [0.2, 0.28, 0.38]]);
		ring(h * 1.05, foot + high * 1.3, foot + high * 1.46, [
			"glow",
			[0.2, 0.28, 0.38],
		]);
		for (const s of [1, -1])
			for (const t of [1, -1])
				out.rod(
					[s * h * 0.7, foot + high * 1.46, t * h * 0.7],
					[s * h * 0.7, roof.at([s * h * 0.7, t * h * 0.7]), t * h * 0.7],
					0.05,
					coal,
					5,
					false,
				);
		return;
	}
	const high = wide * 0.5;
	const ends = asked.stage === "end" ? [1] : [1, -1];
	for (const s of ends) {
		const z = (s > 0 ? Math.max : Math.min)(...skin.map((p) => p[1])) - s * 0.3;
		const over = hall.regions.find(
			(it) => it.name === (s > 0 ? "near" : "far"),
		);
		const low = over ? over.high + 2.9 : up ? up + 2.6 : 3.6;
		const y = Math.max(
			low,
			Math.min(low + 1.5, roof.under([0, z]) - high - 0.6),
		);
		const where: Where = { at: [0, 0, z], turn: facing([0, -s]) };
		out.block(
			where,
			[-wide / 2 - 0.1, y - 0.1, -0.2],
			[wide / 2 + 0.1, y + high + 0.1, 0],
			coal,
			"b",
		);
		face(out, where, wide, high, y);
	}
}

/** Lamps in rows under the beams, and what light they give, a few for all of them. */
export function lampsOf(shelf: Shelf, asked: GymAsked, hall: Hall): Lamp[] {
	const { roof, shape, ring } = hall;
	const grand = asked.clear > 14;
	const each = grand ? 7.5 : clamp(asked.clear * 0.62, 4, 6.5);
	const over = grand ? ring.line(6, 0.17) : shape;
	const xs = over.map((p) => p[0]);
	const zs = over.map((p) => p[1]);
	const [wide, long] = [
		Math.max(...xs) - Math.min(...xs),
		Math.max(...zs) - Math.min(...zs),
	];
	const [n, m] = [
		Math.max(2, Math.round(wide / each)),
		Math.max(2, Math.round(long / each)),
	];
	const size = grand ? 0.9 : 0.55;
	const places: V[] = [];
	for (let i = 0; i < n; i++)
		for (let j = 0; j < m; j++) {
			const p: P = [((i + 0.5) / n - 0.5) * wide, ((j + 0.5) / m - 0.5) * long];
			if (!within(over, p)) continue;
			// (None where the screen hangs.)
			if (asked.board === "centre" && Math.hypot(...p) < asked.boardWide * 0.9)
				continue;
			places.push([p[0], roof.under(p) - 0.75, p[1]]);
		}
	for (const at of places)
		shelf.stand(
			"lamp",
			{ kind: "highbay", wide: size, high: 0.75, stuff: "alu" },
			"roof",
			at,
			0,
		);
	const lamps: Lamp[] = [];
	const [a, b] = long > 50 ? [2, 4] : [2, 3];
	for (let i = 0; i < a; i++)
		for (let j = 0; j < b; j++) {
			const p: P = [
				((i + 0.5) / a - 0.5) * wide * 0.9,
				((j + 0.5) / b - 0.5) * long * 0.9,
			];
			const high = roof.under(p) - 0.9;
			lamps.push({
				of: "room",
				at: [p[0], high, p[1]],
				to: [p[0] * 0.7, 0, p[1] * 0.8],
				colour: [1, 0.97, 0.91],
				strength: high * high * (900 / (a * b)),
				spread: 1.15,
			});
		}
	return lamps;
}

/** Nets that hang from the beams between one court and the next. */
export function partings(out: Writer, asked: GymAsked, hall: Hall, own?: Laid) {
	if (asked.nets === "none" || !own || own.courts.length < 2) return;
	const { roof, free } = hall;
	const { courts } = own;
	const of: Of = ["net", [0.42, 0.55, 0.47]];
	const lines = (axis: "x" | "z") => {
		const all = [
			...new Set(courts.map((it) => Math.round(it[axis] * 100) / 100)),
		].sort((a, b) => a - b);
		return all.slice(1).map((v, i) => (v + all[i]!) / 2);
	};
	const hang = (a: P, b: P) => {
		const y = Math.min(roof.under(a), roof.under(b)) - 0.1;
		for (const s of [1, -1])
			out.sheet(a, b, [0.05, y], [s * (b[1] - a[1]), -s * (b[0] - a[0])], of);
		out.rod([a[0], y, a[1]], [b[0], y, b[1]], 0.025, iron, 5, false);
	};
	for (const z of lines("z")) {
		const span = spanAt(free.shape, z);
		if (span)
			hang([Math.max(free.x0, span[0]), z], [Math.min(free.x1, span[1]), z]);
	}
	for (const x of lines("x")) {
		const span = spanAt(free.shape, x, "z");
		if (span)
			hang([x, Math.max(free.z0, span[0])], [x, Math.min(free.z1, span[1])]);
	}
}

/** A rink: ice, its lines, and the boards with glass on them all round. */
export function rink(
	out: Writer,
	{ courts: [at], size: [wide, long] }: Laid,
	match: boolean,
	area: (shape: readonly P[], layer: number, of: Of) => void,
) {
	if (!at) return;
	const put = ([x, z]: P): P =>
		at.across ? [at.x + z, at.z - x] : [at.x + x, at.z + z];
	const [w, l] = [wide / 2, long / 2];
	const ring = ringOf(
		(
			[
				[-w, l],
				[w, l],
				[w, -l],
				[-w, -l],
			] as P[]
		)
			.map(put)
			.sort((a, b) => Math.atan2(a[0], a[1]) - Math.atan2(b[0], b[1])),
		8.5,
	);
	const ice: Of = ["glass", [0.83, 0.88, 0.9]];
	area(ring.line(0), 1, ice);
	const [red, blue]: [Of, Of] = [
		["plaster", [0.65, 0.3, 0.29]],
		["plaster", [0.3, 0.42, 0.6]],
	];
	const bar = (z: number, thick: number, of: Of, half = w) =>
		area(
			(
				[
					[-half, z - thick / 2],
					[half, z - thick / 2],
					[half, z + thick / 2],
					[-half, z + thick / 2],
				] as P[]
			).map(put),
			2,
			of,
		);
	const loop = (middle: P, r: number, of: Of, from = 0, to = Math.PI * 2) => {
		const many = Math.ceil(((to - from) * r) / 0.7);
		for (let i = 0; i < many; i++) {
			const spot = (k: number, far: number): P => {
				const a = from + ((to - from) * k) / many;
				return put([
					middle[0] + far * Math.sin(a),
					middle[1] + far * Math.cos(a),
				]);
			};
			area(
				[spot(i, r), spot(i + 1, r), spot(i + 1, r - 0.05), spot(i, r - 0.05)],
				3,
				of,
			);
		}
	};
	if (match) {
		bar(0, 0.3, red);
		for (const s of [1, -1]) {
			bar(s * (l - 22.86), 0.3, blue);
			// (Behind the goals the boards bend in.)
			const d = 8.5 - 4;
			bar(s * (l - 4), 0.05, red, w - 8.5 + Math.sqrt(8.5 ** 2 - d ** 2));
			for (const t of [1, -1]) {
				loop([t * 7, s * (l - 10)], 4.5, red);
				area(circle(put([t * 7, s * (l - 10)]), 0.3, 14), 3, red);
				area(circle(put([t * 7, s * (l - 24.36)]), 0.3, 14), 3, red);
			}
			area(
				circle(
					[0, s * (l - 4.03)],
					1.8,
					14,
					s > 0 ? Math.PI / 2 : -Math.PI / 2,
					s > 0 ? (Math.PI * 3) / 2 : Math.PI / 2,
				).map(put),
				2,
				["glass", [0.55, 0.7, 0.82]],
			);
		}
		loop([0, 0], 4.5, blue);
		area(circle(put([0, 0]), 0.15, 12), 4, blue);
	}
	const all = [0, ring.long] as const;
	strip(out, ring, all, [0, 0], [0, 1.07], "in", white);
	strip(out, ring, all, [-0.006, 0], [-0.006, 0.2], "in", [
		"plaster",
		[0.76, 0.62, 0.3],
	]);
	strip(out, ring, all, [0.12, 0], [0.12, 1.07], "out", white);
	strip(out, ring, all, [0, 1.07], [0.12, 1.07], "up", [
		"plaster",
		[0.3, 0.42, 0.6],
	]);
	const clear: Of = ["net", [0.72, 0.8, 0.82]];
	for (const way of ["in", "out"] as const)
		strip(out, ring, all, [0.06, 1.07], [0.06, match ? 2.9 : 1.9], way, clear);
	const posts = Math.round(ring.long / 2.4);
	for (let i = 0; i < posts; i++) {
		const { at: p } = ring.at((ring.long * i) / posts, 0.06);
		out.rod(
			[p[0], 1.07, p[1]],
			[p[0], match ? 2.9 : 1.9, p[1]],
			0.02,
			iron,
			4,
			false,
		);
	}
}
