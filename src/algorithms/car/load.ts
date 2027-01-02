import { block, line, plate, post, rounds, spun, swept } from "../solid";
import { mix, type V } from "../vector";
import { hulled, K, type Hull } from "./body";
import { corner, crease, mirrored, smoothed, type Fine } from "./cage";
import type { Frame } from "./frame";
import type { Add } from "./kit";
import type { Open } from "./lamps";
import { box, set, sheets } from "./panels";
import { uprightLamp } from "./tail-lamps";
import { openingOf, shelled } from "./under";

type Skins = (fine: Fine, prefix: string) => Open;

/** What is behind a cabin that ends there. All of it keeps to the frame: the rails, and the height of the bed on them. */
export function loaded(f: Frame, put1: Add, skins: Skins, detail: number) {
	if (!f.loaded) return;
	if (f.v.load === "bed") openBed(f, put1, skins, detail);
	else onRails(f, put1);
}

/** An open bed of one skin with the cabin's sides, and its lining. */
function openBed(f: Frame, put1: Add, skins: Skins, detail: number) {
	const { v } = f;
	const from = f.end - 0.035;
	const wall = {
		from,
		to: f.zr,
		arches: [f.rear],
		bows: [0.012, mix(0.03, 0.08, v.round)] as const,
	};
	const isTail = (h: Hull, c: number) =>
		c === h.count - K || c === h.count - K - 1;
	const own = hulled(
		f,
		{ ...wall, anchors: [{ name: "tail", top: f.zr + wall.bows[1] + 0.13 }] },
		"bed",
		(h) => ({
			wall: (c, l) =>
				c > h.count - K
					? l < 2
						? "bumper2"
						: "gate"
					: isTail(h, c)
						? l < 2
							? "bumper2"
							: "side"
						: l === 0 && v.clad !== "none"
							? "clad"
							: "side",
			cabin: () => "side",
			bonnet: () => "side",
			lid: () => "side",
			roof: "side",
		}),
		"bed",
	);
	// Over its edge and down inside, to its floor.
	const n = own.net;
	const ring: number[] = [];
	for (let c = 0; c <= own.count; c++)
		ring.push(
			c < own.count
				? n.faces.find((q) => q.cell.c === c && q.cell.l === 4)!.v[3]
				: n.faces.find((q) => q.cell.c === own.count - 1 && q.cell.l === 4)!
						.v[2],
		);
	const floor = Math.max(f.clear + 0.24, f.rear.y + 0.12);
	const z0 = n.at[ring[0]!]![2],
		z1 = n.at[ring.at(-1)!]![2];
	const rows = [0.065, 0.07, 0.08].map((d, k) =>
		ring.map((id, c) => {
			const [x, y, z] = n.at[id]!;
			const side = c >= K && c <= own.count - K;
			return corner(n, [
				side ? x - d : (x / n.at[ring[K]!]![0]) * (n.at[ring[K]!]![0] - d),
				k === 0 ? y + 0.006 : k === 1 ? y - 0.05 : floor,
				Math.min(z0 - d, Math.max(z1 + d, z)),
			]);
		}),
	);
	const all = [ring, ...rows];
	for (let r = 0; r + 1 < all.length; r++)
		for (let c = 0; c < own.count; c++)
			n.faces.push({
				v: [all[r]![c]!, all[r]![c + 1]!, all[r + 1]![c + 1]!, all[r + 1]![c]!],
				panel: r ? "liner" : c >= own.count - K + 1 ? "gate" : "liner",
				cell: { patch: "tub", c, l: r, side: "" },
			});
	const base = all.at(-1)!;
	const many = own.count - 2 * K;
	const flat = Array.from({ length: many + 1 }, (_, r) =>
		Array.from({ length: K + 1 }, (_, i) => {
			if (i === K) return base[K + r]!;
			if (!r) return base[i]!;
			if (r === many) return base[own.count - i]!;
			const side = n.at[base[K + r]!]!;
			return corner(n, [(side[0] * i) / K, floor, side[2]]);
		}),
	);
	for (let r = 0; r < many; r++)
		for (let i = 0; i < K; i++)
			n.faces.push({
				v: [
					flat[r]![i]!,
					flat[r]![i + 1]!,
					flat[r + 1]![i + 1]!,
					flat[r + 1]![i]!,
				],
				panel: "liner",
				cell: { patch: "tub", c: i, l: 9 + r, side: "" },
			});
	for (const line of all.slice(1)) crease(n, line, 2);
	const fine = smoothed(mirrored(n), detail);
	// (Its lining is open where the boxes over the wheels stand.)
	const off = (i: number) => {
		const [x, y, z] = fine.at[i]!;
		return (
			Math.abs(x) > f.half - 0.33 &&
			Math.hypot(y - f.rear.y, z - f.rear.z) < f.rear.r
		);
	};
	const [z2, z3, y2] = [
		f.rear.z - f.rear.r - 0.03,
		f.rear.z + f.rear.r + 0.03,
		f.rear.y + f.rear.r + 0.02,
	];
	const [ats, looks] = [fine.at.slice(), fine.look.slice()];
	const moved = new Map<string, number>();
	/** A corner that stands in the way of the wheel, at the edge of its box: on the side of the bed up or along, on the floor inwards. */
	const brought = (i: number, upright: boolean) => {
		const key = `${i}:${upright}`;
		const known = moved.get(key);
		if (known !== undefined) return known;
		const [x, y, z] = fine.at[i]!;
		const along = z - z2 < z3 - z ? z2 : z3;
		ats.push(
			!upright
				? [Math.sign(x) * (f.half - 0.345), y, z]
				: y < floor + 0.02 || Math.abs(along - z) < y2 - y
					? [x, y, along]
					: [x, y2, z],
		);
		looks.push(fine.look[i]!);
		moved.set(key, ats.length - 1);
		return ats.length - 1;
	};
	const lined = fine.faces.flatMap((q) => {
		if (fine.roots[q.root]!.panel !== "liner" || !q.v.some(off)) return [q];
		if (q.v.every(off)) return [];
		const upright = fine.roots[q.root]!.cell.l < 9;
		return [
			{
				...q,
				v: q.v.map((i) => (off(i) ? brought(i, upright) : i)) as typeof q.v,
			},
		];
	});
	const open = skins({ ...fine, at: ats, look: looks, faces: lined }, "bed ");
	const find = sheets(fine);
	const [plate, wells] = [box(), box()];
	const corner1 = own.count - K;
	uprightLamp(open, put1, find("bed", [corner1, 3], [corner1, 4]), 0.014);
	const { at } = find("bed", [own.count - 1, 1], [own.count - 1, 1])(1, 0.5);
	block(
		plate,
		[-0.165, at[1] - 0.075, at[2] - 0.012],
		[0.165, at[1] + 0.075, at[2] + 0.02],
		0.004,
	);
	put1("plate rear", "plate", plate);
	for (const s of [1, -1])
		block(
			wells,
			[s * (f.half - 0.12), floor - 0.02, f.rear.z - f.rear.r - 0.04],
			[
				s * (f.half - 0.36),
				f.rear.y + f.rear.r + 0.03,
				f.rear.z + f.rear.r + 0.04,
			],
			0.03,
		);
	put1("bed wells", "trim", wells);
	const dark = box();
	for (const s of [1, -1])
		block(
			dark,
			[s * 0.38, f.clear + 0.02, f.zr + 0.2],
			[s * 0.48, f.clear + 0.16, f.end + 0.1],
			0,
		);
	block(
		dark,
		[-f.half + 0.36, floor - 0.07, f.zr + 0.1],
		[f.half - 0.36, floor - 0.03, from],
		0,
	);
	post(
		dark,
		[-f.half + 0.2, f.rear.y, f.rear.z],
		[f.half - 0.2, f.rear.y, f.rear.z],
		[0.09, 0.09],
	);
	for (const [i, shape] of shelled(
		find("bed", ...openingOf(own, 1)),
		f.rear,
		f.half - 0.38,
	).entries())
		put1(i ? "lips rear" : "bed arches", "dark", shape);
	block(
		dark,
		[-f.half + 0.09, f.clear + 0.06, from - 0.05],
		[f.half - 0.09, f.belt - 0.08, f.end + 0.05],
		0,
	);
	put1("frame", "dark", dark);
}

/** A frame of two rails with a floor on it, over the wheels, and what is on that. */
function onRails(f: Frame, put1: Add) {
	const { v } = f;
	const from = f.end - 0.035;
	const [dark, body, trim, metal] = [box(), box(), box(), box()];
	const [red, amber, pale] = [box(), box(), box()];
	const bed = f.wheel * 2 + 0.1;
	const { zr } = f;
	const w = f.half + 0.01;
	for (const s of [1, -1])
		block(
			dark,
			[s * 0.36, f.wheel + 0.1, zr + 0.08],
			[s * 0.45, f.wheel + 0.3, f.front.z],
			0.004,
		);
	for (let z = zr + 0.2; z < f.end; z += 0.75)
		block(dark, [-0.4, f.wheel + 0.14, z], [0.4, f.wheel + 0.26, z + 0.07], 0);
	const hub = box();
	spun(
		hub,
		rounds([
			[0.01, -0.17],
			[0.17, -0.1, 0.05],
			[0.17, 0.1, 0.05],
			[0.01, 0.17],
		]),
		20,
	);
	for (const z of f.axles) {
		set(dark, hub, [0, f.wheel, z], [0, 0, 1]);
		post(
			dark,
			[-f.half + 0.25, f.wheel, z],
			[f.half - 0.25, f.wheel, z],
			[0.14, 0.14],
		);
	}
	/** Where the opening for the wheels begins and ends that one cannot see. */
	const [ahead, astern] = [f.axles[0]!, f.axles.at(-1)!];
	// Between the axles: a tank on one side and a box on the other, and a guard behind
	const [g0, g1] = [f.end - 0.1, ahead + f.rear.r + 0.16];
	if (g0 - g1 > 0.5) {
		block(
			metal,
			[w - 0.42, f.wheel - 0.02, g0 - Math.min(0.8, g0 - g1)],
			[w - 0.1, f.wheel + 0.32, g0],
			0.05,
		);
		block(
			trim,
			[-w + 0.42, f.wheel, g0 - Math.min(0.55, g0 - g1)],
			[-w + 0.1, f.wheel + 0.3, g0],
			0.02,
		);
	}
	block(
		trim,
		[-f.half + 0.12, f.wheel - 0.02, zr + 0.06],
		[f.half - 0.12, f.wheel + 0.1, zr + 0.13],
		0.008,
	);
	for (const s of [1, -1]) {
		block(
			trim,
			[s * 0.42, f.wheel + 0.05, zr + 0.08],
			[s * 0.36, f.wheel + 0.2, zr + 0.14],
			0,
		);
		// (Its lamps: to stop, to turn and to go back, in one frame)
		for (const [out, from1, to] of [
			[red, 0.27, 0.12],
			[amber, 0.35, 0.275],
			[pale, 0.42, 0.355],
		] as const)
			block(
				out,
				[s * (f.half - from1), f.wheel + 0.13, zr + 0.032],
				[s * (f.half - to), f.wheel + 0.23, zr + 0.075],
				0.006,
			);
		block(
			trim,
			[s * (f.half - 0.43), f.wheel + 0.12, zr + 0.045],
			[s * (f.half - 0.11), f.wheel + 0.24, zr + 0.08],
			0.004,
		);
		block(
			trim,
			[s * (f.half - 0.44), f.wheel + 0.11, zr + 0.06],
			[s * (f.half - 0.1), f.wheel + 0.25, zr + 0.1],
			0.004,
		);
		// (Flaps behind the rear wheels)
		block(
			trim,
			[s * (w - 0.5), f.wheel * 0.45, astern - f.rear.r - 0.09],
			[s * (w - 0.08), bed - 0.04, astern - f.rear.r - 0.08],
			0,
		);
	}
	if (v.load !== "dump")
		block(
			dark,
			[-w + 0.03, bed - 0.06, zr],
			[w - 0.03, bed, from - 0.06],
			0.004,
		);
	const front = from - 0.07;
	const on: On = { w, bed, front };
	const of: Of = { body, metal, dark };
	if (v.load === "dump") tipping(f, put1, { ...on, top: v.tall });
	else if (v.load === "box") closedBox(f, on, of);
	else if (v.load === "flat") sided(f, on, of);
	else tank(f, on, of);
	put1("load", "load", body);
	put1("load metal", "alu", metal);
	put1("frame", "dark", dark);
	put1("guards", "trim", trim);
	put1("tail lamps", "red", red);
	put1("tail amber", "amber", amber);
	put1("tail pale", "alu", pale);
}

/** Where a load stands: half its width, the height of its floor, and how far it goes to the front. */
type On = { w: number; bed: number; front: number };
type Of = Record<"body" | "metal" | "dark", ReturnType<typeof box>>;
/** A closed box with rails along its edges, posts in its corners and two doors behind. */
function closedBox(f: Frame, { w, bed, front }: On, { body, metal, dark }: Of) {
	const { v, zr } = f;
	const top = Math.max(v.tall, f.high * 0.98, bed + 0.9);
	block(body, [-w, bed, zr], [w, top, front], 0.012);
	for (const s of [1, -1]) {
		for (const [a, b] of [
			[bed - 0.004, bed + 0.09],
			[top - 0.07, top + 0.006],
		] as const)
			block(
				metal,
				[s * (w - 0.02), a, zr - 0.006],
				[s * (w + 0.008), b, front + 0.006],
				0.004,
			);
		for (const z of [zr + 0.03, front - 0.03])
			block(
				metal,
				[s * (w - 0.04), bed, z - 0.036],
				[s * (w + 0.008), top, z + 0.036],
				0.004,
			);
		block(
			metal,
			[s * 0.2, bed + 0.05, zr - 0.03],
			[s * 0.225, top - 0.08, zr - 0.006],
			0.004,
		);
		for (const y of [0.25, 0.75])
			block(
				metal,
				[s * (w - 0.2), mix(bed, top, y) - 0.03, zr - 0.016],
				[s * (w - 0.01), mix(bed, top, y) + 0.03, zr],
				0.003,
			);
		const ribs = Math.round((front - zr) / 0.62);
		for (let k = 1; k < ribs; k++)
			block(
				body,
				[s * (w - 0.01), bed + 0.1, mix(zr, front, k / ribs) - 0.02],
				[s * (w + 0.005), top - 0.08, mix(zr, front, k / ribs) + 0.02],
				0.002,
			);
	}
	block(
		metal,
		[-w, top - 0.07, zr - 0.012],
		[w, top + 0.006, zr + 0.02],
		0.004,
	);
	block(
		metal,
		[-w, bed - 0.004, zr - 0.012],
		[w, bed + 0.09, zr + 0.02],
		0.004,
	);
	block(
		dark,
		[-0.004, bed + 0.09, zr - 0.003],
		[0.004, top - 0.07, zr + 0.01],
		0,
	);
}

/** A flat floor with low sides, and a guard behind the cabin. */
function sided(f: Frame, { w, bed, front }: On, { body, metal }: Of) {
	const { zr } = f;
	const high = 0.4;
	block(metal, [-w, bed, zr], [w, bed + 0.03, front], 0.004);
	const n = Math.max(1, Math.round((front - zr) / 1.7));
	for (const s of [1, -1])
		for (let k = 0; k < n; k++) {
			const [a, b] = [
				mix(zr, front, k / n) + 0.02,
				mix(zr, front, (k + 1) / n) - 0.02,
			];
			for (let r = 0; r < 3; r++)
				block(
					body,
					[s * (w - 0.03), bed + 0.03 + (r * high) / 3 + 0.003, a],
					[s * w, bed + 0.03 + ((r + 1) * high) / 3 - 0.003, b],
					0.005,
				);
			for (const z of [mix(a, b, 0.25), mix(a, b, 0.75)])
				block(
					metal,
					[s * w, bed - 0.05, z - 0.02],
					[s * (w + 0.012), bed + 0.1, z + 0.02],
					0.003,
				);
		}
	for (let r = 0; r < 3; r++)
		block(
			body,
			[-w + 0.03, bed + 0.03 + (r * high) / 3 + 0.003, zr],
			[w - 0.03, bed + 0.03 + ((r + 1) * high) / 3 - 0.003, zr + 0.03],
			0.005,
		);
	for (const s of [1, -1])
		for (const z of [zr + 0.02, front - 0.02])
			block(
				metal,
				[s * (w - 0.05), bed, z - 0.03],
				[s * (w + 0.004), bed + high + 0.05, z + 0.03],
				0.004,
			);
	// The guard behind the cabin
	const up = Math.min(f.high + 0.03, bed + 1.35);
	for (const x of [-1, -0.5, 0, 0.5, 1])
		post(
			metal,
			[x * (w - 0.05), bed, front - 0.03],
			[x * (w - 0.05), up, front - 0.03],
			[0.045, 0.045],
			{ sides: 8 },
		);
	for (const y of [bed + high + 0.05, up])
		post(
			metal,
			[-w + 0.03, y, front - 0.03],
			[w - 0.03, y, front - 0.03],
			[0.045, 0.045],
			{ sides: 8 },
		);
}

/** A tank that lies on feet, with hoops round it and two lids. */
function tank(f: Frame, { w, bed, front }: On, { body, metal, dark }: Of) {
	const { zr } = f;
	const top = Math.max(f.high * 1.02, bed + 1.0);
	const [hi, mid] = [top - bed - 0.1, (top + bed + 0.1) / 2];
	const end = (t: number) => {
		const e = Math.min(1, Math.min(t, 1 - t) * 14);
		return Math.sqrt(1 - (1 - e) ** 2) * 0.35 + 0.65;
	};
	swept(
		body,
		line([
			[0, mid, zr + 0.12],
			[0, mid, front - 0.05],
		]),
		[(t) => hi * end(t), (t) => 2 * (w - 0.03) * end(t)],
		{ rows: 28, sides: 36, even: 1 },
	);
	for (const t of [0.15, 0.38, 0.62, 0.85]) {
		const z = mix(zr + 0.12, front - 0.05, t);
		swept(
			metal,
			line([
				[0, mid, z - 0.025],
				[0, mid, z + 0.025],
			]),
			[hi + 0.02, 2 * (w - 0.03) + 0.02],
			{ rows: 1, sides: 36 },
		);
		for (const s of [1, -1])
			block(
				dark,
				[s * 0.3, bed, z - 0.05],
				[s * (w - 0.2), mid - hi * 0.3, z + 0.05],
				0,
			);
	}
	for (const t of [0.3, 0.7]) {
		const lid = box();
		spun(
			lid,
			rounds([
				[0.24, -0.06],
				[0.24, 0.05, 0.02],
				[0, 0.07],
			]),
			24,
		);
		set(metal, lid, [0, top - 0.05, mix(zr, front, t)], [0, 1, 0]);
	}
	block(
		metal,
		[-0.22, top + 0.02, zr + 0.6],
		[0.22, top + 0.035, front - 0.5],
		0,
	);
}

/** A steel bed that tips to the rear: ribs along its sides, a gate behind, and a roof over the cabin's back. */
function tipping(
	f: Frame,
	put1: Add,
	{
		w,
		bed,
		front,
		top,
	}: { w: number; bed: number; front: number; top: number },
) {
	const [body, floor, frame] = [box(), box(), box()];
	const { zr } = f;
	const wall = 0.07;
	const high = Math.max(top, bed + 0.45);
	const low = bed + 0.12;
	const back = zr + 0.02;
	// Its floor on two rails, and what carries it across
	block(floor, [-w + wall, low, back], [w - wall, low + 0.03, front], 0);
	for (const s of [1, -1])
		block(
			frame,
			[s * 0.3, bed, back + 0.1],
			[s * 0.42, low, front - 0.1],
			0.004,
		);
	const across = Math.round((front - back) / 0.55);
	for (let k = 0; k <= across; k++) {
		const z = mix(back + 0.05, front - 0.09, k / across);
		block(frame, [-w + 0.05, low - 0.09, z], [w - 0.05, low, z + 0.06], 0.004);
	}
	for (const s of [1, -1]) {
		// Its side, with a rail along the top and ribs outside
		block(
			body,
			[s * (w - wall), low - 0.02, back],
			[s * (w - 0.04), high, front],
			0.004,
		);
		block(
			body,
			[s * (w - wall - 0.012), high - 0.07, back],
			[s * w, high + 0.02, front],
			0.014,
		);
		block(
			body,
			[s * (w - wall), low - 0.03, back],
			[s * w, low + 0.07, front],
			0.01,
		);
		const ribs = Math.round((front - back) / 0.75);
		for (let k = 0; k <= ribs; k++) {
			const z = mix(back + 0.05, front - 0.05, k / ribs);
			block(
				body,
				[s * (w - wall), low, z - 0.045],
				[s * (w - 0.004), high - 0.03, z + 0.045],
				0.012,
			);
		}
	}
	// The wall behind the cabin, and the roof on it that keeps stones off that
	const over = Math.max(high + 0.25, f.high + 0.12);
	block(body, [-w, low, front - wall], [w, over, front], 0.008);
	const reach = Math.min(0.95, f.a - front + 0.1);
	block(body, [-w, over - 0.05, front - 0.03], [w, over, front + reach], 0.012);
	for (const s of [1, 0.34, -0.34, -1])
		block(
			body,
			[s * (w - 0.05) - 0.03, over - 0.12, front - 0.03],
			[s * (w - 0.05) + 0.03, over - 0.03, front + reach * 0.97],
			0.008,
		);
	// (Braces from that wall out under the roof, one on either side)
	const under = f.high + 0.03;
	for (const s of [1, -1])
		plate(
			body,
			[
				[front - 0.02, under - 0.42],
				[front - 0.02, over - 0.03],
				[front + reach * 0.8, over - 0.03],
				[front + reach * 0.8, over - 0.09],
			],
			"x",
			s > 0 ? [w - 0.03, w] : [-w, 0.03 - w],
		);
	for (const x of [-0.66, 0, 0.66])
		block(
			body,
			[x * w - 0.04, low, front - 0.004],
			[x * w + 0.04, over - 0.04, front + 0.03],
			0.008,
		);
	// The gate behind, on hinges at its top
	block(
		body,
		[-w + wall, low + 0.01, zr - 0.035],
		[w - wall, high - 0.03, back + 0.02],
		0.006,
	);
	for (const x of [-0.62, 0, 0.62])
		block(
			body,
			[x * w - 0.05, low + 0.03, zr - 0.07],
			[x * w + 0.05, high - 0.05, zr - 0.02],
			0.012,
		);
	block(
		body,
		[-w + wall, high - 0.14, zr - 0.075],
		[w - wall, high - 0.05, zr - 0.02],
		0.012,
	);
	for (const s of [1, -1])
		post(
			frame,
			[s * (w - wall - 0.06), high + 0.01, zr - 0.02],
			[s * (w + 0.004), high + 0.01, zr - 0.02],
			[0.06, 0.06],
			{ sides: 10 },
		);
	put1("bed", "paint", body, "bed");
	put1("bed floor", "steel", floor, "bed");
	put1("bed frame", "dark", frame, "bed");
	// What lifts it, between the rails of the car
	const lift = box();
	const foot: V = [0, f.wheel + 0.2, mix(front, zr, 0.42)];
	post(lift, foot, [0, bed + 0.06, front - 0.45], [0.16, 0.16], { sides: 14 });
	put1("lift", "steel", lift);
}
