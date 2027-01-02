/** What a ground has beside its stands: fences, nets, benches, goals, screens, lights. */
import { mix, type V } from "../vector";
import { facing, type Of, toned, type Writer } from "../venue/writer";
import type { Lamp } from "../venue/rig";
import type { Field } from "./field";
import {
	chalk,
	coal,
	concrete,
	deep,
	iron,
	lamp,
	mesh,
	pad,
	pale,
	pane,
} from "./looks";
import { away, type P } from "./ring";
import type { Region } from "./stands";
import { DOCK } from "./stands";
import { beside, goal } from "./turf";
import type { StadiumAsked } from "./values";

/** An upright face seen from both sides. */
export function both(
	out: Writer,
	a: P,
	b: P,
	[y0, y1]: readonly [number, number],
	of: Of,
	tops: readonly [number, number] = [y1, y1],
) {
	const n: V = [b[1] - a[1], 0, a[0] - b[0]];
	const four: V[] = [
		[a[0], y0, a[1]],
		[b[0], y0, b[1]],
		[b[0], tops[1], b[1]],
		[a[0], tops[0], a[1]],
	];
	out.face(four, n, of);
	out.face(four, [-n[0], 0, -n[2]], of);
}
/** A net between posts. */
export function netting(
	out: Writer,
	line: readonly P[],
	from: number,
	high: number,
	each = 6,
) {
	line.forEach((a, i) => {
		const b = line[i + 1];
		if (b) both(out, a, b, [from, high], mesh);
		const long = b ? away(a, b) : 0;
		const many = Math.max(1, Math.round(long / each));
		for (let k = 0; k < (b ? many : 1); k++) {
			const at: P = b
				? [mix(a[0], b[0], k / many), mix(a[1], b[1], k / many)]
				: a;
			out.rod(
				[at[0], 0, at[1]],
				[at[0], high + 0.05, at[1]],
				high > 6 ? 0.1 : 0.045,
				coal,
				6,
				false,
			);
		}
		if (b)
			out.rod([a[0], high, a[1]], [b[0], high, b[1]], 0.03, coal, 4, false);
	});
}
/** The fence of the outfield, with gates where lorries come in, and the poles. */
export function fences(
	out: Writer,
	asked: StadiumAsked,
	{ fence, ring }: Field,
	docks: readonly number[],
) {
	if (!asked.fence) return;
	const light = asked.kind === "sandlot";
	const gates = docks.map((u) => ring.at(u, 0).at);
	for (let i = 1; i < fence.length; i++) {
		const [a, b] = [fence[i - 1]!, fence[i]!];
		const long = away(a.at, b.at);
		const many = Math.max(1, Math.round(long / 6));
		const t = [b.at[0] - a.at[0], b.at[1] - a.at[1]] as const;
		// (Out is away from home.)
		const s = t[1] * a.at[0] - t[0] * a.at[1] > 0 ? 1 : -1;
		const n: P = [(s * t[1]) / long, (-s * t[0]) / long];
		for (let k = 0; k < many; k++) {
			const p = (q: number): P => [
				mix(a.at[0], b.at[0], q),
				mix(a.at[1], b.at[1], q),
			];
			const [c, e] = [p(k / many), p((k + 1) / many)];
			if (light) {
				netting(out, [c, e], 0, a.high, 7);
				continue;
			}
			const middle = p((k + 0.5) / many);
			const gate = gates.some((g) => away(g, middle) < DOCK.wide * 0.9);
			const of: Of =
				a.high > 8 ? ["plaster", [0.24, 0.37, 0.3]] : gate ? iron : pad;
			const o = 0.35;
			const [c2, e2]: P[] = [
				[c[0] + n[0] * o, c[1] + n[1] * o],
				[e[0] + n[0] * o, e[1] + n[1] * o],
			];
			out.sheet(c, e, [0, a.high], [-n[0], -n[1]], of);
			out.sheet(c2!, e2!, [0, a.high], n, toned(concrete, 0.8));
			out.face(
				[
					[c[0], a.high, c[1]],
					[e[0], a.high, e[1]],
					[e2![0], a.high, e2![1]],
					[c2![0], a.high, c2![1]],
				],
				[0, 1, 0],
				["plaster", [0.72, 0.64, 0.36]],
			);
		}
		if (light) continue;
		const next = fence[i + 1];
		// Where one part is higher than the next, its end is shut.
		if (next && Math.abs(next.high - b.high) > 0.05) continue;
	}
	for (const at of [fence[0]!.at, fence.at(-1)!.at]) {
		const high = light ? 6 : Math.max(14, asked.fenceLeft + 6);
		out.rod(
			[at[0], 0, at[1]],
			[at[0], high, at[1]],
			0.07,
			["metal", [0.78, 0.66, 0.26]],
			8,
		);
		if (!light)
			both(
				out,
				at,
				[at[0] * 0.993, at[1] * 0.993],
				[asked.fence, high - 0.3],
				mesh,
			);
	}
}
/** The net behind home, the benches, and where pitchers warm up. */
export function bases(
	out: Writer,
	asked: StadiumAsked,
	field: Field,
	regions: readonly Region[],
) {
	const { ring } = field;
	const small = !regions.length;
	// The net goes round behind home from one bench to the other.
	const ends = [
		beside(24, asked.foul - 0.2, 1),
		beside(24, asked.foul - 0.2, -1),
	].map((p) => ring.near(p));
	const [right, left] = [ends[0]!, ends[1]! - ring.long];
	if (small) {
		// A town's ground has a screen of its own, 3 to 5 m high, close behind home.
		const r = asked.backstop;
		const line = [-52, -30, 0, 30, 52].map((a): P => {
			const q = (a * Math.PI) / 180;
			return [Math.sin(q) * r, Math.cos(q) * r];
		});
		netting(out, line, 0, 5, 4);
		for (const [i, p] of line.slice(1).entries())
			both(out, line[i]!, p, [0, 1], toned(concrete, 0.9));
	} else {
		const us = ring.stations(left, right, 0.25);
		const line = us.map((u) => ring.at(u, 0.05).at);
		const foot = asked.lift + 0.9;
		const high = 9;
		for (let i = 1; i < line.length; i++)
			both(out, line[i - 1]!, line[i]!, [foot, high], mesh);
		for (let i = 0; i <= 6; i++) {
			const { at } = ring.at(left + ((right - left) * i) / 6, 0.05);
			out.rod([at[0], foot, at[1]], [at[0], high, at[1]], 0.07, iron, 6, false);
		}
	}
	for (const s of [1, -1]) {
		const long = small ? 7 : 19;
		const off = small ? Math.min(asked.foul - 2.4, 11) : 0;
		const [a, b] = [
			beside(small ? 12 : 9, off, s),
			beside((small ? 12 : 9) + long, off, s),
		];
		if (small) {
			const where = {
				at: [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2] as V,
				turn: facing([-s, -1]),
			};
			out.block(
				where,
				[-long / 2, 0.42, -1.6],
				[long / 2, 0.47, -1.15],
				["wood", [0.5, 0.42, 0.34]],
			);
			for (const x of [-0.45, 0, 0.45])
				out.block(
					where,
					[x * long - 0.05, 0, -1.5],
					[x * long + 0.05, 0.42, -1.25],
					coal,
					"dt",
				);
			for (const x of [-0.5, 0.5])
				for (const z of [-2, 0])
					out.block(
						where,
						[x * long - 0.05, 0, z - 0.05],
						[x * long + 0.05, 2.3, z + 0.05],
						coal,
						"dt",
					);
			out.block(
				where,
				[-long / 2 - 0.3, 2.3, -2.3],
				[long / 2 + 0.3, 2.42, 0.4],
				["metal", [0.47, 0.53, 0.52]],
			);
			out.block(
				where,
				[-long / 2, 0, -2.1],
				[long / 2, 2.3, -2],
				toned(pale, 0.9),
				"dt",
			);
			continue;
		}
		// Benches of a big park lie in the foot of the stand.
		const u = ring.near([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
		const { at, out: way } = ring.at(u, 0);
		const where = {
			at: [at[0], 0, at[1]] as V,
			turn: facing([-way[0], -way[1]]),
		};
		out.block(where, [-long / 2, 0, 0.02], [long / 2, 2.1, 0.06], deep, "bd");
		out.block(
			where,
			[-long / 2 - 0.4, 2.1, 0],
			[long / 2 + 0.4, 2.3, 2.6],
			toned(pale, 0.85),
			"b",
		);
		for (const x of [-0.5, -0.25, 0, 0.25, 0.5])
			out.block(
				where,
				[x * long - 0.06, 0, 2.3],
				[x * long + 0.06, 2.1, 2.42],
				iron,
				"dt",
			);
		out.block(where, [-long / 2, 0, 2.3], [long / 2, 0.95, 2.36], pad, "d");
		out.block(
			where,
			[-long / 2 + 0.4, 0.1, 0.5],
			[long / 2 - 0.4, 0.5, 0.95],
			["wood", [0.5, 0.42, 0.34]],
			"d",
		);
	}
}
/** Goals with their nets, flags, and a bench for each side. */
export function goals(out: Writer, asked: StadiumAsked) {
	const [w, l] = [asked.pitchWide / 2, asked.pitchLong / 2];
	for (const s of [1, -1]) {
		goal(out, [0, s * l], s, false, mesh);
		for (const t of [1, -1]) {
			out.rod([t * w, 0, s * l], [t * w, 1.5, s * l], 0.02, chalk, 5, false);
			both(
				out,
				[t * w, s * l],
				[t * w - t * 0.4, s * l],
				[1.2, 1.5],
				["cloth", [0.74, 0.6, 0.3]],
			);
		}
		const big = asked.kind !== "pitch";
		const off = w + Math.min(asked.side - 1.9, 4.6);
		const half = big ? 5 : 3;
		const where = { at: [off, 0, s * (half + 6)] as V, turn: -Math.PI / 2 };
		out.block(
			where,
			[-half, 0.4, -1],
			[half, 0.46, -0.55],
			big ? ["cloth", [0.3, 0.33, 0.38]] : ["wood", [0.5, 0.42, 0.34]],
		);
		for (const x of [-0.9, 0, 0.9])
			out.block(
				where,
				[x * half - 0.05, 0, -0.95],
				[x * half + 0.05, 0.4, -0.6],
				coal,
				"dt",
			);
		if (!big) continue;
		out.block(where, [-half, 0, -1.25], [half, 2, -1.2], pane, "d");
		out.block(where, [-half, 2, -1.25], [half, 2.06, 0.1], pane);
		for (const x of [-half, half])
			out.block(where, [x - 0.03, 0, -1.25], [x + 0.03, 2, 0], pane, "dt");
	}
}

/** A screen: where its middle is, which way it looks, how high its foot is. */
export type Board = {
	at: P;
	turn: number;
	foot: number;
	wide: number;
	high: number;
	/** What holds it goes from here to here. */
	posts: readonly [number, number];
};
export function boardsOf(
	asked: StadiumAsked,
	field: Field,
	regions: readonly Region[],
	ceiling: (p: P) => number,
	edgeAt: (u: number) => { off: number; high: number } | undefined,
	tell: (what: string, there: number | string, why: string) => void,
): Board[] {
	const { ring, sport } = field;
	if (!asked.boards || sport === "futsal") return [];
	const { boardsAt } = asked;
	const beside2 = regions.filter(({ name }) => name === "far");
	const aside =
		sport === "baseball" && boardsAt === "sides" && beside2.length > 1;
	const places: P[] = aside
		? beside2.map(({ from, to }) => {
				const { at, out } = ring.at((from + to) / 2, 0);
				return [at[0] + out[0] * 1e4, at[1] + out[1] * 1e4];
			})
		: [
				[0, -1e4],
				[0, 1e4],
			];
	let [wide, high] = [asked.boardWide, asked.boardHigh];
	return places.slice(0, asked.boards).map((p, i): Board => {
		const u = ring.near(p);
		const on = regions.find(({ from, to }) =>
			[0, ring.long, -ring.long].some((lap) => u + lap > from && u + lap < to),
		);
		// Where a roof goes over the last row it hangs under the roof's inner edge.
		const edge = on && edgeAt(u);
		if (edge && sport === "football") {
			const { at, out } = ring.at(u, edge.off + 2);
			return {
				at,
				turn: facing([-out[0], -out[1]]),
				foot: edge.high - 2.6 - high,
				wide,
				high,
				posts: [edge.high - 2.6, edge.high - 0.4],
			};
		}
		const eye = sport === "baseball" && !i && !aside;
		const beyond = regions.filter(({ name }) => name === "far");
		// Behind centre field it stands in the gap, over the dark wall that batters look against; else behind the last row.
		const off = on
			? on.back + 0.8
			: eye && beyond.length
				? Math.min(...beyond.map((it) => it.back)) * 0.72
				: asked.kind === "sandlot"
					? 4
					: 6;
		const { at, out } = ring.at(u, off);
		let foot = on
			? on.high + 1.6
			: eye
				? asked.kind === "sandlot"
					? 2
					: 10.5
				: 4;
		// (Over the roof of a low stand, where that has one.)
		if (edge) foot = Math.max(foot, edge.high + 2.5);
		const over = ceiling(at) - 1.5;
		if (foot + high > over) {
			const was = high;
			foot = Math.max(on ? on.high + 1.2 : 4, Math.min(foot, over - high));
			if (foot + high > over) {
				high = Math.max(1.5, over - foot);
				wide = (wide * high) / was;
				tell(
					"boardHigh",
					Math.round(high * 10) / 10,
					"the roof hangs over the screen",
				);
			}
		}
		return {
			at,
			turn: facing([-out[0], -out[1]]),
			foot,
			wide,
			high,
			posts: [on ? on.high : 0, foot],
		};
	});
}
export function drawBoards(
	out: Writer,
	asked: StadiumAsked,
	field: Field,
	boards: readonly Board[],
	regions: readonly Region[],
) {
	for (const [i, { at, turn, foot, wide, high, posts }] of boards.entries()) {
		const where = { at: [at[0], 0, at[1]] as V, turn };
		const h = wide / 2;
		out.block(
			where,
			[-h - 0.5, foot - 0.5, -1.6],
			[h + 0.5, foot + high + 0.5, 0],
			coal,
		);
		out.block(
			where,
			[-h, foot, 0],
			[h, foot + high, 0.06],
			["glow", [0.16, 0.2, 0.25]],
			"b",
		);
		// What it shows is made up: two rows of plain blocks, as a line score has.
		const tint: Of = ["glow", [0.7, 0.74, 0.7]];
		if (!i && high > 2)
			for (const row of [0.3, 0.55])
				for (let k = 0; k < 12; k++) {
					const x = -h * 0.45 + (k * h * 1.3) / 12;
					out.block(
						where,
						[x, foot + high * row, 0.06],
						[x + h * 0.045, foot + high * (row + 0.13), 0.08],
						tint,
						"b",
					);
				}
		out.block(
			where,
			[-h * 0.9, foot + high * 0.25, 0.06],
			[-h * 0.56, foot + high * 0.75, 0.08],
			["glow", [0.42, 0.52, 0.58]],
			"b",
		);
		for (const s of [-0.7, 0.7])
			out.block(
				where,
				[s * h - 0.3, posts[0], -1.3],
				[s * h + 0.3, posts[1] + 0.01, -0.6],
				iron,
				"dt",
			);
	}
	if (field.sport !== "baseball" || !asked.eye) return;
	// The dark wall behind centre field.
	const far = regions.filter(({ name }) => name === "far");
	if (!far.length) return;
	const middle = field.ring.near([0, -1e4]);
	const { at, out: way } = field.ring.at(middle, 2.2);
	const where = {
		at: [at[0], 0, at[1]] as V,
		turn: facing([-way[0], -way[1]]),
	};
	const half = asked.eye / 2 - 1.6;
	out.block(
		where,
		[-half, 0, -1],
		[half, 10, 0],
		["plaster", [0.16, 0.23, 0.2]],
		"d",
	);
}

/** Towers with lights round the outside, and where each of their lamps looks. */
export type Mast = { at: P; foot: number; high: number };
export function mastsOf(
	asked: StadiumAsked,
	field: Field,
	regions: readonly Region[],
): Mast[] {
	const { ring, sport } = field;
	const n = asked.towers;
	if (!n || sport === "futsal") return [];
	const turns: number[] =
		sport === "baseball"
			? ({
					1: [180],
					2: [90, 270],
					3: [60, 180, 300],
					4: [62, 128, 232, 298],
					5: [50, 105, 180, 255, 310],
					6: [38, 92, 140, 220, 268, 322],
					7: [38, 92, 140, 180, 220, 268, 322],
					8: [28, 70, 105, 145, 215, 255, 290, 332],
				}[n] ?? [])
			: n === 4 || n === 8
				? [45, 135, 225, 315, ...(n === 8 ? [90, 270, 80, 280] : [])]
				: Array.from(
						{ length: n },
						(_, i) =>
							(i % 2 ? 270 : 90) +
							(Math.floor(i / 2) - (Math.ceil(n / 2) - 1) / 2) * 28,
					);
	const middle: P = sport === "baseball" ? [0, -asked.centre * 0.42] : [0, 0];
	return turns.map((degrees) => {
		const a = (degrees * Math.PI) / 180;
		let p: P = [middle[0] + Math.sin(a) * 1e4, middle[1] + Math.cos(a) * 1e4];
		if (sport === "baseball") {
			// Seen from the middle of the field, not from far away: so they stand evenly.
			const line = ring.line(0);
			p = line.reduce((best, q) => {
				const turn = (r: P) =>
					Math.abs(
						Math.atan2(
							Math.sin(Math.atan2(r[0] - middle[0], r[1] - middle[1]) - a),
							Math.cos(Math.atan2(r[0] - middle[0], r[1] - middle[1]) - a),
						),
					);
				return turn(q) < turn(best) ? q : best;
			}, line[0]!);
		}
		const u = ring.near(p);
		const on = regions.find(({ from, to }) =>
			[0, ring.long, -ring.long].some(
				(lap) => u + lap > from - 3 && u + lap < to + 3,
			),
		);
		const off = on
			? on.outer + (on.outer - on.back > 2 ? 2.5 : 1.5)
			: asked.kind === "sandlot" || asked.kind === "pitch"
				? 1.5
				: 5;
		return {
			at: ring.at(u, off).at,
			foot: on ? asked.sunk : 0,
			high: asked.towerHigh,
		};
	});
}
export function drawMasts(
	out: Writer,
	asked: StadiumAsked,
	masts: readonly Mast[],
	middle: P,
) {
	for (const { at, foot, high } of masts) {
		const turn = facing([middle[0] - at[0], middle[1] - at[1]]);
		const big = high > 26;
		const r = big ? 0.75 : 0.16;
		out.rod(
			[at[0], foot, at[1]],
			[at[0], high, at[1]],
			[r, r * 0.6],
			pale,
			big ? 12 : 8,
			false,
		);
		const where = { at: [at[0], high, at[1]] as V, turn };
		if (asked.heads === "hoop") {
			// Lamps in a hoop round the top.
			const many = 20;
			const wide = 4.2;
			for (let i = 0; i < many; i++) {
				const [a, b] = [i, i + 1].map((k) => (k / many) * Math.PI * 2) as [
					number,
					number,
				];
				const p = (q: number, y: number): V => [
					at[0] + wide * Math.sin(q),
					high + y,
					at[1] + wide * Math.cos(q),
				];
				out.rod(p(a, 0), p(b, 0), 0.22, iron, 6, false);
				out.rod(p(a, 0.1), p(a, -0.55), [0.34, 0.5], lamp, 8);
				if (i % 5 === 0)
					out.rod([at[0], high - 1.6, at[1]], p(a, 0), 0.12, iron, 5, false);
			}
			continue;
		}
		const [cols, rows, size] = big
			? [9, 6, 0.95]
			: high > 12
				? [4, 2, 0.8]
				: [2, 1, 0.6];
		const [w, h] = [(cols * size) / 2, rows * size];
		out.block(where, [-w, -h * 0.2, 0.1], [w, h * 0.8, 0.3], coal);
		for (let i = 0; i < cols; i++)
			for (let j = 0; j < rows; j++) {
				const [x, y] = [-w + (i + 0.5) * size, -h * 0.2 + (j + 0.5) * size];
				out.block(
					where,
					[x - size * 0.36, y - size * 0.36, 0.3],
					[x + size * 0.36, y + size * 0.36, 0.42],
					lamp,
					"b",
				);
			}
	}
}
export const lampsOf = (masts: readonly Mast[], middle: P): Lamp[] =>
	masts.map(({ at, high }) => ({
		of: "room",
		at: [at[0], high, at[1]],
		to: [middle[0] * 0.6 + at[0] * 0.15, 0, middle[1] * 0.6 + at[1] * 0.15],
		colour: [1, 0.97, 0.9],
		strength: high * high * 260,
		spread: 0.9,
	}));
