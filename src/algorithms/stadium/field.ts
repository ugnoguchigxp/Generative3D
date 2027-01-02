/** The field itself: where its lines and its fence lie, and the line that stands may begin at. Lengths are the sports' own. */
import { hull, type P, Ring, ringOf } from "./ring";
import { sportOf, type StadiumAsked } from "./values";

/** Baseball, by its rules: feet made metres. Home is the origin, second base lies towards -z. */
export const ball = {
	base: 27.432,
	plate: 18.44,
	moundRound: 2.743,
	moundHigh: 0.254,
	/** The grass ends so far from the pitcher's plate. */
	skin: 28.96,
	home: 3.96,
};
/** Football, by the laws of the game. */
export const foot = {
	line: 0.12,
	area: 16.5,
	goalArea: 5.5,
	circle: 9.15,
	spot: 11,
	goal: [7.32, 2.44],
	corner: 1,
} as const;
/** A track of 400 m round: its straights, the radius of its kerb, a lane. */
export const track = { straight: 84.39, kerb: 36.5, lane: 1.22 };

const bearing = (degrees: number, far: number): P => {
	const a = (degrees * Math.PI) / 180;
	return [Math.sin(a) * far, -Math.cos(a) * far];
};
/** The fence from the left pole to the right one: what it is from place to place, and how high. */
export type Fence = { at: P; high: number }[];
export function fenceOf(asked: StadiumAsked): Fence {
	const known = [
		[-45, asked.leftLine],
		[-asked.leftGapAt, asked.leftGap],
		[0, asked.centre],
		...(asked.nook ? [[asked.nookAt, asked.nook]] : []),
		[asked.rightGapAt, asked.rightGap],
		[45, asked.rightLine],
	]
		.toSorted((a, b) => a[0]! - b[0]!)
		.filter(([a], i, all) => !i || a! - all[i - 1]![0]! > 0.5) as [
		number,
		number,
	][];
	const n = known.length;
	const grade = known.map((_, i) => {
		if (!i || i === n - 1) return undefined;
		const [[a, r], [b, s], [c, t]] = [known[i - 1]!, known[i]!, known[i + 1]!];
		const [one, two] = [(s - r) / (b - a), (t - s) / (c - b)];
		// (So that it never goes further out between two places than at either.)
		return one * two <= 0 ? 0 : (2 * one * two) / (one + two);
	});
	const slope = (i: number) => {
		if (grade[i] !== undefined) return grade[i];
		const k = i ? n - 2 : 0;
		const own =
			(known[k + 1]![1] - known[k]![1]) / (known[k + 1]![0] - known[k]![0]);
		return own * 1.5 - 0.5 * (grade[i ? n - 2 : 1] ?? own);
	};
	const highAt = (degrees: number) =>
		degrees < -asked.leftGapAt - 1e-6
			? asked.fenceLeft
			: degrees > asked.rightGapAt - 1e-6
				? asked.fenceRight
				: asked.fence;
	const out: Fence = [];
	for (let i = 1; i < n; i++) {
		const [[a, r], [b, s]] = [known[i - 1]!, known[i]!];
		const wide = b - a;
		const many =
			asked.fenceLine === "straight" ? 1 : Math.max(2, Math.ceil(wide / 3));
		for (let j = 0; j < many; j++) {
			const t = j / many;
			const [t2, t3] = [t * t, t * t * t];
			const far =
				(2 * t3 - 3 * t2 + 1) * r +
				(t3 - 2 * t2 + t) * wide * slope(i - 1) +
				(3 * t2 - 2 * t3) * s +
				(t3 - t2) * wide * slope(i);
			out.push({ at: bearing(a + wide * t, far), high: highAt(a + wide * t) });
		}
	}
	out.push({ at: bearing(45, known.at(-1)![1]), high: asked.fenceRight });
	return out;
}

export type Field = {
	sport: ReturnType<typeof sportOf>;
	/** Where the stands begin. */
	ring: Ring;
	fence: Fence;
	/** What is played on, and the shape of all that lies within the stands. */
	play: P[];
	/** The nearest line that everybody is to see, from the front of the stands. */
	focus: number;
};
/** A rectangle with its sides bent outward. */
function bowed(halfWide: number, halfLong: number, bow: number): P[] {
	if (bow < 0.05)
		return hull([
			[halfWide, halfLong],
			[-halfWide, halfLong],
			[halfWide, -halfLong],
			[-halfWide, -halfLong],
		]);
	const points: P[] = [];
	for (let i = 0; i <= 14; i++) {
		const t = i / 7 - 1;
		const by = bow * (1 - t * t);
		for (const s of [1, -1]) {
			points.push([s * (halfWide + by), t * halfLong]);
			points.push([t * halfWide, s * (halfLong + by * 0.6)]);
		}
	}
	return hull(points);
}
export function fieldOf(asked: StadiumAsked): Field {
	const sport = sportOf(asked.kind);
	if (sport === "baseball") {
		const fence = fenceOf(asked);
		const line = fence.map(({ at }) => at);
		const behind = line.map((p): P => {
			const far = Math.hypot(...p);
			const k = (far + asked.apart) / far;
			return [p[0] * k, p[1] * k];
		});
		const d = Math.SQRT1_2;
		const beside = (along: number, off: number, s: number): P => [
			s * (along * d + off * d),
			-along * d + off * d,
		];
		const points: P[] = [...behind];
		for (const s of [1, -1]) {
			const far = s > 0 ? asked.rightLine : asked.leftLine;
			points.push(beside(far + asked.apart, asked.foulEnd, s));
			points.push(beside(ball.base, asked.foul, s));
			points.push(beside(0, Math.max(asked.foul, asked.backstop * 0.96), s));
		}
		for (let a = -40; a <= 40; a += 10) {
			const [x, z] = bearing(a, asked.backstop);
			points.push([x, -z]);
		}
		const ring = ringOf(hull(points), 9);
		const field = {
			sport,
			ring,
			fence,
			play: [[0, 0], ...line] as P[],
		};
		return {
			...field,
			focus: Math.max(5, Math.min(asked.foul, asked.backstop)),
		};
	}
	if (sport === "futsal") {
		const { x, z } = parkOf(asked);
		const shape = bowed(x / 2 + 3, z / 2 + 3, 0);
		return {
			sport,
			ring: ringOf(shape, 4),
			fence: [],
			play: shape,
			focus: 4,
		};
	}
	const [w, l] = [asked.pitchWide / 2, asked.pitchLong / 2];
	const play: P[] = hull([
		[w, l],
		[-w, l],
		[w, -l],
		[-w, -l],
	]);
	if (asked.lanes) {
		const out = track.kerb + asked.lanes * track.lane;
		const half = track.straight / 2;
		const ring =
			Math.abs(asked.end - asked.side) < 0.1 && asked.bow < 0.05
				? new Ring(
						[
							[0, half],
							[0, -half],
						],
						out + asked.side,
					)
				: ringOf(
						bowed(out + asked.side, half + out + asked.end, asked.bow),
						Math.max(asked.corner, out * 0.9),
					);
		return { sport, ring, fence: [], play, focus: asked.side + 1 };
	}
	// As round as the corners may be while the pitch still lies within them, with a stride to spare.
	const shape = bowed(w + asked.side, l + asked.end, asked.bow);
	let round = asked.corner;
	let ring = ringOf(shape, round, asked.square);
	const spare = () => {
		const { at, out } = ring.at(ring.near([w, l]), 0);
		return (at[0] - w) * out[0] + (at[1] - l) * out[1];
	};
	while (round > 2 && spare() < 1.8) {
		round *= 0.96;
		ring = ringOf(shape, round, asked.square);
	}
	return {
		sport,
		ring,
		fence: [],
		play,
		focus: Math.min(asked.side, asked.end),
	};
}

/** Futsal courts side by side: where each has its middle, and how much room all of them take. */
export const BETWEEN = 4;
export function parkOf(asked: StadiumAsked) {
	const { courts, courtLong, courtWide } = asked;
	const abreast = Math.min(courts, asked.abreast);
	const deep = Math.ceil(courts / abreast);
	const [w, l] = [courtWide + 4 + BETWEEN, courtLong + 5 + BETWEEN];
	const middles = Array.from({ length: courts }, (_, i): P => {
		const row = Math.floor(i / abreast);
		const inRow = Math.min(abreast, courts - row * abreast);
		return [((i % abreast) - (inRow - 1) / 2) * w, (row - (deep - 1) / 2) * l];
	});
	return { middles, x: abreast * w - BETWEEN, z: deep * l - BETWEEN };
}
/** How far the fence is from home that way: for whoever asks whether a place is on the field. */
export function fenceAt(fence: Fence, p: P) {
	const far = Math.hypot(...p);
	for (let i = 1; i < fence.length; i++) {
		const [a, b] = [fence[i - 1]!.at, fence[i]!.at];
		const d: P = [b[0] - a[0], b[1] - a[1]];
		const over = p[0] * d[1] - p[1] * d[0];
		if (Math.abs(over) < 1e-9) continue;
		const t = (a[0] * d[1] - a[1] * d[0]) / over;
		const k = (a[0] * p[1] - a[1] * p[0]) / over;
		if (t > 0 && k >= -1e-6 && k <= 1 + 1e-6) return t * far;
	}
	return Infinity;
}
