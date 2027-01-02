/** The skin of a car as a net: a wall round it with openings for the wheels, and on that a bonnet, a cabin and a lid; each a grid that shares its edge with the next. */
import { clamp, mix, smooth, type V } from "../vector";
import { corner, crease, net, type Net } from "./cage";
import { standing, type Arch, type Frame } from "./frame";

/** How many columns there are from the middle of the nose to its corner, and levels up the wall. */
export const K = 4;
export const LEVELS = 5;
/** A column of the wall's side: how far along the lower edge it stands, and where its upper end is. */
export type Column = { b: number; top: number; name?: string };
export type Hull = {
	net: Net;
	columns: Column[];
	at: (name: string) => number;
	count: number;
};

type Wall = {
	from: number;
	to: number;
	arches: readonly Arch[];
	/** How far the corners lie behind the middle of either end. */
	bows: readonly [number, number];
	anchors: readonly { name: string; top: number; b?: number }[];
};

function walled(f: Frame, { from, to, arches, bows, anchors }: Wall) {
	const [first, last] = [from - bows[0], to + bows[1]];
	const bottomAt = (z: number) =>
		f.clear +
		0.05 * smooth(f.front.z + f.wheel, f.zf, z) +
		(f.loaded ? 0 : 0.06 * smooth(f.rear.z - f.wheel * 0.6, f.zr, z));
	/** An angle on an opening, at `t` from its front end to its rear one, `off` metres out of its edge, whose ends are `y` up. */
	const onArch = (
		arch: Arch,
		t: number,
		off: number,
		y: number,
	): [number, number] => {
		const r = arch.r + off;
		const start = Math.asin(clamp((y - arch.y) / r, -0.62, 0.9));
		const turn = mix(start, Math.PI - start, t);
		return [arch.z + r * Math.cos(turn), arch.y + r * Math.sin(turn)];
	};
	const nodes = [
		first,
		...arches.flatMap((a) => [a.z + a.r * 1.02, a.z - a.r * 1.02]),
		last,
	];
	/** Where along the side a place of the lower edge is: whole numbers are the ends of its stretches, and the odd ones are openings. */
	const along = (b: number) => {
		const i = Math.min(nodes.length - 2, Math.floor(b));
		return mix(nodes[i]!, nodes[i + 1]!, b - i);
	};

	let columns: Column[] = [{ b: 0, top: first, name: "first" }];
	const end = nodes.length - 1;
	for (let i = 0; i < end; i++) {
		if (i % 2)
			for (let k = 0; k <= 8; k++)
				columns.push({
					b: i + k / 8,
					top: along(i + k / 8),
					name: `arch${i}:${k}`,
				});
		else {
			const long = nodes[i]! - nodes[i + 1]!;
			const many = Math.max(1, Math.round(long / 0.55));
			for (let k = 1; k < many; k++)
				columns.push({ b: i + k / many, top: along(i + k / many) });
		}
	}
	columns.push({ b: end, top: last, name: "last" });
	const byTop = (z: number) => {
		let i = columns.findIndex((c) => c.top <= z);
		if (i <= 0) i = i < 0 ? columns.length - 1 : 1;
		const [p, q] = [columns[i - 1]!, columns[i]!];
		return mix(p.b, q.b, clamp((p.top - z) / Math.max(1e-6, p.top - q.top)));
	};
	for (const { name, top, b } of anchors) {
		if (Math.abs(top - first) < 0.03) {
			columns[0]!.name = name;
			continue;
		}
		if (Math.abs(top - last) < 0.03) {
			columns.at(-1)!.name = name;
			continue;
		}
		// (The end of a lamp gives way to a pillar.)
		if (
			(name === "tail" || name === "lamp") &&
			columns.some(
				(c) =>
					c.name && !c.name.startsWith("arch") && Math.abs(c.top - top) < 0.05,
			)
		)
			continue;
		const own: Column = { b: b ?? byTop(top), top, name };
		// What stands too close to it, and is there only to be dense enough, makes room.
		columns = columns.filter((c, i) => {
			if (
				!i ||
				i === columns.length - 1 ||
				(c.name && !c.name.startsWith("arch"))
			)
				return true;
			const before = c.top > own.top;
			return (
				Math.abs(c.top - own.top) > 0.045 &&
				(before ? c.b < own.b - 0.045 : c.b > own.b + 0.045)
			);
		});
		columns.push(own);
		columns.sort((p, q) => q.top - p.top);
	}
	// The ends of the openings have to be there, and enough between them for a round edge.
	columns = columns.flatMap((c, i) => {
		const next = columns[i + 1];
		if (!next) return [c];
		const between: number[] = [];
		for (let b = Math.floor(c.b) + 1; b < next.b; b++) between.push(b);
		const stops = [
			c.b,
			...between.filter((b) => b - c.b > 0.02 && next.b - b > 0.02),
			next.b,
		];
		const all = stops.flatMap((b, k) => {
			const to = stops[k + 1];
			if (to === undefined) return [];
			const many =
				Math.floor((b + to) / 2) % 2 ? Math.ceil((to - b) / 0.15) : 1;
			return Array.from({ length: many }, (_, j) => mix(b, to, j / many));
		});
		return [
			c,
			...all.slice(1).map((b): Column => ({
				b,
				top: mix(c.top, next.top, (b - c.b) / (next.b - c.b)),
			})),
		];
	});
	for (let i = 1; i < columns.length; i++)
		if (columns[i]!.b <= columns[i - 1]!.b)
			columns[i]!.b = columns[i - 1]!.b + 0.004;
	const { v } = f;
	const nosey = (z: number) => smooth(f.front.z + f.wheel * 0.7, f.zf, z);
	/** The levels, up from the lower edge: along the sides, and across the nose and the tail. */
	const sides = [0, 0.13, 0.4, 0.68, 0.9, 1];
	// (The lamps are as high as their kind; below them the opening in the bumper is as high as it is asked to be.)
	const high = {
		slit: 0.15,
		round: 0.32,
		block: 0.24,
		dots: 0.25,
		oval: 0.26,
		hidden: 0.2,
		swept: 0.24,
		low: 0.24,
	}[v.lamp];
	const top = mix(high + 0.46, 0.93, v.brow);
	const low = top - high;
	const ends = [0, 0.1, 0.1 + (low - 0.16) * v.mouth, low, top, 1];
	const shares = (z: number) => {
		const t = Math.max(
			nosey(z),
			f.loaded && !arches.includes(f.rear)
				? 0
				: smooth(f.rear.z - f.wheel * 0.7, f.zr, z),
		);
		return sides.map((s, l) => mix(s, ends[l]!, t));
	};
	/** How far in from its widest the wall is at each level. */
	const inset = [
		0.075,
		0.026,
		mix(0, 0.004, v.fold),
		mix(0, 0.024, v.fold),
		mix(0.012, 0, v.fold),
		0,
	].map((x, l) =>
		l === 5
			? mix(0.024, 0.058, v.round)
			: x * (l < 2 ? mix(0.55, 1.15, v.round) : 1),
	);
	const swell = [0.75, 1, 1, 0.95, 0.6, 0.25];
	const place = ({ b, top }: Column, l: number): V => {
		const i = Math.min(end - 1, Math.floor(b));
		const isArch = i % 2 === 1;
		const z0 = along(b);
		const roof = f.top(top);
		const s = shares(top);
		const low = bottomAt(z0);
		const level = (k: number) => mix(low, roof, s[k]!);
		const arch = arches[(i - 1) / 2]!;
		const t = b - i;
		const on = isArch ? smooth(0, 0.22, Math.min(t, 1 - t)) : 0;
		const base = isArch
			? onArch(arch, t, 0, low)
			: ([z0, low] as [number, number]);
		const first = isArch
			? onArch(arch, t, v.clad === "arches" ? 0.085 : 0.035, level(1))
			: ([z0, level(1)] as [number, number]);
		let [z, y] = l === 0 ? base : first;
		if (l > 1) {
			const four = Math.max(level(4), mix(first[1], roof, 0.62));
			y = l === 5 ? roof : Math.max(level(l), mix(first[1], four, (l - 1) / 3));
			z = mix(
				first[0],
				top,
				smooth(0, 1, (y - first[1]) / Math.max(0.01, roof - first[1])),
			);
		}
		const near = Math.max(
			0,
			...arches.map((a) => Math.exp(-(((z - a.z) / (a.r * 1.15)) ** 2))),
		);
		const overRear = arches.includes(f.rear)
			? Math.exp(-(((z - f.rear.z) / (f.rear.r * 1.5)) ** 2))
			: 0;
		const x =
			f.wideAt(z) +
			(v.flare * near + v.hips * overRear) * swell[l]! -
			inset[l]! * (l < 2 ? 1 - 0.8 * on : 1);
		return [x, y, z];
	};
	return { columns, place, shares, bottomAt };
}

/** How far out of the middle the columns of the nose stand, as shares of its half width: at the nose, and at the windscreen. */
const acrossOf = (f: Frame) =>
	[
		f.v.lamp === "round"
			? [0, 0.28, 0.5, 0.67, 1]
			: [
					0,
					mix(0.32, 0.25, f.v.eye),
					mix(0.6, 0.47, f.v.eye),
					mix(0.84, 0.66, f.v.eye),
					1,
				],
		[0, 0.31, 0.62, 0.93, 1],
	] as const;

export type Panels = {
	/** A face of the wall; `c` counts from the middle of the nose, round the left side to the middle of the tail. */
	wall: (c: number, l: number) => string;
	/** A face of the cabin's wall, counted in the same columns. */
	cabin: (c: number, g: number) => string;
	bonnet: (row: number, i: number) => string;
	lid: (row: number, i: number) => string;
	roof: string;
};

export function hulled(
	f: Frame,
	wall: Wall,
	name: string,
	panelsOf: (h: Hull) => Panels,
	kind: "car" | "bed",
): Hull {
	const { v } = f;
	const across = acrossOf(f);
	/** How close to its edge the bonnet begins to rise to the wings. */
	const edged = v.crest ? 3 : 5;
	const own = walled(f, wall);
	const { columns, place, shares, bottomAt } = own;
	const n = net();
	const many = columns.length;
	const at = (called: string) =>
		K + columns.findIndex((c) => c.name === called);
	const hull: Hull = { net: n, columns, at, count: K + many - 1 + K };
	/** The nose or the tail: `i` columns out of the middle. How far it draws in at each level: its bumper stands out furthest. */
	const ended = (front: boolean) => {
		const c = columns[front ? 0 : many - 1]!;
		const middle = front ? wall.from : wall.to;
		const sign = front ? 1 : -1;
		const flat = !front && f.loaded && kind === "car";
		const l = v.lean;
		const back =
			flat || (kind === "bed" && front)
				? [0, 0, 0, 0, 0, 0]
				: front
					? [
							mix(0.03, 0.12, v.round),
							0.03,
							0,
							f.nosed * mix(0.26, 0.19, l),
							f.nosed * mix(0.44, 0.5, l),
							f.nosed,
						]
					: [0.1, 0.035, 0, 0.02, 0.035, 0.05];
		// (Drawn in below, but not so far as into the opening over a wheel that is close by.)
		const near = front ? wall.arches[0] : wall.arches.at(-1);
		const room = near
			? front
				? c.top - near.z - near.r
				: near.z - near.r - c.top
			: 1;
		for (const low of [0, 1])
			back[low] = Math.min(back[low]!, Math.max(0, room * 0.45));
		// (A bumper of its own takes the room before it.)
		const out = flat || kind === "bed" ? 0 : standing[v.bumper];
		for (const l of back.keys())
			back[l]! += Math.min(out, Math.max(0, room * 0.6 - back[l]!));
		return (i: number, level: number): V => {
			const [x, , z] = place(c, level);
			const share = across[0][i]!;
			const s = shares(c.top);
			const low = bottomAt(middle);
			const crown = 0.02 * (1 - share ** 2) * (flat ? 0 : 1);
			// (Its upper edge is as high as the bonnet is where that edge lies.)
			const edge = c.top - sign * back[5]!;
			const high =
				mix(f.top(edge), f.line(edge), 1 - share ** edged) +
				crown * v.round * 2;
			const yy = mix(low, high, s[level]!);
			return [
				x * share,
				yy,
				mix(middle, z, share ** 2.6) - sign * back[level]!,
			];
		};
	};
	const [front, rear] = [ended(true), ended(false)];
	const ring: number[][] = [];
	for (let i = 0; i < K; i++)
		ring.push(
			Array.from({ length: LEVELS + 1 }, (_, l) => corner(n, front(i, l))),
		);
	for (const [i, c] of columns.entries())
		ring.push(
			Array.from({ length: LEVELS + 1 }, (_, l) =>
				corner(n, !i ? front(K, l) : i === many - 1 ? rear(K, l) : place(c, l)),
			),
		);
	for (let i = K - 1; i >= 0; i--)
		ring.push(
			Array.from({ length: LEVELS + 1 }, (_, l) => corner(n, rear(i, l))),
		);
	// A smooth line through corners runs inside them: these are moved out until it runs where the openings are to be.
	const lower = ring.map((r) => r[0]!);
	for (let turn = 0; turn < 4; turn++) {
		const now = lower.map((id) => n.at[id]!);
		for (const [k, { b }] of columns.entries()) {
			const [c, t] = [K + k, b % 2];
			const isEnd = t < 1.03 || t > 1.97;
			if (Math.abs(b - Math.round(b)) > 1e-6 && isEnd) continue;
			if (t < 1 && t > 0.001) continue;
			const arch =
				wall.arches[
					(Math.ceil(b - 1e-6) - (t < 0.001 ? 2 : t > 1.001 ? 2 : 1)) / 2
				];
			if (!arch || c < 1 || c + 1 >= lower.length) continue;
			const [p, q, r] = [now[c - 1]!, now[c]!, now[c + 1]!];
			const far = Math.hypot(
				(p[1] + 4 * q[1] + r[1]) / 6 - arch.y,
				(p[2] + 4 * q[2] + r[2]) / 6 - arch.z,
			);
			// (An end is a corner of the skin: it may lie outside, and not inside.)
			if (isEnd && far >= arch.r) continue;
			n.at[lower[c]!] = [
				q[0],
				arch.y + ((q[1] - arch.y) * arch.r) / far,
				arch.z + ((q[2] - arch.z) * arch.r) / far,
			];
		}
	}
	const panels = panelsOf(hull);
	for (let c = 0; c + 1 < ring.length; c++)
		for (let l = 0; l < LEVELS; l++)
			n.faces.push({
				v: [
					ring[c]![l]!,
					ring[c + 1]![l]!,
					ring[c + 1]![l + 1]!,
					ring[c]![l + 1]!,
				],
				panel: panels.wall(c, l),
				cell: { patch: name, c, l, side: "" },
			});
	const boxy = 1 - v.round;
	const line = (l: number, from = 0, to = ring.length - 1) =>
		ring.slice(from, to + 1).map((r) => r[l]!);
	crease(
		n,
		line(
			4,
			K +
				Math.max(
					0,
					columns.findIndex((c) => c.b >= 1),
				),
			ring.length - K - 1,
		),
		0.6 + 2 * v.fold,
	);
	crease(n, line(1), 0.6 + boxy);
	crease(n, line(5), 0.5 + 1.6 * boxy);
	if (boxy > 0.6)
		for (const c of [K, ring.length - 1 - K])
			crease(n, ring[c]!, (boxy - 0.6) * 4);
	if (f.loaded && kind === "car") crease(n, ring[ring.length - 1 - K]!, 2);

	if (kind === "bed") {
		crease(n, [...line(5)], 2.5);
		for (const c of [K, ring.length - 1 - K]) crease(n, ring[c]!, 2);
		return hull;
	}

	const [A, D] = [at("A"), at("D")];
	/** A deck before or behind the cabin: rows of corners from the outer edge at `rows` columns to the foot of a window. */
	const footZ = (share: number, isFront: boolean) =>
		isFront
			? f.a + f.screen * (1 - share ** 2)
			: f.d -
				Math.min(f.tailBow, 0.12) * (1 - share ** 2) * (f.loaded ? 0.2 : 1);
	const deck = (isFront: boolean) => {
		const cs = isFront
			? Array.from({ length: A - K + 1 }, (_, k) => K + k)
			: Array.from(
					{ length: ring.length - 1 - K - D + 1 },
					(_, k) => ring.length - 1 - K - k,
				);
		const edge = isFront
			? (i: number) => ring[i]![5]!
			: (i: number) => ring[ring.length - 1 - i]![5]!;
		const [zEnd, zFoot] = [
			n.at[ring[cs[0]!]![5]!]![2],
			n.at[ring[cs.at(-1)!]![5]!]![2],
		];
		const rows = cs.map((c, r) => {
			if (!r) return Array.from({ length: K + 1 }, (_, i) => edge(i));
			const [x, y, z] = n.at[ring[c]![5]!]!;
			const t = clamp((zEnd - z) / (zEnd - zFoot || 1));
			return Array.from({ length: K + 1 }, (_, i) => {
				if (i === K) return ring[c]![5]!;
				const share = mix(across[0][i]!, across[1][i]!, t);
				const start = n.at[edge(i)]!;
				const gap = isFront ? 0.035 : -0.03;
				const stop = footZ(share, isFront) + gap;
				const crown =
					mix(0.02, isFront ? 0.055 : 0.03, Math.min(1, t * 2)) *
					mix(0.6, 1.2, v.round) *
					(1 - share ** 2.4);
				return corner(n, [
					x * share,
					mix(y, f.line(z), 1 - share ** edged) + crown,
					mix(start[2], stop, t),
				]);
			});
		});
		for (let r = 0; r + 1 < rows.length; r++)
			for (let i = 0; i < K; i++) {
				const [p, q] = [rows[r]!, rows[r + 1]!];
				const v4 = isFront
					? [p[i]!, p[i + 1]!, q[i + 1]!, q[i]!]
					: [p[i]!, q[i]!, q[i + 1]!, p[i + 1]!];
				n.faces.push({
					v: v4 as [number, number, number, number],
					panel: (isFront ? panels.bonnet : panels.lid)(r, i),
					cell: {
						patch: isFront ? "bonnet" : "lid",
						c: isFront ? i : r,
						l: isFront ? r : i,
						side: "",
					},
				});
			}
		// (A bonnet has a fold on either side.)
		if (rows.length > 2)
			crease(
				n,
				rows.map((r) => r[isFront ? 2 : 3]!),
				isFront ? 0.8 : 0.4,
			);
		return rows.at(-1)!;
	};
	const [foreEdge, backEdge] = [deck(true), deck(false)];
	const outer = [
		...foreEdge,
		...Array.from({ length: D - A - 1 }, (_, k) => ring[A + 1 + k]![5]!),
		...backEdge.toReversed(),
	];

	/** The cabin's wall: up the windscreen, along the side windows, down the rear one. `t` from its foot to its roof. */
	const levels = [0, 0.075, 0.9, 1];
	const wide = (z: number) => f.wideAt(z);
	const ledge = mix(0.018, 0.05, v.round) + v.flare * 0.4;
	const roofHalf = Math.min(wide(f.a), wide(f.d)) - 0.05 - v.tuck;
	const roofZ = (z: number) => {
		const names = [
			["A", f.roof.a],
			["A+", f.roof.a - 0.07],
			["B", undefined],
			["D-", f.roof.d + (f.loaded ? 0.09 : f.boot ? 0.17 : 0.11)],
			["D", f.roof.d],
		] as const;
		const knots = names.flatMap(([called, to]) => {
			const c = columns.find((own) => own.name === called);
			return c
				? [
						[
							c.top,
							to ?? clamp(c.top - 0.035, f.roof.d + 0.2, f.roof.a - 0.2),
						] as const,
					]
				: [];
		});
		for (let i = 1; i < knots.length; i++)
			if (z >= knots[i]![0])
				return mix(
					knots[i - 1]![1],
					knots[i]![1],
					clamp((knots[i - 1]![0] - z) / (knots[i - 1]![0] - knots[i]![0])),
				);
		return f.roof.d;
	};
	const side = (c: number, t: number): V => {
		const z0 = columns[c - K]!.top;
		const [z1, y0] = [roofZ(z0), f.top(z0) + 0.012];
		const foot = wide(z0) - mix(0.028, 0.06, v.round) - ledge;
		const y1 = f.roofAt(z1) - f.fall;
		const bulge = 0.09 * v.tuck * 4 * t * (1 - t);
		return [mix(foot, roofHalf, t) + bulge, mix(y0, y1, t), mix(z0, z1, t)];
	};
	const window = (i: number, t: number, isFront: boolean): V => {
		const [c, share] = [isFront ? A : D, across[1][i]!];
		const [x, y, z] = side(c, t);
		const sign = isFront ? 1 : -1;
		const foot = isFront ? f.screen : f.tailBow * (f.loaded ? 0.2 : 0.7);
		const top = isFront
			? mix(0.035, 0.12, v.round)
			: mix(0.015, 0.07, v.round) * (f.loaded ? 0.2 : 1);
		const roof = f.roofAt(isFront ? f.roof.a : f.roof.d);
		const base = f.top(columns[c - K]!.top) + 0.02 * (1 - share ** 2);
		return [
			x * share,
			mix(y, mix(base, roof, t), 1 - share ** 3),
			z + sign * mix(foot, top, t) * (1 - share ** 2),
		];
	};
	const wallUp: number[][] = [];
	for (let i = 0; i < K; i++)
		wallUp.push(levels.map((t) => corner(n, window(i, t, true))));
	for (let c = A; c <= D; c++)
		wallUp.push(levels.map((t) => corner(n, side(c, t))));
	for (let i = K - 1; i >= 0; i--)
		wallUp.push(levels.map((t) => corner(n, window(i, t, false))));
	const columnOf = (m: number) =>
		m < K
			? m
			: m < K + D - A
				? A + m - K
				: ring.length - 1 - (wallUp.length - 1 - m);
	for (let m = 0; m + 1 < wallUp.length; m++) {
		const c = columnOf(m);
		const isEnd = m < K || m >= K + D - A;
		n.faces.push({
			v: [outer[m]!, outer[m + 1]!, wallUp[m + 1]![0]!, wallUp[m]![0]!],
			panel: isEnd ? "cowl" : panels.wall(c, LEVELS),
			cell: { patch: "ledge", c, l: 0, side: "" },
		});
		for (let g = 0; g < 3; g++)
			n.faces.push({
				v: [
					wallUp[m]![g]!,
					wallUp[m + 1]![g]!,
					wallUp[m + 1]![g + 1]!,
					wallUp[m]![g + 1]!,
				],
				panel: panels.cabin(
					isEnd ? (m < K ? m : -(wallUp.length - 1 - m)) : c,
					g,
				),
				cell: {
					patch: "cabin",
					c: isEnd ? (m < K ? m : -(wallUp.length - 1 - m)) : c,
					l: g,
					side: "",
				},
			});
	}
	crease(
		n,
		wallUp.map((r) => r[0]!),
		1.6,
	);
	crease(
		n,
		wallUp.slice(K, K + D - A + 1).map((r) => r[3]!),
		0.3 + boxy,
	);
	crease(n, wallUp[K]!, 0.3 + boxy * 0.8);
	crease(n, wallUp[K + D - A]!, f.loaded ? 2 : 0.4 + boxy);
	// The roof
	const roofRows = Array.from({ length: D - A + 1 }, (_, r) => {
		const c = A + r;
		if (!r) return Array.from({ length: K + 1 }, (_, i) => wallUp[i]![3]!);
		if (c === D)
			return Array.from(
				{ length: K + 1 },
				(_, i) => wallUp[wallUp.length - 1 - i]![3]!,
			);
		const rail = n.at[wallUp[K + r]![3]!]!;
		const t = clamp((f.roof.a - rail[2]) / (f.roof.a - f.roof.d));
		return Array.from({ length: K + 1 }, (_, i) => {
			if (i === K) return wallUp[K + r]![3]!;
			const share = across[1][i]!;
			const [z0, z1] = [
				n.at[wallUp[i]![3]!]![2],
				n.at[wallUp[wallUp.length - 1 - i]![3]!]![2],
			];
			return corner(n, [
				rail[0] * share,
				mix(rail[1], f.roofAt(rail[2]), 1 - share ** 2.6),
				mix(z0, z1, t),
			]);
		});
	});
	for (let r = 0; r + 1 < roofRows.length; r++)
		for (let i = 0; i < K; i++)
			n.faces.push({
				v: [
					roofRows[r]![i]!,
					roofRows[r]![i + 1]!,
					roofRows[r + 1]![i + 1]!,
					roofRows[r + 1]![i]!,
				],
				panel: panels.roof,
				cell: { patch: "roof", c: i, l: r, side: "" },
			});
	return hull;
}
