/**
 * Draws the lines of a court as the rules of its sport have them, and what is laid on the floor for it. Each is drawn about
 * its own middle, its length along z; `Court` puts it where it lies. Lines belong to what they bound, unless it says so.
 */
import { circle, Painter } from "../stadium/turf";
import type { P } from "../stadium/ring";
import { type Of, toned, type Writer } from "../venue/writer";
import { courtOf, floorOf, lineOf, white } from "./looks";
import { type Court as Sport, type Laid, type Lying, rules } from "./rules";
import type { GymAsked } from "./values";

/** Each line on another lies so much higher: as little as one can see from the last row. */
export const LAYER = 0.003;
/** What lies on what: the floor, a court's colours, the lines that are always there, the sport's own. */
export const on = { court: 1, mark: 2, always: 3, line: 8, over: 9 } as const;
/** How high what is laid on the floor is. */
export const LAID = { tatami: 0.04, mat: 0.025, carpet: 0.03, sheet: 0.008 };

/** The pen for one court: it writes about the middle of it. */
class Court {
	constructor(
		private readonly paint: Painter,
		private readonly at: Lying,
		private readonly layer: number,
		private readonly of: Of,
		private readonly wide = 0.05,
	) {}
	with(layer: number, of: Of, wide = this.wide) {
		return new Court(this.paint, this.at, layer, of, wide);
	}
	/** Where a place of the court is in the hall. */
	put = ([x, z]: P): P =>
		this.at.across
			? [this.at.x + z, this.at.z - x]
			: [this.at.x + x, this.at.z + z];
	area(shape: readonly P[]) {
		this.paint.area(shape.map(this.put), this.layer, this.of);
	}
	box(x0: number, z0: number, x1: number, z1: number) {
		this.area([
			[x0, z0],
			[x1, z0],
			[x1, z1],
			[x0, z1],
		]);
	}
	/** A line across at z, or along at x: its middle lies there. */
	across(z: number, x0: number, x1: number, wide = this.wide) {
		this.box(x0, z - wide / 2, x1, z + wide / 2);
	}
	along(x: number, z0: number, z1: number, wide = this.wide) {
		this.box(x - wide / 2, z0, x + wide / 2, z1);
	}
	/** The four lines round a rectangle whose outer edges lie there. */
	round(x0: number, z0: number, x1: number, z1: number, wide = this.wide) {
		const h = wide / 2;
		this.across(z0 + h, x0, x1, wide);
		this.across(z1 - h, x0, x1, wide);
		this.along(x0 + h, z0 + wide, z1 - wide, wide);
		this.along(x1 - h, z0 + wide, z1 - wide, wide);
	}
	/** Part of a circle, its outer edge so far from the middle; the angles go from +z to +x. `dash`: so long, and so far apart. */
	arc(
		middle: P,
		round: number,
		from = 0,
		to = Math.PI * 2,
		dash?: readonly [number, number],
		wide = this.wide,
	) {
		const long = (to - from) * round;
		const pieces = dash
			? Math.round(long / (dash[0] + dash[1]))
			: Math.max(6, Math.ceil(long / Math.min(0.5, round * 0.26)));
		const each = (to - from) / pieces;
		const on2 = dash ? dash[0] / (dash[0] + dash[1]) : 1;
		for (let i = 0; i < pieces; i++) {
			const [a, b] = [from + i * each, from + (i + on2) * each];
			const spot = (r: number, t: number): P => [
				middle[0] + r * Math.sin(t),
				middle[1] + r * Math.cos(t),
			];
			this.area([
				spot(round, a),
				spot(round, b),
				spot(round - wide, b),
				spot(round - wide, a),
			]);
		}
	}
	disc(middle: P, round: number, sides = 16) {
		this.area(circle(middle, round, sides));
	}
}
const ends = [1, -1] as const;
const flip = ([x, z]: P, s: 1 | -1): P => [x, s * z];

/** One half of a basketball floor: the basket is towards +z (s = 1) or -z. The line behind it lies outside of `end`. */
function basket(pen: Court, end: number, s: 1 | -1, charge = 1.3) {
	const z = (v: number) => s * v;
	const line = end - 5.8;
	const between = (a: number, b: number): [number, number] =>
		s > 0 ? [a, b] : [-b, -a];
	pen.across(z(line + 0.025), -2.45, 2.45);
	for (const t of ends) {
		pen.along(t * 2.425, ...between(line + 0.05, end));
		pen.along(t * 6.575, ...between(end - 2.99, end));
		pen.along(t * (charge - 0.025), ...between(end - 1.575, end - 1.2));
		// Where they stand beside the key at a free throw.
		for (const d of [1.75, 2.6, 3, 3.85, 4.7])
			pen.box(
				Math.min(t * 2.45, t * 2.55),
				Math.min(z(end - d - 0.05), z(end - d)),
				Math.max(t * 2.45, t * 2.55),
				Math.max(z(end - d - 0.05), z(end - d)),
			);
	}
	const middle: P = [0, z(end - 1.575)];
	// The circles open towards the middle of the floor.
	const open = s > 0 ? Math.PI : 0;
	const wide = Math.acos((1.575 - 2.99) / 6.75);
	pen.arc(middle, 6.75, open - Math.PI + wide, open + Math.PI - wide);
	pen.arc(middle, charge, open - Math.PI / 2, open + Math.PI / 2);
	pen.arc([0, z(line + 0.025)], 1.8, open - Math.PI / 2, open + Math.PI / 2);
}
/** The goal area of handball, and the line of dashes before it. */
function handballEnd(pen: Court, s: 1 | -1) {
	const z = 20 - 0.025;
	for (const [r, dash] of [
		[6, undefined],
		[9, [0.15, 0.15]],
	] as const) {
		const edge = r === 9 ? Math.asin(8.5 / 9) : Math.PI / 2;
		for (const t of ends) {
			// (From straight towards the middle out to the line behind the goal, or the one beside the floor.)
			const own = (a: number) => {
				const x = Math.sin(a) * t;
				return Math.atan2(x, -s * Math.cos(a));
			};
			const [a, b] = [own(0), own(edge)];
			let [from, to] = [Math.min(a, b), Math.max(a, b)];
			if (to - from > Math.PI) [from, to] = [to, from + 2 * Math.PI];
			pen.arc([t * 1.5, s * z], r, from, to, dash);
		}
		if (dash)
			for (let i = 0; i < 10; i++)
				pen.across(s * (z - r + 0.025), -1.5 + i * 0.3, -1.35 + i * 0.3);
		else pen.across(s * (z - r + 0.025), -1.5, 1.5);
	}
	pen.across(s * (z - 7), -0.5, 0.5);
	pen.across(s * (z - 4), -0.075, 0.075);
	pen.across(s * (20 - 0.04), -1.5, 1.5, 0.08);
}
function shuttle(pen: Court) {
	const [w, l] = [3.05, 6.7];
	pen.round(-w, -l, w, l);
	for (const s of ends) {
		pen.along(s * (w - 0.48), -l, l);
		pen.across(s * 2, -w, w);
		pen.across(s * (l - 0.78), -w, w);
		pen.along(0, Math.min(s * 2.02, s * l), Math.max(s * 2.02, s * l));
	}
}
type Draw = (pen: Court, size: Laid["size"]) => void;
/** Each sport whose lines are on the floor. What is played on mats or under ropes is in `cover`. */
const lines: Partial<Record<Sport, Draw>> = {
	basketball(pen) {
		pen.round(-7.55, -14.05, 7.55, 14.05);
		pen.across(0, -7.7, 7.7);
		pen.arc([0, 0], 1.8);
		for (const s of ends) {
			basket(pen, 14, s);
			// Where the ball is thrown in, opposite the table.
			pen.across(s * 5.65, -7.7, -7.5);
		}
	},
	threes(pen) {
		pen.round(-7.55, -5.55, 7.55, 5.55);
		basket(pen, 5.5, 1, 1.25);
	},
	volleyball(pen) {
		pen.round(-4.5, -9, 4.5, 9);
		pen.across(0, -4.5, 4.5);
		for (const s of ends) {
			pen.across(s * 2.975, -4.5, 4.5);
			for (const t of ends) {
				for (let k = 0; k < 5; k++) {
					const x = t * (4.7 + k * 0.35);
					pen.across(
						s * 2.975,
						Math.min(x, x + t * 0.15),
						Math.max(x, x + t * 0.15),
					);
				}
				pen.along(
					t * 4.475,
					Math.min(s * 9.2, s * 9.35),
					Math.max(s * 9.2, s * 9.35),
				);
			}
		}
	},
	badminton: shuttle,
	handball(pen) {
		pen.round(-10, -20, 10, 20);
		pen.across(0, -10, 10);
		pen.arc([0, 0], 2);
		for (const s of ends) {
			handballEnd(pen, s);
			pen.across(s * 4.5, -10.15, -9.85);
		}
	},
	futsal(pen) {
		const own = 0.08;
		pen.round(-10, -20, 10, 20, own);
		pen.across(0, -10, 10, own);
		pen.arc([0, 0], 3, 0, Math.PI * 2, undefined, own);
		pen.disc([0, 0], 0.06, 10);
		for (const s of ends) {
			const straight = s > 0 ? Math.PI : 0;
			for (const t of ends) {
				const turn = (Math.PI / 2) * t * s;
				const [a, b] = [straight, straight - turn];
				pen.arc(
					[t * 1.58, s * 20],
					6,
					Math.min(a, b),
					Math.max(a, b),
					undefined,
					own,
				);
				const corner = Math.atan2(-t, -s);
				pen.arc(
					[t * 10, s * 20],
					0.25,
					corner - Math.PI / 4,
					corner + Math.PI / 4,
					undefined,
					own,
				);
				pen.disc([t * 5, s * 10], 0.04, 8);
			}
			pen.across(s * (14 + own / 2), -1.58, 1.58, own);
			pen.disc([0, s * 14], 0.06, 10);
			pen.disc([0, s * 10], 0.06, 10);
			for (const d of [5, 10]) pen.across(s * d, -10.4, -9.6, own);
		}
	},
	tennis(pen) {
		const [w, l] = [10.97 / 2, 23.77 / 2];
		pen.round(-w, -l, w, l);
		for (const s of ends) {
			pen.along(s * (4.115 - 0.025), -l, l);
			pen.across(s * 6.4, -4.115, 4.115);
			pen.along(
				0,
				Math.min(s * l, s * (l - 0.1)),
				Math.max(s * l, s * (l - 0.1)),
			);
		}
		pen.along(0, -6.4, 6.4);
	},
	takraw(pen) {
		const [w, l] = [3.05, 6.7];
		pen.round(-w, -l, w, l);
		pen.across(0, -w, w, 0.02);
		for (const s of ends) {
			pen.arc([0, s * (l - 2.45)], 0.3);
			// (A quarter of a circle at each end of the line in the middle.)
			pen.arc([s * w, 0], 0.9, -s * Math.PI, 0);
		}
	},
	dodgeball(pen) {
		pen.round(-3.5, -7, 3.5, 7);
		pen.across(0, -3.5, 3.5);
		pen.round(-5, -10, 5, 10);
	},
	goalball(pen) {
		pen.round(-4.5, -9, 4.5, 9);
		for (const z of [-6, -3, 0, 3, 6]) pen.across(z, -4.5, 4.5);
	},
	boccia(pen) {
		const [w, l] = [3.04, 6.29];
		pen.round(-w, -l, w, l, 0.04);
		const front = l - 0.04 - 2.5;
		pen.across(front, -3, 3, 0.04);
		for (let i = 1; i < 6; i++) pen.along(-3 + i, front, l, 0.02);
		// The line that the first ball has to cross: a V with its point towards the throwers.
		for (const s of ends) {
			const [a, b]: [P, P] = [
				[0, front - 1.5],
				[s * 3, front - 3],
			];
			pen.area([a, b, [b[0], b[1] - 0.045], [a[0], a[1] - 0.045]]);
		}
		pen.across(front - 5, -0.125, 0.125, 0.02);
		pen.along(0, front - 5.125, front - 4.875, 0.02);
	},
	kendo(pen, [w, l]) {
		pen.round(-w / 2, -l / 2, w / 2, l / 2, 0.06);
		for (const s of ends) {
			pen.across(s * 1.4, -0.25, 0.25);
			const d = 0.14;
			const t = 0.018;
			pen.area([
				[-d - t, -s * d + s * t],
				[-d + t, -s * d - s * t],
				[d + t, s * d - s * t],
				[d - t, s * d + s * t],
			]);
		}
	},
};
export const hasLines = (sport: Sport) => sport in lines;
/** The lines of a sport on a floor, one court after another. */
export function drawLines(
	paint: Painter,
	sport: Sport,
	{ courts, size }: Pick<Laid, "courts" | "size">,
	layer: number,
	of: Of = lineOf(sport),
) {
	const wide = sport === "badminton" || sport === "takraw" ? 0.04 : 0.05;
	for (const at of courts)
		lines[sport]?.(new Court(paint, at, layer, of, wide), size);
}

/** What is painted or laid under the lines: the court in its own colours, and all round it those of what is beside. */
function coloured(
	out: Writer,
	asked: GymAsked,
	sport: Sport,
	{ courts, size, room }: Laid,
) {
	const look = courtOf(sport);
	const wood = floorOf(asked.floor);
	const mat = asked.court === "mat";
	const base = mat ? LAID.sheet : 0;
	const paint = new Painter(out, base, LAYER);
	const [w, l] = [size[0] / 2, size[1] / 2];
	const beside = Math.min(room.side, room.beside / 2) - 0.05;
	const behind = Math.min(room.end, room.behind / 2) - 0.05;
	for (const at of courts) {
		const pen = new Court(paint, at, on.court, look.round);
		const ball = sport === "basketball" || sport === "threes";
		if (ball && !mat) {
			// (The wood is left as it is, but for a border, the keys and the circle.)
			const b = Math.min(beside, behind, 1.9);
			pen.box(-w - b, -l - b, w + b, l + b);
			pen.with(on.mark, toned(wood, 1.06)).box(-w, -l, w, l);
			const mark = pen.with(on.always, look.mark);
			for (const s of sport === "threes" ? [1] : ends)
				mark.box(
					-2.45,
					Math.min(s * (l - 0.05), s * (l - 5.85)),
					2.45,
					Math.max(s * (l - 0.05), s * (l - 5.85)),
				);
			if (sport === "basketball") mark.disc([0, 0], 1.79, 32);
			continue;
		}
		if (sport === "tabletennis") {
			pen.box(-w - beside, -l - behind, w + beside, l + behind);
			continue;
		}
		const wide = Math.min(beside, sport === "badminton" ? 0.55 : 9);
		const far = Math.min(behind, sport === "badminton" ? 1.05 : 9);
		pen.box(-w - wide, -l - far, w + wide, l + far);
		pen.with(on.mark, look.on).box(-w, -l, w, l);
		if (sport === "handball")
			for (const s of ends) {
				const edge = (t: 1 | -1): P[] =>
					circle(
						[t * 1.5, 20],
						6,
						8,
						t > 0 ? Math.PI / 2 : Math.PI,
						t > 0 ? Math.PI : Math.PI * 1.5,
					);
				pen
					.with(on.always, look.mark)
					.area([...edge(1), ...edge(-1)].map((p) => flip(p, s)));
			}
	}
}
/** Mats laid edge to edge, a dark joint between any two. */
function joints(
	pen: Court,
	[x0, z0, x1, z1]: Bounds,
	[a, b]: readonly [number, number],
) {
	for (let x = x0 + a; x < x1 - 0.01; x += a) pen.along(x, z0, z1, 0.008);
	for (let z = z0 + b; z < z1 - 0.01; z += b) pen.across(z, x0, x1, 0.008);
}
/** From one corner to the other, as the court lies. */
type Bounds = readonly [x0: number, z0: number, x1: number, z1: number];
/** So far goes what is laid round a court each way, but no further than half way to the next one. */
function bounds(
	courts: Laid["courts"],
	at: Lying,
	[x, z]: readonly [number, number],
): Bounds {
	const out: [number, number, number, number] = [-x, -z, x, z];
	for (const it of courts) {
		const [dx, dz] = [it.x - at.x, it.z - at.z];
		const [a, b] = at.across ? [-dz, dx] : [dx, dz];
		if (Math.abs(a) > 0.1 && Math.abs(b) < 2 * z)
			if (a < 0) out[0] = Math.max(out[0], a / 2);
			else out[2] = Math.min(out[2], a / 2);
		if (Math.abs(b) > 0.1 && Math.abs(a) < 2 * x)
			if (b < 0) out[1] = Math.max(out[1], b / 2);
			else out[3] = Math.min(out[3], b / 2);
	}
	return out;
}
const mat = (rgb: readonly [number, number, number]): Of => ["cloth", rgb];
/** A slab that lies on the floor: its sides; the top is painted. */
function slab(
	out: Writer,
	pen: Court,
	[x0, z0, x1, z1]: Bounds,
	high: number,
	of: Of,
) {
	const [a, b] = [pen.put([x0, z0]), pen.put([x1, z1])];
	out.box(
		[Math.min(a[0], b[0]), 0, Math.min(a[1], b[1])],
		[Math.max(a[0], b[0]), high, Math.max(a[1], b[1])],
		of,
		"dt",
	);
}
/** What is laid out for a sport that is not played on the floor itself. Gives how high the place is that one stands on. */
function covered(
	out: Writer,
	asked: GymAsked,
	sport: Sport,
	own: Laid,
): boolean {
	const { courts, size, room } = own;
	const grand = asked.level !== "everyday";
	const at0 = (high: number) => new Painter(out, high, LAYER);
	/** A mat for each court, with its sides, and a pen to draw on it. */
	const mats = (high: number, of: Of, [x, z]: readonly [number, number]) =>
		courts.map((at) => {
			const pen = new Court(at0(high), at, on.court, of);
			const own = bounds(courts, at, [x, z]);
			slab(out, pen, own, high, toned(of, 0.8));
			pen.box(...own);
			return { pen, own };
		});
	const [w, l] = [size[0] / 2, size[1] / 2];
	switch (sport) {
		case "judo": {
			const high = LAID.tatami;
			const [inner, outer] = grand
				? [mat([0.79, 0.66, 0.31]), mat([0.56, 0.27, 0.24])]
				: [mat([0.55, 0.6, 0.4]), mat([0.56, 0.3, 0.26])];
			// Areas that lie side by side have one border between them.
			const reach = [w + room.side, l + room.end] as const;
			for (const { pen, own: all } of mats(high, outer, reach)) {
				pen.with(on.mark, inner).box(-w, -l, w, l);
				joints(pen.with(on.line, toned(outer, 0.72)), all, [1, 2]);
			}
			return true;
		}
		case "karate": {
			const high = LAID.mat;
			const [blue, red] = [mat([0.3, 0.42, 0.56]), mat([0.6, 0.29, 0.26])];
			const x = w + Math.min(room.side, 2);
			for (const { pen, own: all } of mats(high, blue, [x, x])) {
				const ring = pen.with(on.mark, red);
				ring.round(-w, -l, w, l, 1);
				for (const s of ends)
					ring.box(-0.5, Math.min(s, s * 2), 0.5, Math.max(s, s * 2));
				joints(pen.with(on.line, toned(blue, 0.8)), all, [1, 1]);
			}
			return true;
		}
		case "taekwondo": {
			const high = LAID.mat;
			const [inner, outer] = [mat([0.32, 0.43, 0.57]), mat([0.58, 0.3, 0.27])];
			const x = w + Math.min(room.side, 2);
			for (const { pen, own: all } of mats(high, outer, [x, x])) {
				const eight = (half: number): P[] => {
					const cut = half * Math.tan(Math.PI / 8);
					return [
						[cut, half],
						[half, cut],
						[half, -cut],
						[cut, -half],
						[-cut, -half],
						[-half, -cut],
						[-half, cut],
						[-cut, half],
					];
				};
				pen.with(on.mark, toned(inner, 1.25)).area(eight(4));
				pen.with(on.always, inner).area(eight(3.4));
				joints(pen.with(on.line, toned(outer, 0.76)), all, [1, 1]);
			}
			return true;
		}
		case "wrestling": {
			const high = LAID.tatami;
			const [inner, outer] = [mat([0.3, 0.41, 0.55]), mat([0.34, 0.5, 0.42])];
			for (const { pen } of mats(high, outer, [6, 6])) {
				pen.with(on.mark, mat([0.74, 0.47, 0.27])).disc([0, 0], 4.5, 48);
				pen.with(on.always, inner).disc([0, 0], 3.5, 48);
				pen
					.with(on.line, white)
					.arc([0, 0], 0.6, 0, Math.PI * 2, undefined, 0.1);
			}
			return true;
		}
		case "rhythmic": {
			const high = LAID.carpet;
			const [inner, outer] = [mat([0.72, 0.63, 0.5]), mat([0.5, 0.42, 0.47])];
			for (const { pen } of mats(high, outer, [7, 7])) {
				pen.with(on.mark, inner).box(-6.5, -6.5, 6.5, 6.5);
				pen.with(on.line, white).round(-6.5, -6.5, 6.5, 6.5);
			}
			return true;
		}
		case "fencing": {
			const high = LAID.sheet;
			const piste: Of = ["metal", [0.56, 0.58, 0.6]];
			for (const at of courts) {
				const pen = new Court(at0(high), at, on.court, piste);
				const end = grand ? 9 : 7;
				pen.box(-0.75, -end, 0.75, end);
				for (const s of ends) {
					const line = pen.with(on.line, white);
					line.across(s * 2, -0.75, 0.75);
					line.across(s * 7, -0.75, 0.75);
					// The last two metres are told apart.
					pen
						.with(on.mark, toned(piste, 0.78))
						.box(
							-0.75,
							Math.min(s * 5, s * 6.97),
							0.75,
							Math.max(s * 5, s * 6.97),
						);
				}
				for (const x of [-0.6, -0.15, 0.3])
					pen.with(on.line, white).across(0, x, x + 0.3);
			}
			return true;
		}
		default:
			return false;
	}
}
/** All that is on the floor for what is played today. */
export function drawCourts(
	out: Writer,
	asked: GymAsked,
	sport: Sport,
	own: Laid,
) {
	if (rules[sport].single || covered(out, asked, sport, own)) return;
	const plain = asked.court === "lines";
	if (!plain && (hasLines(sport) || sport === "tabletennis"))
		coloured(out, asked, sport, own);
	const mat = asked.court === "mat" && hasLines(sport);
	drawLines(
		new Painter(out, mat ? LAID.sheet : 0, LAYER),
		sport,
		own,
		on.line,
		plain ? undefined : courtOf(sport).line,
	);
}
