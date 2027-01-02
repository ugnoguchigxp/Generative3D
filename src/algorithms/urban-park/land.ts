import { bridge, HALF } from "../bridge";
import { CROSS, DROP, HALF as crossing, RAMP } from "../american-city/street";
import { clamp, mix, smooth } from "../vector";
import { randomOf } from "../random";
import { fbm2 } from "../value-noise";
import type { P } from "../house/pieces";
import { paths, type Pins } from "./paths";

export const level = -1.35;
export const avenue = 28,
	kerb = avenue * 0.18,
	junction = CROSS - avenue / 2;
export const street = 24,
	walk = street * 0.22;
export const terrace = {
	x: 9.6,
	z: 30,
	half: 9,
	n: 8,
	rise: 0.14,
	run: 0.42,
	stairs: 5.5,
};
export function courtHeight(x: number, z: number) {
	const d = Math.abs(z - terrace.z) - terrace.half;
	if (Math.abs(x) > terrace.x || (d > 0 && Math.abs(x) > terrace.stairs))
		return 0;
	return (
		terrace.rise *
		Math.max(0, terrace.n - Math.ceil(Math.max(0, d) / terrace.run))
	);
}
export function roadHeight(x: number, d: number) {
	const from = Math.min(d, street - d);
	if (
		from > walk ||
		(d >= street - walk && Math.abs(x - junction) < avenue / 2 - kerb)
	)
		return -DROP;
	if (Math.abs(x) > crossing) return 0;
	return -DROP * clamp((from - walk + RAMP) / RAMP);
}
export type Dimensions = {
	width: number;
	length: number;
	layout: "balanced" | "meadow" | "woodland";
	bridge: "iron" | "stone";
	lake: number;
};
export function terrain(values: Dimensions, seed: number) {
	const { layout, bridge: style, lake } = values,
		w = values.width / 2,
		h = values.length / 2;
	const random = randomOf(seed, 310),
		bend = random() * 6;
	const bx = Math.round((0.17 + random() * 0.058) * w),
		bz = -Math.round(0.22 * h);
	const span = 18;
	const crossingBridge = bridge(
		{
			style,
			span,
			round: 0.125,
			water: -level,
			bed: 3,
			paint: style === "iron" ? "white" : "bare",
		},
		seed,
	);
	const deck = crossingBridge.deck;
	const lawn: P = [-w * 0.445, h * 0.422];
	const size = layout === "meadow" ? 1.18 : layout === "woodland" ? 0.71 : 1;
	const radius: P = [size * w * 0.315, size * h * 0.228];
	const clearing = (x: number, z: number) =>
		Math.hypot((x - lawn[0]) / radius[0], (z - lawn[1]) / radius[1]);
	const west =
		(layout === "meadow" ? 0.54 : 0.63) * w * (1 + (lake - 1) * 0.58);
	const east = 0.654 * w * (1 + (lake - 1) * 0.54);
	// The neck stays fixed in metres while both bays stretch independently.
	const cove = (x: number) => {
		const from = Math.abs(x - bx),
			side = x < bx ? -1 : 1;
		const length = side < 0 ? west + bx : east - bx;
		const t = clamp(from / length);
		const k = smooth(4, Math.min(length * 0.45, 36), from);
		const end = Math.sqrt(Math.max(0, 1 - Math.pow(t, 3.4)));
		const half = Math.min(
			-bz - 7,
			0.17 *
				h *
				(side < 0 ? 1 : 0.8) *
				lake *
				(1 + 0.101 * Math.sin(x * 0.124 + bend) + 0.084 * Math.cos(x * 0.216)),
		);
		const centre =
			bz + k * (3.5 * Math.sin(x * 0.095 + bend) - 2.5 + side * 1.35);
		const extent = mix(span / 2, half, k) * end;
		return { centre, extent, over: Math.max(0, from - length) };
	};
	// Pull the south shore straight for a small stone landing with a view down the lake.
	const landing = -Math.round(w * 0.248);
	const bank = cove(landing);
	const quay = bank.centre + bank.extent;
	const bays = (x: number) => {
		const bay = cove(x);
		const move =
			0.5 *
			(quay - bay.centre - bay.extent) *
			(1 - smooth(5, 15, Math.abs(x - landing)));
		return { ...bay, centre: bay.centre + move, extent: bay.extent + move };
	};
	const dry = (x: number, z: number) => {
		const { centre, extent, over } = bays(x);
		return over ? Math.hypot(z - centre, over) : Math.abs(z - centre) - extent;
	};
	const rough = (x: number, z: number) =>
		(layout === "woodland" ? 1.35 : 0.94) *
		(fbm2(x * 0.024, z * 0.024, seed + 7) - 0.32) *
		12;
	const pins: Pins = {
		green: [lawn[0] + 0.929 * radius[0], lawn[1] + 0.327 * radius[1]],
		lookout: [landing, quay + 4],
		bend: [landing, 0.087 * h],
		gate: [0, h],
		fork: [0, 0.64 * h],
		court: [0, 48],
		east: [15, 25],
		west: [-15, 25],
		southBank: [bx, bz + deck.long],
		northBank: [bx, bz - deck.long],
		ridge: [bx, -0.68 * h],
		north: [0, -h],
		woods: [-0.626 * w, -0.611 * h],
		westGate: [-w, 0.201 * h],
		lawn: [-0.753 * w, h * 0.671],
		eastGate: [w, 0.24 * h],
		grove: [0.68 * w, 0.672 * h],
	};
	// Keep the bank low enough to see the arch and both abutments from the landing.
	const distanceToView = (x: number, z: number) => {
		const a = (x - landing) / (bx - landing);
		return Math.max(
			landing - x - 5,
			x - bx - 5,
			Math.abs(z - mix(quay + 4, bz, a)) - (6 + 10 * a),
		);
	};
	const sight = (x: number, z: number) => distanceToView(x, z) < 0;
	const system = paths(
		{
			pins,
			w,
			h,
			dry,
			rough,
			clearing,
			bends: layout === "woodland" ? 3.6 : 2.36,
		},
		seed,
	);
	// Distances and elevations occupy the same grid. Minimum distance unites all path junctions.
	const nx = Math.ceil(2 * w),
		nz = Math.ceil(2 * h),
		sx = (2 * w) / nx,
		sz = (2 * h) / nz,
		stride = nx + 1,
		count = stride * (nz + 1);
	const dist = new Float32Array(count).fill(15),
		trail = new Float32Array(count),
		heights = new Float32Array(count),
		margin = new Float32Array(count);
	for (const path of system.links) {
		if (path.kind === "bridge") continue;
		for (let i = 1; i < path.points.length; i++) {
			const [x, z] = path.points[i - 1]!,
				[u, v] = path.points[i]!;
			const dx = u - x,
				dz = v - z,
				den = dx * dx + dz * dz,
				pad = path.width / 2 + 15;
			const start = Math.max(0, Math.floor((w + Math.min(x, u) - pad) / sx)),
				end = Math.min(nx, Math.ceil((w + Math.max(x, u) + pad) / sx));
			const first = Math.max(0, Math.floor((h + Math.min(z, v) - pad) / sz)),
				last = Math.min(nz, Math.ceil((h + Math.max(z, v) + pad) / sz));
			for (let iz = first; iz <= last; iz++)
				for (let ix = start; ix <= end; ix++) {
					const k = iz * stride + ix,
						px = ix * sx - w - x,
						pz = iz * sz - h - z;
					const t = clamp((px * dx + pz * dz) / den);
					const d =
						Math.sqrt((px - t * dx) ** 2 + (pz - t * dz) ** 2) - path.width / 2;
					if (d < dist[k]!) {
						dist[k] = d;
						trail[k] = path.kind === "trail" ? 1 : 0;
					}
				}
		}
	}
	const bankTop = (x: number, z: number) => {
		const offset = Math.abs(z - bz) - deck.long;
		return Math.abs(x - bx) < 3 && offset >= -1.1
			? deck.at(deck.long) * clamp(1 - (offset - 0.8) / 2)
			: 0;
	};
	for (let ix = 0; ix <= nx; ix++) {
		const x = ix * sx - w;
		for (let iz = 0; iz <= nz; iz++) {
			const z = iz * sz - h,
				i = iz * stride + ix;
			const edge = Math.min(w - Math.abs(x), h - Math.abs(z));
			const d = (margin[i] = dry(x, z));
			const plaza = Math.min(
				Math.max(Math.abs(x) - 15, Math.abs(z - 28) - 17),
				Math.max(Math.abs(x - landing) - 4.5, Math.abs(z - quay - 3) - 2.88),
			);
			dist[i] = Math.min(dist[i]!, plaza);
			const wild = smooth(0.82, 1.32, clearing(x, z));
			const hills =
				smooth(0, 9, distanceToView(x, z)) *
				rough(x, z) *
				mix(0.16, 1, wild) *
				smooth(1, 14, dist[i]!) *
				smooth(0, 14, edge) *
				smooth(1, 17, d);
			const rise = 1.49 * smooth(0.36, 0.7, -z / h) * smooth(0, 90, edge);
			const soil =
				d <= 0
					? level - Math.min(2, -d * 0.44)
					: mix(
							level,
							rise + hills,
							smooth(0, Math.min(4.6, 1.6 + Math.max(0, dist[i]!)), d),
						);
			const apron = bankTop(x, z);
			heights[i] = apron > 0 ? Math.max(soil, apron) : soil;
		}
	}
	// Same diagonal as the triangle indices. Bilinear interpolation would float over a steep bank.
	const sample = (a: Float32Array, x: number, z: number) => {
		const u = clamp((x + w) / sx, 0, nx),
			v = clamp((z + h) / sz, 0, nz);
		const j = Math.min(nx - 1, Math.floor(u)),
			k = Math.min(nz - 1, Math.floor(v));
		const i = k * stride + j,
			p = u - j,
			q = v - k;
		return p + q <= 1
			? a[i]! * (1 - p - q) + a[i + 1]! * p + a[i + stride]! * q
			: a[i + stride + 1]! * (p + q - 1) +
					a[i + stride]! * (1 - p) +
					a[i + 1]! * (1 - q);
	};
	const bedAt = (x: number, z: number) => sample(heights, x, z);
	const groundAt = (x: number, z: number) => {
		if (Math.abs(x - landing) <= 4.5 && z - quay >= -0.75 && z - quay <= 2.2)
			return 0.014;
		if (z > h) return roadHeight(x, z - h);
		if (Math.abs(x - bx) <= HALF + 1e-7 && Math.abs(z - bz) <= deck.long + 1e-7)
			return deck.at(z - bz);
		return Math.max(courtHeight(x, z) || -Infinity, bedAt(x, z));
	};
	const waterAt = (x: number, z: number) =>
		bedAt(x, z) < level ? level : -Infinity;
	const pathAt = (x: number, z: number) => sample(dist, x, z);
	const grid = { nx, nz, sx, sz, count, stride, dist, trail, heights, margin };
	return {
		w,
		h,
		bx,
		bz,
		west,
		east,
		grid,
		system,
		pins,
		lawn,
		radius,
		sight,
		clearing,
		bays,
		dry,
		bedAt,
		groundAt,
		waterAt,
		pathAt,
		crossingBridge,
		gate: { x: 0, z: h, turn: 0, width: 8, kerb: walk, crossing: 0 },
	};
}
export type Terrain = ReturnType<typeof terrain>;
