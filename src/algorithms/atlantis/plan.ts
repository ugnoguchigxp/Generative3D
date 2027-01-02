/**
 * How the city lies: an island and two rings of land in three rings of water, one within the other; round the outermost water,
 * the harbour, a town by the sea with a canal through its middle and wide gaps to the open; and one broad way over the inner
 * rings and up the hill to the temple. Behind the town the land rises to mountains. Metres; the middle of the island is the
 * origin, the sea lies to +z, and the water between the rings stands at 0. An angle goes round from +z towards +x.
 */
import { noise2 } from "../value-noise";
import { clamp, mix, smooth } from "../vector";
import type { AtlantisValues } from "./values";

/** A step, and how many make a flight: the outer ring lies one over the water, the inner one two more, and then the hill begins. */
export const RISE = 0.14;
export const TREAD = 0.34;
/** How deep the steps up the hill are. */
const STEEP = 0.28;
export const COUNT = 24;
export const FLIGHT = COUNT * RISE;
/** So high are the eyes of one who walks there, and of one who sits in a boat. */
export const EYES = 1.6;
export const SEATED = 1.25;
/** Half of the broad way: what one walks on, and what is paved, with the water that runs down both its sides. */
export const WAY = 4;
export const PAVED = 5.2;
/** How deep the canal of the town by the sea is. */
const CANAL = 2.1;
/** The mountains: how far round from the back they stand, how far out, how high, and how far their foot goes. */
const PEAKS = [
	[-0.4, 1080, 330, 620],
	[0.5, 1010, 285, 560],
	[-0.86, 1080, 215, 470],
	[1.0, 1060, 225, 480],
	[0.05, 1420, 135, 560],
	[-0.13, 900, 120, 330],
	[0.24, 840, 105, 300],
] as const;
/** The lanes between the houses run out from the middle, so many round the whole ring. */
export const LANES = 20;
/** The bridges of the town by the sea: half their breadth, how many steps go up them, and how far before the water those begin. */
export const SPAN = { half: 1.45, steps: 8, before: 1 } as const;
/** Its stairs down to the harbour: half their breadth, their steps, and how long the landing at their foot is. */
export const LANDING = { half: 2.1, steps: 12, long: 2.1, wall: 0.44 } as const;
/** A part of that town between two gaps: how far round it goes, into how many parts lanes cut it, and whether the way in is at its one or its other end. */
export type Arc = {
	a0: number;
	a1: number;
	parts: number;
	gate: readonly [boolean, boolean];
	/** Behind the city it lies against the land. */
	back: boolean;
};
/** The two ways for boats through the rings: how far round they are, half their breadth, and how high they are over the water. */
export type Passage = {
	name: "outer" | "inner";
	angle: number;
	half: number;
	r0: number;
	r1: number;
	high: number;
};

export const around = (
	r: number,
	a: number,
): readonly [x: number, z: number] => [r * Math.sin(a), r * Math.cos(a)];
export const angleOf = (x: number, z: number) => Math.atan2(x, z);
const turnOff = (a: number, b: number) =>
	Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** A part of the broad way, from its outer end to its inner one. */
export type Stretch = {
	kind: "floor" | "stairs" | "bridge";
	z0: number;
	z1: number;
	y0: number;
	y1: number;
	/** How high the floors on both sides of it are. */
	top: number;
};
/** One fall of a cascade: the terrace that the water comes from and the floor that it falls to, where it begins to run on the one and where its lip is, how far its basin on the other goes, how wide it runs on from there and how far, and where one crosses it. */
type Step = {
	y: number;
	foot: number;
	back: number;
	lip: number;
	basin: number;
	run: number;
	end: number;
	over?: number;
};

/** The town by the sea lies in five parts: two on each side of the way in at +z, and a long one behind the city. */
function townByTheSea(port: { r0: number; y: number }, k: number) {
	const arcs: Arc[] = (
		[
			[0.2, 0.72, 3],
			[1.02, 1.5, 3],
			[1.8, 2 * Math.PI - 1.8, 15],
			[2 * Math.PI - 1.5, 2 * Math.PI - 1.02, 3],
			[2 * Math.PI - 0.72, 2 * Math.PI - 0.2, 3],
		] as const
	).map(([a0, a1, parts], n, { length }) => ({
		a0,
		a1,
		parts,
		gate: [n === 0, n === length - 1],
		back: parts > 3,
	}));
	/** What lies there, from the harbour's quay to the wall by the sea. */
	const p = port.r0;
	const portRows = {
		quay: [p, p + 8.5 * k],
		first: [p + 8.5 * k, p + 18.5 * k],
		alley: [p + 18.5 * k, p + 21.4 * k],
		second: [p + 21.4 * k, p + 31.4 * k],
		walk: [p + 31.4 * k, p + 36 * k],
		canal: [p + 36 * k, p + 44 * k],
		bank: [p + 44 * k, p + 48.6 * k],
		third: [p + 48.6 * k, p + 58.6 * k],
		lane: [p + 58.6 * k, p + 61.5 * k],
		fourth: [p + 61.5 * k, p + 71.5 * k],
		front: [p + 71.5 * k, p + 80 * k],
	} as const;
	/** Where bridges cross its canal, and where stairs go down to the harbour. */
	const spans = arcs.flatMap(({ a0, a1, parts }) =>
		Array.from(
			{ length: parts - 1 },
			(_, n) => a0 + ((a1 - a0) * (n + 1)) / parts,
		),
	);
	const landings = arcs.flatMap(({ a0, a1, parts }) =>
		Array.from({ length: parts }, (_, n) => n)
			.filter((n) => n % 6 === 1)
			.map((n) => a0 + ((a1 - a0) * (n + 0.5)) / parts),
	);
	/** The part of that town at an angle, `by` metres or more from its ends, so far out. */
	const arcAt = (a: number, r: number, by = 0) => {
		const at = a < 0 ? a + 2 * Math.PI : a;
		return arcs.find((it) => at - it.a0 > by / r && it.a1 - at > by / r);
	};
	/** How much higher than its floors one stands there, if a bridge is there. */
	const bridgeUp = (x: number, at: number) => {
		const [c0, c1] = portRows.canal;
		const [r, a] = [Math.hypot(x, at), angleOf(x, at)];
		const in_ = Math.min(r - c0, c1 - r) + SPAN.before;
		if (in_ <= 0 || spans.every((it) => turnOff(a, it) * r > SPAN.half))
			return undefined;
		return RISE * Math.min(SPAN.steps, Math.floor(in_ / TREAD) + 1);
	};
	/** How high the arches of its bridges are over the canal, so far out. */
	const archAt = (r: number) => {
		const [c0, c1] = portRows.canal;
		const top = port.y + SPAN.steps * RISE;
		const off = Math.min(1, Math.abs((2 * (r - c0)) / (c1 - c0) - 1));
		return 0.9 + (top - 1.26) * Math.sqrt(1 - off ** 2.6);
	};
	/** Whether a place lies along the stairs down to the harbour, nearer than `by` metres to the walls beside them. */
	const byLanding = (x: number, at: number, by: number) => {
		const [r, a] = [Math.hypot(x, at), angleOf(x, at)];
		const off = port.r0 - r;
		return (
			off > -1 &&
			off < LANDING.steps * TREAD + LANDING.long &&
			landings.some(
				(it) => turnOff(a, it) * r < LANDING.half + LANDING.wall + by,
			)
		);
	};
	/** How high the stairs down to the harbour are there, if there are any. */
	const landingAt = (x: number, at: number) => {
		const [r, a] = [Math.hypot(x, at), angleOf(x, at)];
		const off = port.r0 - r;
		const run = LANDING.steps * TREAD;
		if (
			off < 0 ||
			off > run + LANDING.long ||
			landings.every((it) => turnOff(a, it) * r > LANDING.half)
		)
			return undefined;
		return off >= run
			? port.y - LANDING.steps * RISE
			: port.y - RISE * Math.floor(off / TREAD);
	};
	return {
		arcs,
		spans,
		landings,
		arcAt,
		bridgeUp,
		archAt,
		landingAt,
		byLanding,
		portRows,
	};
}

export function planOf({
	stadion: S,
	sea,
}: Pick<AtlantisValues, "stadion" | "sea">) {
	const k = S / 20;
	/** So many steps make a flight on the inner ring, and up the hill: these are as steep whatever their breadth. */
	const climb = Math.round(COUNT * k);
	const steep = Math.round(31 * k);
	/** From where to where a ring of land goes, and how high its floor is; the island's by the water, at the foot of the hill. */
	const lands = {
		island: { r0: 0, r1: 2.5 * S, y: FLIGHT + (2 * climb + steep) * RISE },
		inner: { r0: 3.5 * S, r1: 5.5 * S, y: FLIGHT + 2 * climb * RISE },
		outer: { r0: 7.5 * S, r1: 10.5 * S, y: FLIGHT },
		port: { r0: 14.5 * S, r1: 18.5 * S, y: 16 * RISE },
	};
	const { island, inner, outer, port } = lands;
	/** How far out the harbour's water goes, where the town by the sea ends, and how far out one goes on the sea. */
	const harbour = port.r0;
	const shore = port.r1;
	const offing = shore + 104 * k;
	const town = townByTheSea(port, k);
	const { arcAt, bridgeUp, landingAt, portRows } = town;
	/** What lies on the outer ring, from its inner quay to its outer one. */
	const o = outer.r0;
	const outerRows = {
		quay: [o, o + 6.4 * k],
		first: [o + 6.4 * k, o + 16.4 * k],
		alley: [o + 16.4 * k, o + 19 * k],
		second: [o + 19 * k, o + 29 * k],
		road: [o + 29 * k, o + 41 * k],
		third: [o + 41 * k, o + 51 * k],
		walk: [o + 51 * k, o + 54.6 * k],
		wall: [o + 54.6 * k, o + 58.2 * k],
	} as const;
	const i = inner.r0;
	const innerRows = {
		garden: [i, i + 12 * k],
		road: [i + 12 * k, i + 24 * k],
		houses: [i + 24 * k, i + 33.4 * k],
		walk: [i + 33.4 * k, i + 36.6 * k],
		wall: [i + 36.6 * k, i + 40 * k],
	} as const;
	/** Water that runs in the floors, round with the rings: from where to where, how far under the floor its face is, and how deep. */
	const channels = {
		island: {
			r0: island.r1 - 5.6 * k,
			r1: island.r1 - 4.1 * k,
			y: island.y - 0.3,
			floor: island.y,
		},
		outer: {
			r0: o + 32.6 * k,
			r1: o + 37.4 * k,
			y: outer.y - 0.34,
			floor: outer.y,
		},
		alley: {
			r0: o + 17.1 * k,
			r1: o + 18.1 * k,
			y: outer.y - 0.24,
			floor: outer.y,
		},
		inner: {
			r0: i + 15.6 * k,
			r1: i + 20.4 * k,
			y: inner.y - 0.34,
			floor: inner.y,
		},
	};
	const passages: Passage[] = [
		{
			name: "outer",
			angle: 0.44,
			half: 4,
			r0: outer.r0,
			r1: outer.r1,
			high: outer.y - 0.62,
		},
		{
			name: "inner",
			angle: -0.52,
			half: 3.6,
			r0: inner.r0,
			r1: inner.r1,
			high: 5.8,
		},
	];

	/** Where ships and boats lie dry under the outer quay: how far round, half the breadth of each and how high it is. */
	const sheds = [-1, 1].flatMap((s) =>
		[0.2, 0.245, 0.29, 0.335].map((a) => ({
			angle: s * a,
			half: 3.1,
			high: 2.5,
			deep: 13,
		})),
	);

	const ways: Stretch[] = [];
	let [z, y] = [outer.r1, 0.56];
	const on = (kind: Stretch["kind"], long: number, up = 0, top = y + up) => {
		ways.push({ kind, z0: z, z1: z - long, y0: y, y1: y + up, top });
		z -= long;
		y += up;
	};
	const steps = (n: number, top?: number) =>
		on("stairs", n * TREAD, n * RISE, top);
	on("floor", 2.2, 0, outer.y);
	steps(Math.round((outer.y - 0.56) / RISE));
	on("floor", z - outer.r0);
	on("bridge", outer.r0 - inner.r1);
	on("floor", 0.8, 0, inner.y);
	steps(climb, inner.y);
	on("floor", 0.9, 0, inner.y);
	steps(climb);
	on("floor", z - inner.r0);
	on("bridge", inner.r0 - island.r1);
	const up = () => on("stairs", steep * STEEP, steep * RISE);
	on("floor", 1.4, 0, island.y);
	up();
	/**
	 * The hill: terraces that are circles, a flight over each other, the lowest first. Each begins where the next flight goes up
	 * into it, and at the back they all end by the wall over the water: there it is steep. `c`: where its middle is along z; `front`: where the stairs go up into it.
	 */
	const hill: { c: number; r: number; y: number; front: number }[] = [];
	const TERRACES = 4;
	for (let n = 0; n < TERRACES; n++) {
		on("floor", 1.6 * k);
		const back = 0.95 + 0.35 * n - channels.island.r0;
		const c = (PAVED ** 2 + z ** 2 - back ** 2) / (2 * (z - back));
		hill.push({ c, r: c - back, y: y + steep * RISE, front: z });
		up();
	}
	/** Where the stairs come out on the hill, and where the temple's own floor begins and ends. */
	const court = z;
	const summit = y;
	const temple = {
		half: 9 * k,
		z0: court - 12 * k,
		z1: court - 35 * k,
		y: summit + 5 * RISE,
	};
	/** So far aside of the way's middle the terraces are paved before the city. */
	const paved = 10 * k;
	/** On both sides of the stairs the springs' water comes down the hill, `wide` where it falls; `half`: with the piers beside it. */
	const cascades = [-1, 1].map((s) => {
		const [x, wide] = [s * 13.5 * k, 4.6 * k];
		const half = wide / 2 + 0.9;
		const edge = (n: number, off: number) =>
			hill[n]!.c + Math.sqrt(hill[n]!.r ** 2 - off ** 2);
		const from = (n: number) => edge(n, 13.5 * k + half) - 0.5;
		const lip = (n: number) => edge(n, 13.5 * k - half) + 0.25;
		return {
			x,
			wide,
			half,
			steps: hill
				.map((it, n): Step => {
					const end = n
						? from(n - 1)
						: Math.sqrt(channels.island.r0 ** 2 - (13.5 * k) ** 2) + 0.1;
					const basin =
						lip(n) + Math.min(3.2, (n ? 0.5 : 0.35) * (end - lip(n)));
					return {
						y: it.y,
						foot: n ? hill[n - 1]!.y : island.y,
						back: from(n),
						lip: lip(n),
						basin,
						run: 2.2 * k,
						end,
						over: (basin + end) / 2,
					};
				})
				.toReversed(),
		};
	});

	const stretchAt = (at: number) =>
		ways.find(({ z0, z1 }) => at <= z0 && at >= z1);
	/** How high one stands on a stretch. */
	function heightOn({ kind, z0, z1, y0, y1 }: Stretch, at: number) {
		if (kind !== "stairs") return y0;
		return Math.min(
			y1,
			y0 +
				RISE *
					Math.min(
						Math.round((y1 - y0) / RISE),
						Math.floor(
							(z0 - at) / ((z0 - z1) / Math.round((y1 - y0) / RISE)) + 1,
						),
					),
		);
	}
	/** The floor that one walks on there; nothing over open water. */
	function floorAt(x: number, at: number): number | undefined {
		if (Math.abs(x) <= PAVED && at > court) {
			const part = stretchAt(at);
			if (part && (part.kind !== "bridge" || Math.abs(x) <= PAVED))
				return heightOn(part, at);
		}
		const r = Math.hypot(x, at);
		if (r <= island.r1) {
			const on_ = hill.findLast(({ c, r }) => Math.hypot(x, at - c) <= r);
			if (on_?.y !== summit) return on_?.y ?? island.y;
			return Math.min(
				temple.y,
				summit +
					RISE *
						Math.max(
							0,
							5 -
								Math.floor(
									Math.max(
										0,
										Math.abs(x) - temple.half,
										at - temple.z0,
										temple.z1 - at,
									) / TREAD,
								),
						),
			);
		}
		if (r >= inner.r0 && r <= inner.r1) return inner.y;
		if (r >= outer.r0 && r <= outer.r1) return outer.y;
		if (r > outer.r1 && r < port.r0) return landingAt(x, at);
		if (r >= port.r0 && r <= port.r1 && arcAt(angleOf(x, at), r)) {
			const up = bridgeUp(x, at);
			const [c0, c1] = portRows.canal;
			if (up !== undefined) return port.y + up;
			return r > c0 && r < c1 ? undefined : port.y;
		}
		return undefined;
	}
	/** How far inland a place is, less than 0 on the sea: the land lies behind the city round a bay that is open to +z. */
	function inland(r: number, a: number) {
		const back = 0.5 - 0.5 * Math.cos(a);
		const bay =
			shore +
			(3 * Math.sin(3 * a + 0.6) + 2 * Math.sin(7 * a + 2) - 6) * k +
			430 *
				k *
				(1 - smooth(1.7, 2.5, Math.abs(a) + 0.05 * Math.sin(r * 0.021)));
		const coast =
			shore +
			60 * k +
			1500 * k * back ** 2.2 +
			(40 * Math.sin(5 * a) + 24 * Math.sin(11 * a + 2)) * back * k;
		return Math.min(r - bay, coast - r);
	}
	/**
	 * How high the mountains behind the city stand: two great ones with a saddle between them, so that the temple has the sky
	 * behind it, and lower ones to both sides down to the sea.
	 */
	function mountains(x: number, at: number) {
		let high = 0;
		for (const [a, r, h, wide] of PEAKS) {
			const [u, v] = around(r * k, Math.PI + a);
			const off = Math.hypot(x - u, at - v) / (wide * k);
			high += (h * k * Math.max(0, 1 - off) ** 1.5) ** 2.5;
		}
		if (!high) return 0;
		// (Ridges and gullies run down them: folded noise, bent by broader noise.)
		const bent = 60 * noise2(x / 170, at / 170, 11);
		const fold = (long: number, seed: number) =>
			1 -
			Math.abs(
				2 * noise2((x + bent) / (long * k), (at - bent) / (long * k), seed) - 1,
			);
		return (
			high ** 0.4 *
			(0.5 + 0.36 * fold(150, 5) + 0.2 * fold(64, 6) + 0.09 * fold(27, 7))
		);
	}
	/** How high the ground is outside the rings of land: the bed of the outermost water, that goes down into the sea's, and the land behind. */
	function groundOut(x: number, at: number) {
		const [r, a] = [Math.hypot(x, at), angleOf(x, at)];
		const off = inland(r, a);
		const back = 0.5 - 0.5 * Math.cos(a);
		const hills =
			(40 * back + 9) *
			(0.5 +
				0.28 * Math.sin(x * 0.0121 + 1.3) * Math.cos(at * 0.0107) +
				0.22 * Math.sin(x * 0.027 - at * 0.019) +
				0.09 * Math.sin(x * 0.061 + at * 0.053 + 2)) *
			smooth(20 * k, 190 * k, off);
		const in_ = smooth(0, 26, off);
		const own =
			off > 0
				? (1.82 + in_ * (0.9 + 0.8 * Math.sin(a * 13) * in_) + hills) *
						smooth(0, 46, off) +
					mountains(x, at) * smooth(30 * k, 330 * k, off)
				: -Math.min(9, 0.055 * -off) - 0.25 * smooth(0, 4, -off);
		const laid =
			0.62 + 1.38 * smooth(0.4, 0.42 * (harbour - outer.r1), r - outer.r1);
		const t = smooth(harbour - 26 * k, harbour + 56 * k, r);
		const bed = own * t - laid * (1 - t);
		// (Under the town by the sea it is as deep as its canal.)
		const by = Math.min(r - harbour + 3, shore - 9 * k - r);
		if (by <= 0) return bed;
		const arc = arcAt(a, r);
		if (!arc) return bed;
		const from = (a < 0 ? a + 2 * Math.PI : a) - arc.a0;
		const end = Math.min(from, arc.a1 - arc.a0 - from) * r;
		return mix(bed, -CANAL, smooth(0, 6, Math.min(by, end + 2)));
	}
	/** How high the ground is where no floor is: over the water's usual height, less than 0 under it. */
	const landAt = (x: number, at: number) =>
		Math.hypot(x, at) > outer.r1 ? groundOut(x, at) : -depthAt(x, at);
	/** How deep the water is there at its usual height, 0 on land. */
	function depthAt(x: number, at: number) {
		const r = Math.hypot(x, at);
		const within_ = (r0: number, r1: number, most: number) => {
			const off = Math.min(r - r0, r1 - r);
			return off > -0.6
				? 0.62 + (most - 0.62) * smooth(0.4, 0.42 * (r1 - r0), off)
				: 0;
		};
		if (r < inner.r0 + 0.6) return within_(island.r1, inner.r0, 1.25);
		if (r > inner.r1 - 0.6 && r < outer.r0 + 0.6)
			return within_(inner.r1, outer.r0, 1.5);
		if (r > outer.r1) return Math.max(0, -groundOut(x, at));
		if (r > outer.r1 - 0.6) return 0.62;
		for (const { angle, half, r0, r1 } of passages) {
			const off = Math.abs(r * Math.sin(angleOf(x, at) - angle));
			if (
				r >= r0 &&
				r <= r1 &&
				turnOff(angleOf(x, at), angle) < 1 &&
				off < half + 0.6
			)
				return 1.3;
		}
		return 0;
	}
	return {
		k,
		S,
		sea,
		lands,
		harbour,
		shore,
		offing,
		...town,
		outerRows,
		innerRows,
		channels,
		passages,
		sheds,
		ways,
		court,
		hill,
		summit,
		paved,
		cascades,
		temple,
		stretchAt,
		heightOn,
		floorAt,
		landAt,
		depthAt,
	};
}
export type Plan = ReturnType<typeof planOf>;

/** The part of a circle left beside the broad way, as angles; `off`: metres that it keeps from the way's middle. */
export const beside = (r: number, off = PAVED): readonly [number, number] => {
	const a = Math.asin(clamp(off / r, 0, 1));
	return [a, 2 * Math.PI - a];
};
/** The great ships: one at anchor west of the way in, its bow to the sea; one by the quay of the town; and one that comes in from the open. */
export const fleet = ({ harbour, k, lands, shore }: Plan) =>
	(
		[
			[(lands.outer.r1 + harbour) / 2 + 1, -0.17, 0.34],
			// (Its oars are out: they reach 6.1 m to either side.)
			[harbour - 7.6, 0.6, 0.6 + Math.PI / 2],
			[shore + 74 * k, -0.2, 2.75],
		] as const
	).map(([r, a, turn]) => {
		const [x, z] = around(r, a);
		return { x, z, turn };
	});
