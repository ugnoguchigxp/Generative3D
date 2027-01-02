import * as T from "three";
import { hash, width, lamp, type Section } from "./section";
import { span } from "./rock";
import { Surface, type Finishes } from "./surface";

// This is the smallest pitch used to address an object along the tunnel.
export const chipStep = 0.042;
const oak = new T.Color(0x80593f),
	pitwood = new T.Color(0x664833),
	iron = new T.Color(0x645854),
	steel = new T.Color(0xa79d8b),
	slate = new T.Color(0x605854);
// Eight edges to a sawn post. Long UVs follow the grain. Shearing only the
// horizontal sections keeps a leaning prop flush against the cap and sole.
type V = [number, number, number];
export function beam(
	f: Surface,
	axis: 0 | 1 | 2,
	centre: V,
	size: V,
	tint: T.Color,
	light: number,
	lean = 0,
) {
	const a = ((axis + 1) % 3) as 0 | 1 | 2,
		b = ((axis + 2) % 3) as 0 | 1 | 2;
	const bevel = 0.11 * Math.min(size[a], size[b]);
	const u = size[a] / 2,
		v = size[b] / 2;
	const ring = [
		[-u + bevel, -v],
		[u - bevel, -v],
		[u, -v + bevel],
		[u, v - bevel],
		[u - bevel, v],
		[-u + bevel, v],
		[-u, v - bevel],
		[-u, -v + bevel],
	] as const;
	const ends: number[][] = [[], []];
	const point = (j: number, end: number) => {
		const pt: V = [...centre];
		pt[axis] += (end - 0.5) * size[axis];
		pt[0] += lean * (end - 0.5);
		pt[a] += ring[j]![0];
		pt[b] += ring[j]![1];
		return pt;
	};
	for (let i = 0; i < 8; i++) {
		const next = (i + 1) % 8;
		const front = (j: number, end: number) =>
			f.vertex(
				...point(j, end),
				ring[j]![0] + ring[j]![1] + centre[a] * 2.37 + light,
				(end - 0.5) * size[axis] * 0.57,
				tint,
				light,
			);
		f.quad(front(i, 0), front(next, 0), front(next, 1), front(i, 1));
		for (const k of [0, 1])
			ends[k]!.push(
				f.vertex(...point(i, k), ring[i]![0], ring[i]![1], tint, light * 0.69),
			);
	}
	for (const [e, r] of ends.entries()) {
		if (e === 0) r.reverse();
		for (let j = 1; j < 7; j += 2) f.quad(r[0]!, r[j]!, r[j + 1]!, r[j + 2]!);
	}
}

function lantern(
	group: T.Group,
	metal: Surface,
	m: Finishes,
	x: number,
	y: number,
	z: number,
	dir: number,
) {
	const lamp = new T.Group();
	lamp.position.set(x, y, z);
	group.add(lamp);
	beam(metal, 0, [x + dir * 0.11, y + 0.215, z], [0.26, 0.026, 0.038], iron, 1);
	beam(metal, 1, [x, y + 0.18, z], [0.018, 0.084, 0.018], iron, 1);
	const lathe = (points: [number, number][], flame = false) => {
		const geo = new T.LatheGeometry(
			points.map(([r, h]) => new T.Vector2(r, h)),
			12,
		);
		if (!flame)
			geo.setAttribute(
				"color",
				new T.Float32BufferAttribute(
					new Float32Array(geo.getAttribute("position").count * 3).fill(0.19),
					3,
				),
			);
		lamp.add(new T.Mesh(geo, flame ? m.flame : m.metal));
	};
	lathe([
		[0, -0.167],
		[0.081, -0.156],
		[0.092, -0.134],
		[0.092, -0.103],
		[0.067, -0.093],
		[0.052, -0.083],
		[0, -0.083],
	]);
	lathe([
		[0, 0.071],
		[0.099, 0.072],
		[0.099, 0.085],
		[0.068, 0.112],
		[0.066, 0.146],
		[0.054, 0.157],
		[0, 0.157],
	]);
	lathe(
		[
			[0, -0.085],
			[0.051, -0.084],
			[0.051, 0.076],
			[0, 0.079],
		],
		true,
	);
	for (let i = 0; i < 6; i++) {
		const t = (i * Math.PI) / 3;
		beam(
			metal,
			1,
			[x + 0.071 * Math.sin(t), y, z + 0.071 * Math.cos(t)],
			[0.009, 0.203, 0.009],
			iron,
			0.6,
		);
	}
}

export function fittings(
	group: T.Group,
	p: Section,
	seed: number,
	start: number,
	m: Finishes,
) {
	const wood = new Surface(),
		metal = new Surface(),
		rubble = new Surface();
	const h = p.height,
		t = p.timber;
	function each(
		first: number,
		step: number,
		fn: (i: number, z: number) => void,
	) {
		// A support belongs to the half-open interval containing its centre.
		for (let i = Math.floor((start - first) / step) - 1; ; i++) {
			const s = first + i * step;
			if (s >= start + span) break;
			if (s >= start && (p.through || i >= 0)) fn(i, s - start);
		}
	}
	each(p.first, p.spacing, (i, z) => {
		const r = (n: number) => hash(seed + 14, i, n);
		const light = 0.81 + 0.27 * r(5);
		beam(wood, 0, [0, h + t / 2, z], [p.top + t * 2.46, t, t], oak, light);
		for (const side of [-1, 1]) {
			const centre = side * ((p.base + p.top) * 0.25 + t * 0.5);
			const lean = side * (p.top - p.base) * 0.5;
			beam(wood, 1, [centre, h * 0.5, z], [t, h, t], oak, light, lean);
			// Wedges at the foot, small iron dogs fastening the cap.
			beam(
				wood,
				0,
				[(side * (p.base + t)) / 2, 0.048, z],
				[t + 0.094, 0.102, t + 0.106],
				pitwood,
				0.8,
			);
			const x = side * (p.top / 2 + t * 0.49);
			for (const face of [-1, 1]) {
				beam(
					metal,
					1,
					[x, h - 0.022, z + face * (t * 0.5 + 0.005)],
					[0.047, 0.202, 0.013],
					iron,
					0.82,
				);
				for (const yy of [-0.09, 0.055])
					beam(
						metal,
						2,
						[x, h + yy, z + face * (t * 0.5 + 0.014)],
						[0.027, 0.027, 0.016],
						steel,
						0.83,
					);
			}
			for (let j = 0; j < 10; j++) {
				if (r(31 + j + side * 13) < 0.42 && j < 8) continue;
				const y = ((j + 0.5) * h) / 10;
				beam(
					wood,
					2,
					[side * (width(p, y) / 2 + t + 0.027), y, z + p.spacing / 2],
					[0.05, h * (0.072 + 0.014 * r(j)), p.spacing],
					pitwood,
					0.55 + 0.45 * r(j + 7),
				);
			}
		}
		const n = Math.ceil(p.top / 0.19);
		for (let j = 0; j < n; j++) {
			const pitch = (p.top + 2 * t) / n;
			beam(
				wood,
				2,
				[(j + 0.5 - n / 2) * pitch, h + t + 0.028, z + p.spacing / 2],
				[pitch * (0.7 + 0.22 * r(j)), 0.056, p.spacing],
				pitwood,
				0.51 + 0.42 * r(j + 14),
			);
		}
		if ((i - 1) % 5 === 0) {
			const { x, y, side } = lamp(p, (i - 1) / 5);
			lantern(group, metal, m, x, y, z, side);
		}
	});
	const begin = p.through || start !== 0 ? 0 : 0.63;
	for (const side of [-1, 1]) {
		const x = (side * p.track) / 2,
			z = (span + begin) / 2,
			length = span - begin;
		beam(metal, 2, [x, p.rail - 0.013, z], [0.067, 0.026, length], steel, 1);
		beam(metal, 2, [x, p.rail - 0.049, z], [0.027, 0.05, length], iron, 0.67);
		beam(metal, 2, [x, p.rail - 0.081, z], [0.108, 0.018, length], iron, 0.88);
	}
	each(0.77, p.ties, (i, z) => {
		beam(
			wood,
			0,
			[0, (p.rail - 0.12) / 2, z],
			[p.track + 0.5, p.rail - 0.06, 0.179],
			pitwood,
			0.75 + 0.27 * hash(seed, i, 88),
		);
		for (const side of [-1, 1])
			for (const a of [-1, 1])
				beam(
					metal,
					1,
					[(side * p.track) / 2 + 0.06 * a, p.rail - 0.076, z],
					[0.042, 0.046, 0.045],
					iron,
					1,
				);
	});
	each(0.04, chipStep, (i, z) => {
		const r = (n: number) => hash(seed + 95, i, n);
		const side = r(3) > 0.5 ? 1 : -1;
		const x =
			side *
			(p.base * 0.5 -
				0.03 -
				r(2) * Math.min(0.26, (p.base - p.track) / 2 - 0.19));
		const a = 0.025 + r(4) ** 2 * 0.115,
			b = 0.031 + r(5) * 0.08,
			h = 0.025 + r(8) * 0.078;
		const j = r(12) * 5;
		const rim = [];
		for (let k = 0; k < 5; k++) {
			const angle = j + k * Math.PI * 0.4,
				xx = Math.cos(angle),
				zz = Math.sin(angle);
			rim.push(
				rubble.vertex(
					x + a * xx,
					0.004 + r(k) * 0.019,
					z + b * zz,
					xx,
					zz,
					slate,
					0.36,
				),
			);
		}
		const tip = rubble.vertex(
			x + a * 0.26,
			h,
			z,
			0.44,
			0.37,
			slate,
			1.3 + r(9),
		);
		for (let k = 0; k < 5; k++)
			rubble.triangle(rim[(k + 1) % 5]!, rim[k]!, tip);
	});
	group.add(
		new T.Mesh(wood.geometry(), m.wood),
		new T.Mesh(metal.geometry(), m.metal),
		new T.Mesh(rubble.geometry(), m.rock),
	);
}
