import type { Mesh } from "../mesh";
import { mix, smooth } from "../vector";
import { drop, evenly, type Face, type Sample } from "./drop";
import { fanned } from "./faces";
import type { Brink } from "./flow";
import type { WaterfallForm } from "./kinds";
import { placeAt, type Along } from "./line";

/** The water as it goes over one place of the lip. */
export type Column = { at: Along; brink: Brink; way: Sample[]; to: Goes };
/** Where on the cliff it is once it is `down` metres under the lip: what runs over rock spreads along that, and along its banks too. */
export type Goes = (down: number) => Pick<Along, "x" | "z" | "nx" | "nz">;

/** Seconds from one row of the sheet to the next, about; and how few and how many of them there are. */
const [EACH, FEW, MANY] = [0.13, 18, 72] as const;

/** `share`: of the speed at which the water leaves the lip, for what falls behind the rest and nearer to the rock. */
export function columnsOf(
	line: readonly Along[],
	brinks: readonly Brink[],
	face: (i: number) => Face,
	share = 1,
	to: (i: number) => Goes = (i) => () => line[i]!,
): Column[] {
	const ways = line.map((_, i) => {
		const { fast, holds, q } = brinks[i]!;
		return drop(face(i), { fast: fast * share, holds: holds * share, q });
	});
	const longest = Math.max(
		...ways.map((way, i) => (brinks[i]!.q > 0 ? way.at(-1)!.t : 0)),
	);
	const rows = Math.min(MANY, Math.max(FEW, Math.ceil(longest / EACH)));
	return line.map((at, i) => ({
		at,
		brink: brinks[i]!,
		way: evenly(ways[i]!, rows),
		to: to(i),
	}));
}

/** Where along the lip, from 0 to 1, the water runs once it is `down` metres under it that left it at `share`. */
export function gathered(
	{ gathers = [] }: Pick<WaterfallForm, "gathers">,
	share: number,
	down: number,
) {
	let own = share;
	for (const { from, to, into } of gathers) {
		// (It takes some metres to come together, and to go apart again.)
		const ease = (to - from) * 0.22;
		const t =
			smooth(from - ease, from, down) * (1 - smooth(to, to + ease, down));
		if (t <= 0) continue;
		const all = into.reduce((sum, [, wide]) => sum + wide, 0);
		let [k, begins] = [0, 0];
		while (k + 1 < into.length && share * all > begins + into[k]![1])
			begins += into[k++]![1];
		const [at, wide] = into[k]!;
		own = mix(own, at + share * all - begins - wide / 2, t);
	}
	return own;
}

/** How water goes from each place of the lip: `path` is the line of the whole cliff, and `from` and `to` where on that the lip begins and ends. */
export function goesOver(
	line: readonly Along[],
	form: Pick<WaterfallForm, "fan" | "high" | "gathers">,
	path: readonly Along[],
	[from, to]: readonly [number, number],
) {
	const wide = line.at(-1)!.u;
	return (i: number): Goes => {
		const at = line[i]!;
		if (!form.fan && !form.gathers?.length) return () => at;
		const share = at.u / wide;
		const begins = placeAt(path, mix(from, to, share));
		return (down) => {
			const own = gathered(form, share, down);
			const aside = fanned(form, down) * (2 * own - 1);
			const goes = placeAt(
				path,
				begins.u + aside + (own - share) * (to - from),
			);
			const [nx, nz] = [
				at.nx + goes.nx - begins.nx,
				at.nz + goes.nz - begins.nz,
			];
			const long = Math.hypot(nx, nz) || 1;
			return {
				x: at.x + goes.x - begins.x,
				z: at.z + goes.z - begins.z,
				nx: nx / long,
				nz: nz / long,
			};
		};
	};
}

/**
 * The lip as what goes over it goes: a narrow fall comes down as one, however its lip bends, or its two sides would cross on
 * the way out. Over a wide one each part goes square to its own.
 */
export function abreast(
	line: readonly Along[],
	{ high, ledges, lean }: Pick<WaterfallForm, "high" | "ledges" | "lean">,
): Along[] {
	const [mx, mz] = upstream(line);
	// (Thrown out by its own speed, and by the steps under it.)
	const out = ledges.reduce(
		(sum, [drop, wide, slide = lean]) => sum + wide + drop * slide,
		0.55 * Math.sqrt(high),
	);
	const t = smooth(0.12, 0.7, out / line.at(-1)!.u);
	if (!t) return [...line];
	return line.map((at) => {
		const [nx, nz] = [mix(at.nx, -mx, t), mix(at.nz, -mz, t)];
		const long = Math.hypot(nx, nz) || 1;
		return { ...at, nx: nx / long, nz: nz / long };
	});
}

/** Which way the river comes from: square to the line from one end of the lip to the other. */
export function upstream(line: readonly Along[]) {
	const [a, b] = [line[0]!, line.at(-1)!];
	const [dx, dz] = [b.x - a.x, b.z - a.z];
	const long = Math.hypot(dx, dz) || 1;
	return [dz / long, -dx / long] as const;
}
/** Metres back from the lip to each row of the river, as parts of how far it goes. */
export function rowsBack(long: number, first: number) {
	const back = [0];
	for (let s = first; s < long * 0.85; s = s * 1.55 + first * 0.4) back.push(s);
	back.push(long);
	return back;
}
/** `back` metres up the river from a place of the lip: square to the lip at first, and ever more the way that it all comes. */
export function backFrom(
	{ x, z, nx, nz }: Along,
	[mx, mz]: readonly [number, number],
	back: number,
	turns: number,
): readonly [number, number] {
	const STEPS = 12;
	let [px, pz] = [x, z];
	for (let i = 0; i < STEPS; i++) {
		const t = smooth(0, turns, ((i + 0.5) / STEPS) * back);
		const [dx, dz] = [mix(-nx, mx, t), mix(-nz, mz, t)];
		const far = Math.hypot(dx, dz) || 1;
		px += ((dx / far) * back) / STEPS;
		pz += ((dz / far) * back) / STEPS;
	}
	return [px, pz];
}

/** Metres that what falls has spread along the lip in the air: torn up it goes apart at both ends of the fall. */
export function spread(
	{ u }: Along,
	wide: number,
	high: number,
	{ y, broken }: Sample,
) {
	return (
		// (A narrow one stays together, however far it falls.)
		Math.min(0.05 * (high - y) * Math.min(1, broken), 0.22 * wide) *
		((2 * u) / (wide || 1) - 1) ** 5
	);
}

/**
 * The river, the lip and all that falls, as one skin over the water, so that the pattern on it goes on without a seam.
 * `extra.water`: metres along the lip, seconds since the water left it (less than 0 above it), the same for spray, and how
 * thick it is. `most`: how high over `high` it lies on the lip at most, where no rock of its own stands at the ends of that to hide how it climbs there. `threads`: into threads so many times as thick as all of it would be; `clings`: from 0 to 1, how white it is from the first, and keeps to its channels, as what seeps out of rock does. `extra.state`: how far it has broken up, how many times as wide as at the lip it lies, how much of the way down is behind it, and whether it runs over rock. `extra.side`: how far the nearest dry place is, as parts of how far the edge of the water is frayed there.
 */
export function sheet(
	columns: readonly Column[],
	form: Pick<
		WaterfallForm,
		"high" | "river" | "fan" | "rock" | "talus" | "gathers"
	>,
	level: number,
	{
		river = true,
		thick = 1,
		threads = 1,
		clings = 0,
		most = Infinity,
	}: {
		river?: boolean;
		thick?: number;
		threads?: number;
		clings?: number;
		most?: number;
	} = {},
): Mesh {
	const [long, slope, white] = form.river;
	const line = columns.map(({ at }) => at);
	const main = upstream(line);
	const wide = line.at(-1)!.u;
	const even =
		columns.reduce((sum, { brink }) => sum + brink.deep, 0) / columns.length;
	const first = Math.max(0.04, even * 0.8);
	// (From the river down to the lip.)
	const back = river ? rowsBack(long, first).slice(1).toReversed() : [];
	const falls = columns[0]!.way.length;
	const rows = back.length + falls;
	const count = columns.length * rows;
	const position = new Float32Array(count * 3);
	const water = new Float32Array(count * 4);
	const state = new Float32Array(count * 4);
	const mean =
		columns.reduce((sum, { brink }) => sum + brink.fast, 0) / columns.length;
	// (Beside the last water there is it runs out to nothing on the same way down.)
	const ways = columns.map(
		({ brink, way }, i) =>
			(brink.q
				? undefined
				: [columns[i - 1], columns[i + 1]].find((next) => next?.brink.q)
			)?.way ?? way,
	);
	const since = timesOf(columns, ways, form.high);
	const much = soaked(columns, ways);
	// (Over all that stands out of the rock it runs down, of which the net is not as fine as its own.)
	const lies = 0.002 * form.high + 0.45 * form.rock.push;
	columns.forEach(({ at, brink, to }, i) => {
		const way = ways[i]!;
		// (Rock that stands out of the water has none on it: there the skin ends as high as the river.)
		const top = form.high + Math.min(brink.rock, level);
		// How long it takes from there to the lip: the same for all of it but for the last metres, or its pattern would be drawn aside.
		const before = (s: number) => {
			const near = 12 * even;
			const own = Math.min(s, near);
			return own / mix(brink.fast, mean, 0.5) + (s - own) / (mean * 0.8);
		};
		back.forEach((s, j) => {
			const k = i * rows + j;
			const [x, z] = backFrom(at, main, s, wide * 0.5);
			const t = smooth(0, 5 * even + 0.02, s);
			// (Its level sinks towards the lip, and there it lies as deep over the rock as it leaves it.)
			const lip = Math.min(top + brink.deep, form.high + most);
			const y = mix(lip, form.high + level * 0.94, t) + slope * s;
			position.set([x, y, z], k * 3);
			// (Further up it lies over all rock there is on the lip.)
			const thick = mix(
				brink.deep,
				Math.max(brink.deep, 0.94 * level, even),
				t,
			);
			water.set([at.u, -before(s), -before(s), thick], k * 4);
			state.set([white * mix(0.75, 1, t), 1, 0, 0], k * 4);
		});
		const highest = Math.min(
			Math.min(way[0]!.y, form.high + level) + brink.deep,
			form.high + most,
		);
		way.forEach((sample, j) => {
			const { t, light } = since(i, sample);
			const {
				out,
				y,
				fast: [vx, vy],
				broken,
				touch,
			} = sample;
			const k = i * rows + back.length + j;
			const speed = Math.hypot(vx, vy) || 1;
			// (Torn up it takes more room, with the air in it.)
			const torn =
				0.03 * (form.high - y) * Math.min(1, broken) * (1 - 0.85 * touch);
			const q = much[i * falls + j]!;
			const deep =
				(q / Math.max(speed, brink.fast)) * thick +
				(q > 0 ? torn + lies * touch * (y > form.talus ? 1 : 0.1) : 0);
			// (It ends at the pool, however thick it is.)
			const lifts = j === way.length - 1 ? 0 : 1;
			const [ox, oy] = [(vy / speed) * deep, (vx / speed) * deep * lifts];
			const aside = spread(at, wide, form.high, sample);
			const { x, z, nx, nz } = to(form.high - y);
			position.set(
				[
					x + nx * (out + ox) + nz * aside,
					Math.min(y + oy, highest),
					z + nz * (out + ox) - nx * aside,
				],
				k * 3,
			);
			water.set(
				[at.u, t, light, (threads * q) / Math.max(speed, brink.fast)],
				k * 4,
			);
			state.set(
				[
					Math.max(
						clings,
						Math.max(white * 0.75 * (1 - Math.min(1, broken)), 0) + broken,
					),
					1,
					1 - y / form.high,
					Math.max(clings, touch),
				],
				k * 4,
			);
		});
	});
	const wet = (i: number, j: number) =>
		(j < back.length
			? columns[i]!.brink.q
			: much[i * falls + j - back.length]!) > 0;
	const { side, parted } = edges(
		{ position, water, state },
		columns,
		rows,
		form,
		wet,
	);
	const normal = normals(position, columns.length, rows);
	const index: number[] = [];
	for (let i = 0; i + 1 < columns.length; i++) {
		for (let j = 0; j + 1 < rows; j++) {
			// (Over dry rock nothing falls, but the river lies behind that too.)
			if (j + 1 >= back.length && !wet(i, j + 1) && !wet(i + 1, j + 1))
				continue;
			const k = i * rows + j;
			if (parted[k] || parted[k + 1]) continue;
			index.push(k, k + 1, k + rows, k + 1, k + rows + 1, k + rows);
		}
	}
	return {
		position,
		normal,
		index: Uint32Array.from(index),
		extra: {
			water: { size: 4, data: water },
			state: { size: 4, data: state },
			side: { size: 1, data: side },
		},
	};
}

/** For each metre that water has run down over rock it goes out so far to both sides, where that is dry. */
const SOAKS = 0.14;
/** How much comes over each metre, in square metres a second, for each row of each column: once it has struck rock its streams run into one another. */
export function soaked(
	columns: readonly Column[],
	ways: readonly (readonly Sample[])[],
) {
	const many = columns.length;
	const rows = ways[0]!.length;
	const each = columns.at(-1)!.at.u / (many - 1);
	const much = new Float64Array(many * rows);
	const struck = ways.map((way) => way.find(({ touch }) => touch > 0)?.y ?? 0);
	const more = new Float64Array(many + 1);
	for (let j = 0; j < rows; j++) {
		more.fill(0);
		for (let i = 0; i < many; i++) {
			const { q } = columns[i]!.brink;
			if (!q) continue;
			const down = Math.max(0, struck[i]! - ways[i]![j]!.y);
			const reach = Math.floor((SOAKS * down) / each);
			const [from, to] = [
				Math.max(0, i - reach),
				Math.min(many, i + reach + 1),
			];
			more[from]! += q / (to - from);
			more[to]! -= q / (to - from);
		}
		let own = 0;
		for (let i = 0; i < many; i++) {
			own += more[i]!;
			much[i * rows + j] = own > 1e-7 ? own : 0;
		}
	}
	return much;
}
/** Metres to each side of a place over which its times are evened out, and heights that they are asked for at. */
const [EVENS, HEIGHTS] = [5, 56] as const;
/**
 * How long ago the water at one height left the lip, evened out along that: over uneven rock one place is a little later than
 * the next, and the pattern on the water, which goes by time, would come down in zigzags.
 */
function timesOf(
	columns: readonly Column[],
	ways: readonly (readonly Sample[])[],
	high: number,
) {
	const top = high * 1.12;
	const many = columns.length;
	/** Sums over all columns before each, for each height: of the time, of that of spray, and how many are wet. */
	const sums = [0, 1, 2].map(
		() => new Float64Array((many + 1) * (HEIGHTS + 1)),
	);
	for (let i = 0; i < many; i++) {
		const way = ways[i]!;
		const wet = columns[i]!.brink.q > 0 ? 1 : 0;
		let k = 0;
		for (let n = 0; n <= HEIGHTS; n++) {
			const y = top * (1 - n / HEIGHTS);
			while (k + 2 < way.length && way[k + 1]!.y > y) k++;
			const [a, b] = [way[k]!, way[k + 1]!];
			const t = Math.min(1, Math.max(0, (a.y - y) / (a.y - b.y || 1)));
			const [at, next] = [i, i + 1].map((c) => c * (HEIGHTS + 1) + n) as [
				number,
				number,
			];
			sums[0]![next] = sums[0]![at]! + wet * mix(a.t, b.t, t);
			sums[1]![next] = sums[1]![at]! + wet * mix(a.light, b.light, t);
			sums[2]![next] = sums[2]![at]! + wet;
		}
	}
	const each = columns.at(-1)!.at.u / (many - 1);
	const reach = Math.max(1, Math.round(Math.min(EVENS, high * 0.2) / each));
	return (i: number, { t, light, y }: Sample) => {
		const [from, to] = [Math.max(0, i - reach), Math.min(many, i + reach + 1)];
		const n = Math.min(HEIGHTS, Math.max(0, (1 - y / top) * HEIGHTS));
		const [low, share] = [Math.min(HEIGHTS - 1, Math.floor(n)), n % 1];
		const mean = (of: 0 | 1) => {
			const at = (row: number) => {
				const all = (use: number) =>
					sums[use]![to * (HEIGHTS + 1) + row]! -
					sums[use]![from * (HEIGHTS + 1) + row]!;
				return all(of) / all(2);
			};
			return mix(at(low), at(low + 1), n === HEIGHTS ? 1 : share);
		};
		const own = mean(0);
		return Number.isFinite(own) ? { t: own, light: mean(1) } : { t, light };
	};
}

/** Metres that the edge of what falls is frayed, at most. */
const FRAYS = 2.4;
/**
 * How the water lies side by side: thinner where it has spread, for `water` and `state`; how far each place is from the
 * nearest dry one; and where what falls has come apart into several, 1 at the last place before each gap.
 */
function edges(
	{
		position,
		water,
		state,
	}: Record<"position" | "water" | "state", Float32Array>,
	columns: readonly Column[],
	rows: number,
	form: Pick<WaterfallForm, "high" | "fan" | "gathers">,
	wet: (i: number, j: number) => boolean,
) {
	const many = columns.length;
	const side = new Float32Array(many * rows);
	const parted = new Uint8Array(many * rows);
	const wide = columns.at(-1)!.at.u;
	const frays = Math.min(FRAYS, form.high / 20);
	const [long, left] = [new Float64Array(many), new Float64Array(many)];
	for (let j = 0; j < rows; j++) {
		const down = form.high - position[j * 3 + 1]!;
		// (What comes out round a bend of the rock is drawn out too, but stays whole.)
		const most =
			(form.gathers?.length ? 4 : 14) * (1 + (2 * fanned(form, down)) / wide);
		for (let i = 0; i + 1 < many; i++) {
			const k = i * rows + j;
			const [a, b] = [columns[i]!.at, columns[i + 1]!.at];
			const dx = position[(k + rows) * 3]! - position[k * 3]!;
			const dz = position[(k + rows) * 3 + 2]! - position[k * 3 + 2]!;
			long[i] = Math.abs(dx * a.nz - dz * a.nx);
			if (long[i]! > most * (b.u - a.u)) parted[k] = 1;
		}
		/** One piece of water from one place to another, with how far each of them is from its first. */
		let first = 0;
		for (let i = 0; i < many; i++) {
			const k = i * rows + j;
			const dry = !wet(i, j);
			if (dry) first = i;
			left[i] = i === first ? 0 : left[i - 1]! + long[i - 1]!;
			const ends = i + 1 === many || parted[k] || !wet(i + 1, j);
			if (!ends) continue;
			const last = i + 1 < many && !parted[k] ? i + 1 : i;
			const all = left[i]! + (last > i ? long[i]! : 0);
			const own = Math.max(1e-3, Math.min(frays, 0.3 * all));
			for (let n = first; n <= i; n++)
				side[n * rows + j] = Math.min(left[n]!, all - left[n]!) / own;
			first = i + 1;
		}
		for (let i = 0; i < many; i++) {
			const k = i * rows + j;
			let spread = Infinity;
			if (i + 1 < many && !parted[k])
				spread = long[i]! / (columns[i + 1]!.at.u - columns[i]!.at.u);
			if (i && !parted[k - rows])
				spread = Math.min(
					spread,
					long[i - 1]! / (columns[i]!.at.u - columns[i - 1]!.at.u),
				);
			if (!Number.isFinite(spread)) continue;
			// (Never so narrow that nothing would be left to see of it.)
			const own = Math.max(0.15, spread);
			if (water[k * 4 + 1]! >= 0) water[k * 4 + 3]! /= own;
			state[k * 4 + 1] = own;
		}
	}
	return { side, parted };
}

/** The way that each corner of a net faces, `rows` corners to a column. */
export function normals(
	position: Float32Array<ArrayBuffer>,
	columns: number,
	rows: number,
) {
	const normal = new Float32Array(position.length);
	const at = (i: number, j: number) => {
		const k = (i * rows + j) * 3;
		return [position[k]!, position[k + 1]!, position[k + 2]!] as const;
	};
	for (let i = 0; i < columns; i++)
		for (let j = 0; j < rows; j++) {
			const [a, b] = [
				at(Math.max(0, i - 1), j),
				at(Math.min(columns - 1, i + 1), j),
			];
			const [c, d] = [
				at(i, Math.max(0, j - 1)),
				at(i, Math.min(rows - 1, j + 1)),
			];
			const [ux, uy, uz] = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
			const [vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
			const n = [
				uy * vz - uz * vy,
				uz * vx - ux * vz,
				ux * vy - uy * vx,
			] as const;
			const long = Math.hypot(...n) || 1;
			normal.set(
				n.map((v) => v / long),
				(i * rows + j) * 3,
			);
		}
	return normal;
}
