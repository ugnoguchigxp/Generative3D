/**
 * The valley before a waterfall: its small pool, the stream that leaves that and goes by those who act, a terrace for them to
 * stand on, and both its sides, up to the cliff. All of it from how far a place is from the water: numbers alone.
 */
import { hash2, noise2 } from "../../algorithms/value-noise";
import { clamp, mix, smooth } from "../../algorithms/vector";
import type { StreamPoint } from "../../parts/streams/shape";

/** How one valley differs from another. */
export type Lie = {
	/** From the foot of the fall to the rim of its pool, as parts of how high it is. */
	pool: number;
	/** Metres up for each metre out, on the left and on the right, and how high both go, as parts of how high the fall is. */
	steep: readonly [left: number, right: number];
	over: number;
	/** Of the cliff's foot, how much they leave open: 1 all that water comes down over. */
	opens: number;
	/** How much the stream comes down for each metre. */
	runs: number;
	/** How thick bushes stand on its sides, and trees among them; how many boulders lie about, 1 for a mountain stream. */
	brush: number;
	trees: number;
	stones: number;
	/** On the cliff itself, of the places where something could take hold, how many bear it: all, if not given. */
	clings?: number;
	/** How far grass has taken what is level, 0 to 1: else there are fallen leaves, moss and gravel. */
	grass: number;
};

/** What is quite level round those who act: so far aside, before and behind them. It holds all that they can walk on. */
const [ASIDE, BEFORE, BEHIND] = [6.8, 5.8, 9.8] as const;
/** Metres out of that. */
const outOf = (x: number, z: number) =>
	Math.hypot(
		Math.max(0, Math.abs(x) - ASIDE),
		Math.max(0, z - BEHIND, -BEFORE - z),
	);
/** So far from that all water stays, however much of it there is: its bank lies between. */
const BANK = 1.4;
/** From one rapid of the stream to the next, in metres, and which part of that it is. */
const [RAPID, SHARE] = [9.5, 0.3] as const;

export type Site = {
	lie: Lie;
	/** Metres that the pool lies under those who act, and how far away the middle of the lip and of the foot are. */
	up: number;
	far: number;
	reach: number;
	high: number;
	/** How far to those who act what comes nearest of it is, along z. */
	front: number;
	/** Cubic metres a second. */
	flow: number;
	/** Half as wide as its foot is, with its springs. */
	half: number;
	/** From the foot to the rim of the pool, in metres. */
	basin: number;
	toFoot(x: number, z: number): number;
};
export type Valley = ReturnType<typeof valleyOf>;

/** Half as wide as a stream is that so much water comes down. */
export const halfOf = (flow: number) => Math.min(26, 1.35 * flow ** 0.42);
/** How far off those who act the stream goes by, to its middle: where it is widest it is 1.3 times as wide as it is on the whole. */
const besideOf = (half: number) => ASIDE + 3 + 1.3 * half;
/** From what is level to the nearest place where water comes down. */
function clearOf(toFoot: Site["toFoot"]) {
	let least = Infinity;
	for (let i = 0; i <= 10; i++) {
		const [x, z] = [mix(-ASIDE, ASIDE, i / 10), mix(-BEFORE, BEHIND, i / 10)];
		least = Math.min(
			least,
			toFoot(x, -BEFORE),
			toFoot(-ASIDE, z),
			toFoot(ASIDE, z),
		);
	}
	return least;
}
/** From those who act to the rim of the pool, at least. */
export const CLEAR = BEFORE + 1.6;

export function valleyOf(site: Site) {
	const { lie, up, far, reach, high, flow, front, half: broad, toFoot } = site;
	// (Its rim goes in and out by an eighth. Where the fall comes round to both sides the pool is no larger than there is room.)
	const basin = Math.min(
		site.basin,
		Math.max(1, (clearOf(toFoot) - BANK) / 1.12),
	);
	const half = halfOf(flow);
	const beside = besideOf(half);
	/** Out from the middle of the foot, turned so far to the left, to where the pool ends. */
	const rimAt = (turn: number): readonly [x: number, z: number] => {
		let s = 0;
		const at = () =>
			[-Math.sin(turn) * s, reach - far + Math.cos(turn) * s] as const;
		while (s < 2 * far && toFoot(...at()) < basin) s += 0.2;
		return at();
	};
	const [, rim] = rimAt(0);
	/** Where the stream leaves the pool: before those who act, or if they stand near that, on their left. */
	const turn = mix(1.05, 0.06, smooth(-10, -26, rim));
	const [ox, oz] = rimAt(turn);
	/** It goes by on the left. */
	const way = path([
		[ox * 0.6, oz - basin * 0.4 * Math.cos(turn)],
		[ox * 0.97, oz - 1],
		[mix(ox, -beside, 0.12), mix(oz, -BEFORE, 0.4)],
		[mix(ox, -beside, 0.55), mix(oz, -BEFORE, 0.78)],
		[-beside, -BEFORE + 4],
		[-beside - 0.6, 9],
		[-beside + 1.5, 28],
		[-beside - 5, 54],
		[-beside - 2, 88],
		[-beside - 26, 142],
	]).map(({ x, z, down }) => {
		// (Before a near pool, or as a broad one, it goes round what is level.)
		const [nx, nz] = [clamp(x, -ASIDE, ASIDE), clamp(z, -BEFORE, BEHIND)];
		const off = Math.hypot(x - nx, z - nz);
		const least = BANK + 0.3 + 1.3 * half;
		if (off >= least || off < 0.01) return { x, z, down };
		const k = least / off;
		return { x: nx + (x - nx) * k, z: nz + (z - nz) * k, down };
	});
	const begins = way.findIndex(({ x, z }) => toFoot(x, z) >= basin);
	const from = way[begins]!.down;
	/** How high the water stands so far down its way: level in the pool, and then from rapid to rapid. */
	const levelAt = (down: number) => {
		const s = down - from;
		if (s <= 0) return -up;
		const k = Math.floor(s / RAPID);
		const t = s / RAPID - k;
		// (It leaves the pool over the first of them.)
		return -up - lie.runs * RAPID * (k + 0.88 * smooth(0, SHARE, t) + 0.12 * t);
	};
	const halfAt = (down: number) =>
		half * (0.8 + 0.5 * noise2(down / 7, 0.5, 31)) +
		0.5 * half * smooth(4, -4, down - from);
	/** Its nearest place: metres from its middle, and how far down it that is. */
	const nearest = (x: number, z: number) => {
		let [best, off] = [0, Infinity];
		for (let i = 0; i < way.length; i++) {
			const d = (x - way[i]!.x) ** 2 + (z - way[i]!.z) ** 2;
			if (d < off) [best, off] = [i, d];
		}
		// (Between its places too, or its banks would go by steps.)
		let [aside, down] = [Math.sqrt(off), way[best]!.down];
		for (const k of [best - 1, best]) {
			const [a, b] = [way[k], way[k + 1]];
			if (!a || !b) continue;
			const [dx, dz] = [b.x - a.x, b.z - a.z];
			const t = clamp(
				((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz),
				0,
				1,
			);
			const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
			if (d <= aside) [aside, down] = [d, mix(a.down, b.down, t)];
		}
		return { aside, down };
	};
	/** 0 by those who act and behind them, 1 at the pool. */
	const foot = Math.max(rim, front);
	const towards = (z: number) => smooth(-BEFORE - 1, foot - 1, z);
	const [left, right] = lie.steep;
	const foots = Math.max(basin * 0.8, broad * lie.opens + basin * 0.3);
	const sides = (z: number) => {
		const t = towards(z);
		const wider = 0.12 * Math.max(0, z - 20);
		return [
			mix(beside + half + 4.5, foots, t) - 5 * Math.sin(Math.PI * t) + wider,
			mix(ASIDE + 6, foots, t) - 2 * Math.sin(Math.PI * t) + wider,
		] as const;
	};
	/** All there is to know of a place: how high it is, metres from the water, and metres up the side of the valley, less than 0 on its floor. */
	const placeAt = (x: number, z: number) => {
		const { aside, down } = nearest(x, z);
		const uneven = noise2(x / 6.5 + 3, z / 6.5, 5) - 0.5;
		const fine = noise2(x / 2.1, z / 2.1, 8) - 0.5;
		const pooled = toFoot(x, z) - basin + basin * 0.24 * uneven;
		const streams = aside - halfAt(down) - 0.6 * Math.min(1, half) * fine;
		const open = outOf(x, z);
		const off = Math.max(Math.min(pooled, streams), BANK - open);
		const level = mix(
			-up,
			levelAt(down),
			// (In the stream itself it is that at once; on land, little by little.)
			down > from
				? Math.max(
						smooth(-3, 3, pooled - streams),
						smooth(-0.3 * half, 0.3 * half, pooled) * smooth(2, 0, streams),
					)
				: 0,
		);
		// (Down to the water within its bank.)
		const near = smooth(4.2, 0.2, open) * smooth(0, BANK - 0.2, off);
		const [l, r] = sides(z);
		const rises =
			x < 0
				? { out: -x - l, steep: left, use: 41 }
				: { out: x - r, steep: right, use: 43 };
		// (High ones have spurs and gullies of their own size.)
		const spurs = Math.max(0, high - 60);
		const wave =
			0.3 *
				spurs *
				(noise2(z / (20 + 0.17 * spurs) + 3, 0.5, rises.use + 5) - 0.5) *
				smooth(20, 90, Math.abs(x)) +
			7 * (noise2(z / 17, Math.abs(x) / 60, rises.use) - 0.5) +
			2.6 * (noise2(z / 5.2, Math.abs(x) / 16, rises.use + 1) - 0.5);
		// (Where they come down to the water they begin at that.)
		const out = Math.min(
			rises.out + wave * (1 - near) * Math.min(1, high / 24),
			1.6 * off - 2,
		);
		const most = Math.max(2.5, lie.over * high);
		const side =
			out > -6
				? rises.steep * (Math.sqrt((out + 1.5) ** 2 + 4) + out + 1.5) * 0.5
				: 0;
		// (It grows less steep to its top, and does not end in a line.)
		const goes = side / (1 + (side / most) ** 3) ** (1 / 3);
		if (off < 0) {
			const deep = Math.min(0.35 + 0.05 * half + 0.02 * basin, -off * 0.5);
			return { y: level - 0.04 - deep, off, out, water: level };
		}
		const terrace =
			mix(0, -up + 0.55, towards(z)) - 0.022 * Math.max(0, z - 14);
		const low = level + 0.05 + 0.32 * Math.min(1, off) + 0.05 * off;
		const floor = mix(
			low + 0.5 * uneven * Math.min(1, off * 0.4),
			Math.max(low, terrace) + 0.45 * uneven,
			smooth(1.2, 6.5, off),
		);
		const lumpy =
			0.28 * fine * Math.min(1, off) * (1 + Math.min(2.5, 0.16 * goes));
		const gullies =
			0.3 *
			goes *
			(noise2(z / 11 + 7, goes / 45, rises.use + 2) - 0.5) *
			Math.min(1, 14 / (goes + 1));
		return {
			y: mix(floor + goes + lumpy + gullies, 0, near),
			off,
			out,
			water: level,
		};
	};
	const groundAt = (x: number, z: number) => {
		// (Asked for everybody's feet many times a picture.)
		if (outOf(x, z) <= 0.2) return 0;
		return placeAt(x, z).y;
	};
	/** How high water stands there, or would if there were some. */
	const waterAt = (x: number, z: number) => {
		if (outOf(x, z) <= 0.2) return -up;
		return placeAt(x, z).water;
	};
	const stream = (): StreamPoint[] =>
		way
			.filter(({ down }) => down > from - 2.5)
			.map(({ x, z, down }) => ({
				x,
				z,
				// (In the pool it lies over that by a hair, and is as white as that where it leaves it.)
				level: levelAt(down) + (down < from ? 0.012 : 0),
				half: halfAt(down) + 0.7,
				// (White between its boulders, and dark where it rests.)
				churned:
					Math.min(1, lie.stones * 0.8) *
					smooth(0.004, 0.02, lie.runs) *
					mix(0.35, 1, smooth(0.3, 0.55, noise2(down / 6, 3.5, 73))),
			}));
	return {
		placeAt,
		groundAt,
		waterAt,
		stream,
		half,
		way: way.filter(({ down }) => down >= from),
	};
}

type On = { x: number; z: number; down: number };
/** A round line through places, a place to each `STEP` metres. */
function path(through: readonly (readonly [x: number, z: number])[]): On[] {
	const STEP = 0.9;
	const out: On[] = [];
	let down = 0;
	for (let i = 0; i + 1 < through.length; i++) {
		const [a, b, c, d] = [
			through[Math.max(0, i - 1)]!,
			through[i]!,
			through[i + 1]!,
			through[Math.min(through.length - 1, i + 2)]!,
		];
		const many = Math.max(
			2,
			Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / STEP),
		);
		for (let k = out.length ? 1 : 0; k <= many; k++) {
			const t = k / many;
			const on = (n: 0 | 1) =>
				0.5 *
				(2 * b[n] +
					(c[n] - a[n]) * t +
					(2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
					(3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3);
			const [x, z] = [on(0), on(1)];
			const last = out.at(-1);
			if (last) down += Math.hypot(x - last.x, z - last.z);
			out.push({ x, z, down });
		}
	}
	return out;
}

/** Metres from the water that the floor of a valley is nothing but stones. */
export const stonyOf = ({ stones, grass }: Lie) =>
	clamp(stones * mix(13, 2.5, grass), 3, 16);
/** A boulder: where the middle of it is, and how many metres it is across. */
export type Boulder = { x: number; z: number; across: number };
/** Boulders along the stream and round the pool: many small ones, and few that are large. */
export function bouldersOf(
	valley: Valley,
	{ basin, toFoot, high, lie, far, reach }: Site,
	seed: number,
): Boulder[] {
	const out: Boulder[] = [];
	const chance = (k: number, use: number) => hash2(k, use, seed + 301);
	const large = clamp(high / 40, 0.35, 1.5);
	const put = (x: number, z: number, across: number) => {
		if (outOf(x, z) < 0.5 + across * 0.6) return;
		if (toFoot(x, z) < Math.max(basin * 0.5, 1 + across)) return;
		const near = out.some(
			(it) => Math.hypot(x - it.x, z - it.z) < 0.36 * (it.across + across),
		);
		if (!near) out.push({ x, z, across });
	};
	const size = (k: number) =>
		large * (0.42 + 0.5 * chance(k, 1) + 2.5 * chance(k, 2) ** 5);
	valley.way.forEach(({ x, z }, k) => {
		if (z > 46) return;
		const next = valley.way[k + 1];
		if (!next) return;
		const long = Math.hypot(next.x - x, next.z - z) || 1;
		const [nx, nz] = [(next.z - z) / long, (x - next.x) / long];
		// (Thickest at the rim of the pool, that they hold up.)
		const many = lie.stones * (2.1 + 2.6 * smooth(12, 0, k));
		for (let i = 0; i < many; i++) {
			const key = k * 16 + i;
			if (chance(key, 3) > many - i) continue;
			const way = chance(key, 4) < 0.5 ? -1 : 1;
			const off =
				way *
				valley.half *
				(0.55 +
					0.6 * chance(key, 5) +
					(3.4 / valley.half) * chance(key, 6) ** 2);
			put(x + nx * off, z + nz * off, size(key));
		}
	});
	const round = Math.ceil(lie.stones * (18 + basin * 2.2));
	for (let i = 0; i < round; i++) {
		const key = 90_000 + i;
		const turn = Math.PI * (0.02 + 0.96 * chance(key, 4));
		const wide = basin * (1 + 0.24 * chance(key, 5) ** 2);
		const [cx, cz] = [Math.cos(turn), Math.sin(turn)];
		// (From where the foot is: out as far as that is from the pool's rim there.)
		let s = 0;
		while (s < 4 * far && toFoot(cx * s, reach - far + cz * s) < wide)
			s += 0.5 + basin * 0.03;
		put(cx * s, reach - far + cz * s, size(key) * 1.15);
	}
	// All over the floor that floods have left bare, the more the nearer the water.
	const bare = stonyOf(lie);
	const APART = 1.7;
	for (let i = -26; i <= 26; i++)
		for (let j = 0; j * APART < Math.min(70, far); j++) {
			const key = 200_000 + (i + 40) * 100 + j;
			const x = (i + chance(key, 4)) * APART;
			const z = 8 - (j + chance(key, 5)) * APART;
			const { off, out } = valley.placeAt(x, z);
			if (off < 0.6 || out > 3) continue;
			if (
				chance(key, 3) >
				0.42 * lie.stones * smooth(1.5 * bare, 0.2 * bare, off)
			)
				continue;
			put(x, z, size(key) * 0.8);
		}
	return out;
}
