/** Draws what is played on: grass, earth, the lines of each sport by its rules, the mound, the track. */
import type { V } from "../vector";
import { type Of, toned, type Writer } from "../venue/writer";
import { ball, type Field, fenceAt, foot, track } from "./field";
import { chalk, earth, grass, mown, paving, running, sand } from "./looks";
import { away, clipped, type P, Ring } from "./ring";
import type { StadiumAsked } from "./values";

/** Each thing that lies on another is a little higher, so that from afar one still sees which is on top. */
const LAYER = 0.014;
export const circle = (
	[x, z]: P,
	r: number,
	many = 32,
	from = 0,
	to = Math.PI * 2,
): P[] =>
	Array.from({ length: many + (to - from < 6.28 ? 1 : 0) }, (_, i) => {
		const a = from + ((to - from) * i) / many;
		return [x + r * Math.sin(a), z + r * Math.cos(a)];
	});
export class Painter {
	constructor(
		private readonly out: Writer,
		private readonly base = 0,
		/** How much higher each layer is: less where nobody looks from far away. */
		private readonly step = LAYER,
	) {}
	area(shape: readonly P[], layer: number, of: Of) {
		if (shape.length > 2)
			this.out.level([shape], this.base + layer * this.step, true, of);
	}
	/** Mown one way and the other, in bands across. */
	striped(
		shape: readonly P[],
		layer: number,
		axis: "x" | "z",
		wide: number,
		a: Of,
		b: Of,
	) {
		const i = axis === "x" ? 0 : 1;
		const all = shape.map((p) => p[i]);
		const [low, high] = [Math.min(...all), Math.max(...all)];
		const plus: P = axis === "x" ? [1, 0] : [0, 1];
		const minus: P = axis === "x" ? [-1, 0] : [0, -1];
		for (let k = Math.floor(low / wide); k * wide < high; k++) {
			const part = clipped(
				clipped(shape, plus, (k + 1) * wide),
				minus,
				-k * wide,
			);
			this.area(
				part.filter((p, j) => away(p, part[(j + 1) % part.length]!) > 1e-4),
				layer,
				k % 2 ? a : b,
			);
		}
	}
	line(a: P, b: P, layer: number, wide: number = foot.line, of: Of = chalk) {
		const long = away(a, b) || 1;
		const [x, z] = [
			((b[1] - a[1]) / long) * (wide / 2),
			(-(b[0] - a[0]) / long) * (wide / 2),
		];
		this.area(
			[
				[a[0] + x, a[1] + z],
				[b[0] + x, b[1] + z],
				[b[0] - x, b[1] - z],
				[a[0] - x, a[1] - z],
			],
			layer,
			of,
		);
	}
	path(
		points: readonly P[],
		layer: number,
		wide?: number,
		shut = false,
		of?: Of,
	) {
		points.forEach((p, i) => {
			const q = points[i + 1] ?? (shut ? points[0] : undefined);
			if (q) this.line(p, q, layer, wide, of);
		});
	}
	box([x0, z0]: P, [x1, z1]: P, layer: number, wide?: number) {
		// (The lines belong to what they bound, and close at the corners.)
		const h = (wide ?? foot.line) / 2;
		this.line([x0 - h, z0], [x1 + h, z0], layer, wide);
		this.line([x0 - h, z1], [x1 + h, z1], layer, wide);
		this.line([x0, z0], [x0, z1], layer, wide);
		this.line([x1, z0], [x1, z1], layer, wide);
	}
}

/** All the ground that one may play on, seen from home: to the fence, or the stands. */
export function groundOf({ ring, fence }: Field, less = 0): P[] {
	const line = ring.line(0);
	const out: P[] = [];
	const far = (x: number, z: number) => {
		for (let i = 0; i < line.length; i++) {
			const [a, b] = [line[i]!, line[(i + 1) % line.length]!];
			const d: P = [b[0] - a[0], b[1] - a[1]];
			const over = x * d[1] - z * d[0];
			if (Math.abs(over) < 1e-9) continue;
			const t = (a[0] * d[1] - a[1] * d[0]) / over;
			const k = (a[0] * z - a[1] * x) / over;
			if (t > 0 && k >= -1e-6 && k <= 1 + 1e-6) return t;
		}
		return 0;
	};
	const angles = [
		...Array.from({ length: 120 }, (_, i) => -Math.PI + (i * Math.PI) / 60),
		...fence.map(({ at }) => Math.atan2(at[0], -at[1])),
	].toSorted((a, b) => a - b);
	for (const [i, a] of angles.entries()) {
		if (i && a - angles[i - 1]! < 1e-4) continue;
		const [x, z] = [Math.sin(a), -Math.cos(a)];
		const r =
			Math.min(
				far(x, z),
				Math.abs(a) <= Math.PI / 4 + 1e-6 ? fenceAt(fence, [x, z]) : Infinity,
			) - less;
		out.push([x * r, z * r]);
	}
	return out;
}
const d = Math.SQRT1_2;
/** A place by the base lines: so far along, and so far out into foul ground. */
export const beside = (along: number, off: number, s: number): P => [
	s * (along * d + off * d),
	-along * d + off * d,
];

export function diamond(
	out: Writer,
	asked: StadiumAsked,
	field: Field,
	/** Laid out for something else today: the bases are taken up, and a mound that can sinks. */
	cleared: boolean,
) {
	const flat = cleared && asked.mound === "sinks";
	const paint = new Painter(out);
	const made = asked.turf === "artificial";
	const [a, b]: [Of, Of] = made
		? [toned(grass, 1.02), toned(grass, 1.1)]
		: [grass, mown];
	const bare = asked.turf === "earth";
	paint.area(field.ring.line(0), 0, asked.fence ? paving : a);
	const whole = groundOf(field);
	if (asked.fence)
		paint.area(
			whole,
			1,
			made
				? ["earth", [0.55, 0.38, 0.32]]
				: asked.kind === "sandlot"
					? sand
					: earth,
		);
	const inner = groundOf(field, asked.fence ? 4.6 : 0);
	if (bare) paint.area(inner, 2, sand);
	else paint.striped(inner, 2, "x", 6.5, a, b);
	const soil: Of =
		asked.infield === "earth"
			? asked.kind === "sandlot"
				? sand
				: ["earth", [0.45, 0.35, 0.28]]
			: earth;
	const plate: P = [0, -ball.plate];
	const base = ball.base;
	if (asked.infield === "cutouts") {
		for (const at of [
			[base * d, -base * d],
			[0, -base * 2 * d],
			[-base * d, -base * d],
		] as P[]) {
			const towards = Math.atan2(-at[0], plate[1] - at[1]);
			paint.area(
				[at, ...circle(at, 3.6, 10, towards - 0.95, towards + 0.95)],
				3,
				soil,
			);
		}
	} else if (!bare) {
		// The skin: a round edge behind the bases, straight ones beside the lines.
		const by = asked.infield === "earth" ? 9 : 1.6;
		const edge = circle(plate, ball.skin, 60).filter(
			([x, z]) => z + Math.abs(x) < by * Math.SQRT2 && z < -6,
		);
		const right = edge.toSorted((p, q) => q[0] - p[0]);
		const back: P[] =
			asked.infield === "earth"
				? [
						[-12, 7],
						[0, 9],
						[12, 7],
					]
				: [beside(0, by, -1), beside(0, by, 1)];
		paint.area([...back, ...right], 3, soil);
		if (asked.infield === "grass") {
			const square: P[] = [
				[0, -1.9 * Math.SQRT2],
				[base * d - 1.9 * Math.SQRT2, -base * d],
				[0, -base * 2 * d + 1.9 * Math.SQRT2],
				[-base * d + 1.9 * Math.SQRT2, -base * d],
			];
			paint.striped(square, 4, "x", 6.5, a, b);
		}
	}
	paint.area(circle([0, 0.4], ball.home, 40), 5, soil);
	for (const s of [1, -1])
		paint.area(
			circle([s * 11.3, 3.2], 0.76, 20),
			5,
			made ? soil : toned(soil, 1.1),
		);
	// The mound: a low round hill with the plate on it.
	if (flat) paint.area(circle(plate, ball.moundRound, 32), 5, a);
	else {
		const foot2 = circle(plate, ball.moundRound, 32);
		const top = circle(plate, 0.9, 32);
		const low = 4 * LAYER;
		for (let i = 0; i < 32; i++) {
			const j = (i + 1) % 32;
			const p = (q: P, y: number): V => [q[0], y, q[1]];
			out.face(
				[
					p(foot2[i]!, low),
					p(foot2[j]!, low),
					p(top[j]!, ball.moundHigh),
					p(top[i]!, ball.moundHigh),
				],
				[0, 1, 0],
				soil,
			);
		}
		out.level([top], ball.moundHigh, true, soil);
		out.box(
			[-0.305, 0.2, plate[1] - 0.15],
			[0.305, ball.moundHigh + 0.012, plate[1]],
			chalk,
			"d",
		);
	}
	// Lines, 7.6 cm by the rules, a little broader to be seen from the stands.
	const wide = 0.11;
	for (const s of [1, -1]) {
		const far = s > 0 ? asked.rightLine : asked.leftLine;
		paint.line(beside(1.3, 0, s), beside(far, 0, s), 7, wide);
		// The running lane, and the coach's box.
		if (s > 0)
			paint.path(
				[
					beside(base / 2, 0, s),
					beside(base / 2, 0.91, s),
					beside(base, 0.91, s),
				],
				7,
				wide,
			);
		paint.path(
			[
				beside(base - 6.1, 7.6, s),
				beside(base - 6.1, 4.57, s),
				beside(base, 4.57, s),
				beside(base, 7.6, s),
			],
			7,
			wide,
		);
		// The batter's box, 1.22 by 1.83.
		const near = s * (0.216 + 0.152);
		paint.box(
			[Math.min(near, near + s * 1.22), -0.7],
			[Math.max(near, near + s * 1.22), 1.13],
			7,
			0.09,
		);
	}
	paint.area(
		[
			[-0.216, -0.216],
			[0.216, -0.216],
			[0.216, 0],
			[0, 0.216],
			[-0.216, 0],
		],
		8,
		chalk,
	);
	if (!cleared)
		for (const [x, z] of [
			beside(base - 0.19, -0.19, 1),
			[0, -base * 2 * d],
			beside(base - 0.19, -0.19, -1),
		] as P[])
			out.block(
				{ at: [x, 0, z], turn: Math.PI / 4 },
				[-0.19, 0, -0.19],
				[0.19, 0.11, 0.19],
				chalk,
				"d",
			);
}

/** The lines of football, of its full size or for futsal, round a place. */
export function marks(
	paint: Painter,
	[x, z]: P,
	wide: number,
	long: number,
	small: boolean,
	layer = 6,
) {
	const [w, l] = [wide / 2, long / 2];
	const line = small ? 0.08 : foot.line;
	const at = (a: number, b: number): P => [x + a, z + b];
	const arc = (c: P, r: number, from: number, to: number, many = 20) =>
		paint.path(circle(c, r, many, from, to), layer, line);
	paint.box(at(-w, -l), at(w, l), layer, line);
	paint.line(at(-w, 0), at(w, 0), layer, line);
	const r = small ? 3 : foot.circle;
	paint.path(circle(at(0, 0), r, 40), layer, line, true);
	paint.area(circle(at(0, 0), 0.12, 10), layer, chalk);
	for (const s of [1, -1]) {
		const end = s * l;
		const inward = s > 0 ? Math.PI : 0;
		if (small) {
			for (const side of [1, -1]) {
				const turn = (side * s * Math.PI) / 2;
				arc(
					at(side * 1.58, end),
					6,
					Math.min(inward, inward - turn),
					Math.max(inward, inward - turn),
					12,
				);
			}
			paint.line(at(-1.58, end - s * 6), at(1.58, end - s * 6), layer, line);
			for (const far of [6, 10])
				paint.area(circle(at(0, end - s * far), 0.09, 10), layer, chalk);
		} else {
			const [half, deep] = [foot.goal[0] / 2 + foot.area, foot.area];
			paint.path(
				[
					at(-half, end),
					at(-half, end - s * deep),
					at(half, end - s * deep),
					at(half, end),
				],
				layer,
				line,
			);
			const [h2, d2] = [foot.goal[0] / 2 + foot.goalArea, foot.goalArea];
			paint.path(
				[
					at(-h2, end),
					at(-h2, end - s * d2),
					at(h2, end - s * d2),
					at(h2, end),
				],
				layer,
				line,
			);
			paint.area(circle(at(0, end - s * foot.spot), 0.13, 10), layer, chalk);
			const half2 = Math.acos((deep - foot.spot) / foot.circle);
			arc(
				at(0, end - s * foot.spot),
				foot.circle,
				inward - half2,
				inward + half2,
			);
		}
		for (const side of [1, -1]) {
			const c = small ? 0.25 : foot.corner;
			const turn = side * s > 0 ? -Math.PI / 2 : Math.PI / 2;
			arc(
				at(side * w, end),
				c,
				Math.min(inward, inward - turn * 1),
				Math.max(inward, inward - turn * 1),
				6,
			);
		}
	}
}
export function goal(
	out: Writer,
	[x, z]: P,
	s: number,
	small: boolean,
	net: Of,
	post: Of = chalk,
) {
	const [w, h] = small ? [3, 2] : foot.goal;
	const deep = small ? 1 : 2;
	const r = 0.06;
	const p = (a: number, y: number, b: number): V => [x + a, y, z + s * b];
	const half = w / 2 + r;
	for (const a of [-half, half]) {
		out.rod(p(a, 0, 0), p(a, h + r, 0), r, post, 8, false);
		out.rod(p(a, 0, deep), p(a, h * 0.9, deep * 0.9), 0.03, post, 5, false);
		out.rod(p(a, h + r, 0), p(a, h * 0.9, deep * 0.9), 0.03, post, 5, false);
		for (const way of [1, -1])
			out.face(
				[p(a, 0, 0), p(a, 0, deep), p(a, h * 0.9, deep * 0.9), p(a, h, 0)],
				[way, 0, 0],
				net,
			);
	}
	out.rod(p(-half, h + r, 0), p(half, h + r, 0), r, post, 8, true);
	for (const way of [1, -1]) {
		out.face(
			[
				p(-half, 0, deep),
				p(half, 0, deep),
				p(half, h * 0.9, deep * 0.9),
				p(-half, h * 0.9, deep * 0.9),
			],
			[0, 0, way],
			net,
		);
		out.face(
			[
				p(-half, h, 0),
				p(half, h, 0),
				p(half, h * 0.9, deep * 0.9),
				p(-half, h * 0.9, deep * 0.9),
			],
			[0, way, 0],
			net,
		);
	}
}
export function footballField(out: Writer, asked: StadiumAsked, field: Field) {
	const paint = new Painter(out);
	const { pitchLong, pitchWide, lanes, side, end } = asked;
	const [w, l] = [pitchWide / 2, pitchLong / 2];
	const line = field.ring.line(0);
	const made = asked.turf === "artificial";
	const [a, b]: [Of, Of] =
		asked.turf === "earth"
			? [sand, toned(sand, 1.03)]
			: made
				? [toned(grass, 1.02), toned(grass, 1.1)]
				: [grass, mown];
	const around: Of =
		asked.kind === "pitch"
			? toned(grass, 0.92)
			: ["plaster", [0.37, 0.45, 0.37]];
	if (lanes) {
		const out2 = track.kerb + lanes * track.lane;
		const oval = (r: number) =>
			new Ring(
				[
					[0, track.straight / 2],
					[0, -track.straight / 2],
				],
				r,
			).line(0, 0.07);
		paint.area(line, 0, ["stone", [0.45, 0.46, 0.45]]);
		paint.area(oval(out2), 1, running);
		// The straight goes on before the start and after the finish.
		paint.area(
			[
				[track.kerb + 0.02, -62],
				[out2, -62],
				[out2, 62],
				[track.kerb + 0.02, 62],
			],
			1.5,
			running,
		);
		for (let i = 0; i <= lanes; i++)
			paint.path(oval(track.kerb + i * track.lane), 3, 0.07, true);
		paint.area(oval(track.kerb), 2, toned(a, 0.97));
		for (const s of [1, -1])
			paint.line(
				[track.kerb, s * (track.straight / 2)],
				[out2, s * (track.straight / 2)],
				3,
				0.07,
			);
	} else paint.area(line, 0, around);
	const [x, z] = lanes ? [1, 0] : [Math.min(side - 1, 5), Math.min(end - 1, 6)];
	const shape: P[] = [
		[w + x, l + z],
		[w + x, -l - z],
		[-w - x, -l - z],
		[-w - x, l + z],
	];
	paint.striped(shape, 4, "z", pitchLong / 18, a, b);
	marks(paint, [0, 0], pitchWide, pitchLong, false);
}
