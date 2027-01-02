/** Where each waterfall lies round those who act: they stand about the origin on level ground, and see it along -z. */
import { hash2, noise2 } from "../../algorithms/value-noise";
import { clamp, mix, smooth } from "../../algorithms/vector";
import { backFrom, type Place, waterfall } from "../../algorithms/waterfall";
import type { Tree, Trees } from "../open-trees";
import { footAt } from "../open-trees";
import { type Asked, layoutOf } from "./site";
import { type Boulder, bouldersOf, type Lie, valleyOf } from "./valley";

const SEED = 7;
/** Metres round those who stand on the cliff that are level. */
const LEVEL = 20;

/** What is made for one is asked for again by its land and its trees; more than a few are not kept. */
const cache = new Map<string, ReturnType<typeof made>>();
const KEPT = 4;
function made(asked: Asked) {
	const { form, far, reach, ends, valley: lies } = layoutOf(asked);
	const { high } = form;
	const falls = waterfall(form, SEED);
	const up =
		lies?.up ??
		falls.edge.reduce((a, b) =>
			Math.hypot(b.x, b.z) < Math.hypot(a.x, a.z) ? b : a,
		).top;
	const foot = [falls.foot, falls.seeps].flatMap((all) =>
		all.filter((_, i) => i % Math.ceil(all.length / 60) === 0),
	);
	const toFoot = (x: number, z: number) =>
		Math.sqrt(
			foot.reduce(
				(least, f) => Math.min(least, (x - f.x) ** 2 + (z - f.z) ** 2),
				Infinity,
			),
		);
	const size = Math.min(1, high / 30);
	const low = ends.filter(([, y]) => y === 0);
	const site = lies && {
		...lies,
		far,
		reach,
		high,
		flow: form.flow + (form.springs?.flow ?? 0),
		half: Math.max(...low.map(([x]) => Math.abs(x))),
		front: Math.max(...low.map(([, , z]) => z)),
		toFoot,
	};
	const valley = site && valleyOf(site);
	const { from } = falls;
	const [ax, az] = [form.lip[0]!, form.lip.at(-1)!].map(
		([x, z]) => x * -from[1] + z * from[0],
	) as [number, number];
	/** From one of the hills behind a fall to the next: hills, however small it is. */
	const broad = Math.max(15, high * 0.9);
	/** Behind the edge of the cliff the land goes on as high, nearly level; and `s` metres behind it, to both sides of the river, up into its hills. */
	const topAt = (x: number, z: number, s = Infinity) => {
		const off = Math.hypot(x, z);
		const over = falls.level + form.rise - up;
		const hills =
			5 * size * (noise2(x / (90 * size), z / (90 * size), 9) - 0.4);
		if (!valley) return (over + hills) * smooth(LEVEL * 1.4, LEVEL * 5, off);
		const across = x * -from[1] + z * from[0];
		const aside = Math.max(
			Math.min(ax, az) - across,
			across - Math.max(ax, az),
		);
		const goes =
			smooth(0.1 * high, Math.max(16, 2.6 * high), aside) *
			smooth(0, high, s) *
			(0.65 + 0.7 * noise2(x / broad, z / broad, 23));
		return over + hills + 0.75 * lies.lie.over * high * goes;
	};
	const groundAt = valley ? valley.groundAt : topAt;
	/** How thick woods stand: not where one acts, nor before the view from there. */
	const woodsAt = (x: number, z: number) => {
		// (Before a valley they stand up to the very edge.)
		if (lies) return mix(0.6, 1, noise2(x / 23, z / 23, 13));
		const off = Math.hypot(x, z);
		const own = noise2(x / (70 * size + 20), z / (70 * size + 20), 13);
		return (
			smooth(0.3, 0.52, own + 0.35 * smooth(LEVEL * 2, LEVEL * 9, off)) *
			smooth(LEVEL * 1.25, LEVEL * 2, off)
		);
	};
	return {
		form,
		falls,
		up,
		size,
		groundAt,
		topAt,
		woodsAt,
		...(site && valley && { site, valley }),
	};
}
export function siteOf(asked: Asked) {
	const key = Object.values(asked).join("/");
	let own = cache.get(key);
	if (own) return own;
	own = made(asked);
	cache.set(key, own);
	if (cache.size > KEPT) cache.delete(cache.keys().next().value!);
	return own;
}
export type LaidOut = ReturnType<typeof siteOf>;

/** What the shader of the land is told at each corner (../open-hills.ts). */
type Sheet = { position: number[]; info: number[]; index: number[] };
/** Far woods are seen as a roof, so high over the ground. */
const ROOF = 9;

/** Lines from `-far` to `far` through 0: `step` apart at first, and further on ever more, by `grows` of how far off they are. */
function linesOf(far: number, step: number, grows: number) {
	const at = [0];
	while (at.at(-1)! < far)
		at.push(at.at(-1)! + Math.max(step, at.at(-1)! * grows));
	return [
		...at
			.slice(1)
			.map((v) => -v)
			.toReversed(),
		...at,
	];
}

/** All land: what lies behind the edge of the cliff, and the shore of the pool if one stands on that. */
export function landOf(site: LaidOut): Sheet[] {
	const { falls, form, up, size, topAt, woodsAt, valley } = site;
	const { edge, from } = falls;
	const [long, slope] = form.river;
	const lip = edge.filter(({ on }) => on);
	const turns = falls.foot.at(-1)!.u * 0.5;
	// The banks of the river, from both ends of the lip.
	const back = Array.from({ length: 25 }, (_, i) => (long * i) / 24);
	const banks = [lip[0]!, lip.at(-1)!].map((it) =>
		back.map((s) => backFrom(it, from, s, turns)),
	);
	const round = [
		...lip.map(({ x, z }): Place => [x, z]),
		...banks[1]!,
		...banks[0]!.toReversed(),
	];
	/** Metres into the river from its bank; less than 0 on dry land. */
	const intoRiver = (x: number, z: number) => {
		let inside = false;
		for (let i = 0, j = round.length - 1; i < round.length; j = i++) {
			const [[ax, az], [bx, bz]] = [round[i]!, round[j]!];
			if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax)
				inside = !inside;
		}
		let near = Infinity;
		for (const line of banks)
			for (let i = 1; i < line.length; i++) {
				const [[ax, az], [bx, bz]] = [line[i - 1]!, line[i]!];
				const t = clamp(
					((x - ax) * (bx - ax) + (z - az) * (bz - az)) /
						((bx - ax) ** 2 + (bz - az) ** 2),
				);
				near = Math.min(
					near,
					Math.hypot(x - mix(ax, bx, t), z - mix(az, bz, t)),
				);
			}
		return inside ? near : -near;
	};
	const net = (
		lines: readonly number[],
		place: (
			x: number,
			z: number,
			cell: number,
		) =>
			| readonly [x: number, y: number, z: number, shore: number, woods: number]
			| undefined,
	): Sheet => {
		const own: Sheet = { position: [], info: [], index: [] };
		const known: number[] = [];
		const cellAt = (i: number) =>
			Math.min(
				lines[i]! - (lines[i - 1] ?? -Infinity),
				(lines[i + 1] ?? Infinity) - lines[i]!,
			);
		for (const [j, z] of lines.entries())
			for (const [i, x] of lines.entries()) {
				const it = place(x, z, Math.min(cellAt(i), cellAt(j)));
				known.push(it ? own.position.length / 3 : -1);
				if (!it) continue;
				own.position.push(it[0], it[1], it[2]);
				own.info.push(20, it[3], it[4]);
			}
		const wide = lines.length;
		for (let j = 0; j + 1 < wide; j++)
			for (let i = 0; i + 1 < wide; i++) {
				const k = j * wide + i;
				const [a, b, c, d] = [k, k + 1, k + wide, k + wide + 1].map(
					(n) => known[n]!,
				) as [number, number, number, number];
				for (const three of a < 0 || d < 0
					? [
							[a, c, b],
							[b, c, d],
						]
					: [
							[a, c, d],
							[a, d, b],
						])
					if (three.every((n) => n >= 0)) own.index.push(...three);
			}
		return own;
	};
	/** The land `s` metres behind a place of the edge. */
	const landAt = (
		x: number,
		z: number,
		s: number,
		best: (typeof edge)[number],
	) => {
		// (Along the lip itself it is the bed of the river.)
		const own = intoRiver(x, z);
		const river = best.on && s < size ? Math.abs(own) : own;
		const woods =
			woodsAt(x, z) *
			smooth(valley ? -1 : 6 * size, valley ? 1.5 : 30 * size, s) *
			smooth(0, valley ? 3 : 14 * size, -river);
		const roof =
			ROOF *
			size *
			smooth(0.35, 0.75, woods) *
			smooth(150, 260, Math.hypot(x, z));
		// (Where one acts it is level right up to the edge.)
		const acted = valley ? 0 : smooth(LEVEL * 2, LEVEL * 0.6, Math.hypot(x, z));
		const dry = mix(
			best.top - up - 0.12 * size,
			topAt(x, z, s) + slope * Math.min(s, long) * (1 - acted),
			smooth(0, mix(14 * size, 1.2, acted), s),
		);
		const bed =
			form.high +
			Math.min(0, falls.level - form.high) -
			up +
			slope * Math.min(s, long) -
			2.4 * size;
		return [
			x,
			mix(dry, bed, smooth(-5 * size, 4 * size, river)) + roof,
			z,
			6,
			// (Near by one sees the ground that they stand on, and from further off their leaves alone.)
			valley ? woods * smooth(28, 90, Math.hypot(x, z)) : woods,
		] as const;
	};
	/** The first metres behind the edge, which the net only comes near to; and right at it down behind the cliff, whose stones do not all come up as high. */
	const along = (step: number): Sheet => {
		const own: Sheet = { position: [], info: [], index: [] };
		const ROWS = 4;
		// (No more than its stones: a high one leans back, and it would hang before that.)
		const under = Math.min(0.3, 0.12 * form.high);
		edge.forEach((it, i) => {
			const wide = 1.4 * Math.max(step, 0.045 * Math.hypot(it.x, it.z));
			for (let j = 0; j <= ROWS; j++) {
				const s = (wide * Math.max(0, j - 1)) / (ROWS - 1);
				const [x, y, z, over, woods] = landAt(
					it.x - it.nx * s,
					it.z - it.nz * s,
					s,
					it,
				);
				own.position.push(x, j || it.on ? y : y - under, z);
				own.info.push(20, over, woods);
				if (!i || !j) continue;
				const k = i * (ROWS + 1) + j;
				const [a, b, c, d] = [k - ROWS - 2, k - ROWS - 1, k - 1, k];
				own.index.push(a, c, b, b, c, d);
			}
		});
		return own;
	};
	const far = Math.min(4200, form.high * 90);
	const step = 1.6 * Math.max(size, 0.12);
	const out = [
		along(step),
		net(linesOf(far, step, 0.045), (x, z, cell) => {
			const { best, off } = behindEdge(edge, x, z);
			if (off < -0.62 * cell) return undefined;
			// (What lies nearly on the edge is drawn onto it: so the land ends where the cliff does.)
			const on = off < 0.62 * cell;
			const [px, pz] = on ? [best.x, best.z] : [x, z];
			const s = on ? 0 : off;
			return landAt(px, pz, s, best);
		}),
	];
	return out;
}
/** The valley before the cliff, as ./valley-glsl.ts wants it. */
export function valleyLand(site: LaidOut): Sheet | undefined {
	const { falls, form, size, site: lies, valley } = site;
	if (!valley || !lies) return undefined;
	const own: Sheet = { position: [], info: [], index: [] };
	const xs = linesOf(1100, 0.85, 0.034);
	const zs = [
		...linesOf(1100, 0.85, 0.034).filter((z) => z > 0),
		// (Finer where the pool lies, that is seen from far.)
		...linesOf(form.high + 1.4 * lies.far, 0.85, 0.022).filter((z) => z <= 0),
	].toSorted((a, b) => a - b);
	const wide = xs.length;
	const known = new Int32Array(wide * zs.length).fill(-1);
	for (const [j, z] of zs.entries())
		for (const [i, x] of xs.entries()) {
			const cell = Math.max((xs[i + 1] ?? 1e4) - x, (zs[j + 1] ?? 1e4) - z);
			// (Under the land behind the cliff there is none of it.)
			if (behindEdge(falls.edge, x, z).off > 2 * cell + 6 * size) continue;
			const { y, off, out } = valley.placeAt(x, z);
			known[j * wide + i] = own.position.length / 3;
			own.position.push(x, y, z);
			own.info.push(off, out, brushAt(lies.lie, off, out, Math.hypot(x, z)));
		}
	for (let j = 0; j + 1 < zs.length; j++)
		for (let i = 0; i + 1 < wide; i++) {
			const k = j * wide + i;
			const [a, b, c, d] = [k, k + 1, k + wide, k + wide + 1].map(
				(n) => known[n]!,
			) as [number, number, number, number];
			if (Math.min(a, b, c, d) < 0) continue;
			own.index.push(a, c, d, a, d, b);
		}
	return own;
}
/** How thick bushes stand so far from the water, and so far up the side. */
const brushAt = ({ brush }: Lie, off: number, out: number, far: number) =>
	brush *
	smooth(1.2, 4, off) *
	// (On its floor too, but where those who act can go.)
	Math.max(
		smooth(-1.5, 3.5, out),
		0.5 * smooth(3, 7, off) * smooth(15, 24, far),
	);
/** Metres behind the edge of the cliff, less than 0 before it, and the place of it that is nearest. */
function behindEdge(edge: LaidOut["falls"]["edge"], x: number, z: number) {
	let [best, off] = [edge[0]!, Infinity];
	for (const it of edge) {
		const d = (x - it.x) ** 2 + (z - it.z) ** 2;
		if (d < off) [best, off] = [it, d];
	}
	const side = (x - best.x) * best.nx + (z - best.z) * best.nz;
	return { best, off: Math.sqrt(off) * (side > 0 ? -1 : 1) };
}

/** Oaks, zelkovas, beeches and cedars, by their places in ../../parts/trees/species.ts. */
export const SORTS = [0, 1, 2, 3] as const;
/** The trees near by: beyond them the land shows its woods from afar. */
export function treesOf(site: LaidOut): Trees {
	const {
		groundAt,
		woodsAt,
		falls,
		form,
		topAt,
		size,
		up,
		valley,
		site: lies,
	} = site;
	const list: Tree[] = [];
	const APART = valley ? 5.4 : 6.4;
	// (Before a high fall its sides are seen from further on too.)
	const FAR = lies ? clamp(lies.far, 190, 360) : 190;
	const reach = Math.ceil(FAR / APART);
	for (let i = -reach; i <= reach; i++)
		for (let j = -reach; j <= 10; j++) {
			const chance = (use: number) => hash2(i, j, SEED + use * 131);
			const x = (i + 0.15 + 0.7 * chance(1)) * APART;
			const z = (j + 0.15 + 0.7 * chance(2)) * APART;
			const off = Math.hypot(x, z);
			if (off > FAR || off < 13) continue;
			const { off: behind } = behindEdge(falls.edge, x, z);
			const high = behind > 0;
			let many = woodsAt(x, z) * 0.9;
			let tall = 1;
			if (high) {
				// (None in the river, nor so near that it would lean over that.)
				const across = x * -falls.from[1] + z * falls.from[0];
				const [a, b] = [form.lip[0]!, form.lip.at(-1)!].map(
					([lx, lz]) => lx * -falls.from[1] + lz * falls.from[0],
				) as [number, number];
				if (across > Math.min(a, b) - 2 && across < Math.max(a, b) + 2)
					continue;
				if (behind < (valley ? 1.5 : 3 + 3 * size)) continue;
			} else {
				if (!valley || !lies || behind > -2) continue;
				const { off: dry, out } = valley.placeAt(x, z);
				if (dry < 4 || out < 1.5) continue;
				// (Fewer near by, where each is seen whole; and lower than those over the cliff.)
				many = lies.lie.trees * mix(0.45, 1, smooth(30, 60, off));
				tall = 0.72;
				if (off > 190) [many, tall] = [many * 0.6, 1.2];
			}
			if (high && valley) {
				tall = 1.25;
			}
			if (chance(3) > many) continue;
			const ground = high
				? (px: number, pz: number) => topAt(px, pz, behind)
				: groundAt;
			const which = chance(4);
			const model =
				SORTS[
					which < 0.42 ? 0 : which < 0.6 && !valley ? 1 : which < 0.74 ? 2 : 3
				]!;
			const own = (model === 3 ? 13 : 9.5) * tall * mix(0.7, 1.2, chance(5));
			list.push({
				model,
				x,
				// (On the sides they stand among bushes: one sees their crowns, and no trunks.)
				y: footAt(ground, x, z) - (high || !valley ? 0 : 0.2 * own),
				z,
				tall: own,
				turn: chance(6) * 2 * Math.PI,
				seed: 1 + Math.floor(chance(7) * 900),
				shade: (high ? 1 : 0.8) * mix(0.86, 1.06, chance(8)),
			});
		}
	const bush = (
		x: number,
		y: number,
		z: number,
		tall: number,
		chance: (use: number) => number,
		sunk = 0.26,
	) =>
		list.push({
			model:
				chance(21) < 0.6 ? SORTS[0] : chance(21) < 0.86 ? SORTS[2] : SORTS[3],
			x,
			// (Of a bush one sees no trunk.)
			y: y - sunk * tall,
			z,
			tall,
			turn: chance(22) * 2 * Math.PI,
			seed: 1 + Math.floor(chance(23) * 900),
			shade: mix(0.7, 0.95, chance(24)),
		});
	if (!valley || !lies) return { list, sorts: SORTS, sheds: false };
	// Bushes along the very edge of the cliff, and on its own steps.
	let since = 0;
	for (const [k, it] of falls.edge.entries()) {
		const last = falls.edge[k - 1];
		since += last ? Math.hypot(it.x - last.x, it.z - last.z) : 0;
		if (it.on || Math.hypot(it.x, it.z) > 260) continue;
		const chance = (use: number) => hash2(k, 5, SEED + use * 131);
		if (since < 1.5 + 2 * chance(1)) continue;
		since = 0;
		// (Some lean out over it.)
		const back = 1.7 * chance(2) - 0.5;
		bush(
			it.x - it.nx * back,
			it.top - up,
			it.z - it.nz * back,
			(3 + 3.4 * chance(3)) * Math.max(0.5, size),
			chance,
		);
	}
	const { trees, clings = 1 } = lies.lie;
	for (const [k, { x, y, z, steep }] of falls.rests(2.6).entries()) {
		const chance = (use: number) => hash2(k, 6, SEED + use * 131);
		// (What hangs down over a wall hides that.)
		const hangs = steep === Infinity;
		const many = hangs
			? 0.95
			: steep < 0.3
				? 0.9 * trees
				: trees > 0.8
					? 0.95
					: 0.6 * trees;
		if (chance(1) > many * clings || Math.hypot(x, z) > 190) continue;
		const tall = hangs
			? 3.2 + 2.6 * chance(3)
			: (1.8 + 4.4 * chance(3) ** 2) * mix(0.5, 1.3, trees);
		bush(x, y - up, z, tall, chance, steep > 0.6 ? 0.6 : 0.4);
	}
	// And near by, where one would see that the sides are only painted.
	const [NEAR, EACH] = [58, 2.9];
	const many = Math.ceil(NEAR / EACH);
	for (let i = -many; i <= many; i++)
		for (let j = -many; j <= 6; j++) {
			const chance = (use: number) => hash2(i, j, SEED + 500 + use * 131);
			const [x, z] = [
				(i + 0.1 + 0.8 * chance(1)) * EACH,
				(j + 0.1 + 0.8 * chance(2)) * EACH,
			];
			const off = Math.hypot(x, z);
			if (off > NEAR || behindEdge(falls.edge, x, z).off > -1.5) continue;
			const { y, off: dry, out } = valley.placeAt(x, z);
			// (Those on its floor hide nothing.)
			const low = smooth(2.5, 0, out);
			if (dry < 2.2 || off < mix(9, 15, low)) continue;
			if (chance(3) > lies.lie.brush * mix(0.85, 0.4, low)) continue;
			bush(
				x,
				y,
				z,
				mix(2.4 + 3.4 * chance(4), 0.7 + 0.8 * chance(4), low),
				chance,
			);
		}
	return { list, sorts: SORTS, sheds: false };
}
/** Boulders in its stream and about its pool. */
export const stonesOf = ({ site, valley }: LaidOut): Boulder[] =>
	site && valley ? bouldersOf(valley, site, SEED) : [];
