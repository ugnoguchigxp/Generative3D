import { type Field, heightAt, readAt } from "../field";
import { seeded } from "../limits";
import { mountain, mountainKinds } from "../mountain";
import { randomOf } from "../random";
import { noise2 } from "../value-noise";
import { understood, type Asked } from "../values";
import { clamp, mix, smooth } from "../vector";

const range = (means: string, usual: number, least: number, most: number) => ({
	means,
	usual,
	least,
	most,
});
const values = {
	kind: {
		means: "礁の型",
		usual: "barrier",
		of: ["barrier", "atoll", "lagoon"],
	},
	radius: range("長半径", 1400, 1040, 1400),
	aspect: range("短長比", 0.9, 0.72, 1),
	irregularity: range("輪郭の振幅", 0.12, 0, 0.12),
	reefWidth: range("礁原の幅", 144, 112, 208),
	lagoonDepth: range("礁湖の水深", 4, 2.5, 4.5),
	peak: range("主峰の高さ", 152, 60, 320),
	gap: range("山島と内側斜面の間隔", 160, 160, 320),
	passes: { ...range("水道の数", 2, 0, 3), whole: true },
	passWidth: range("水道の幅", 112, 96, 160),
	cayCover: range("砂州の割合", 0.13, 0, 0.55),
	cayHeight: range("砂州の高さ", 3, 2, 5),
} as const;
type Parameters = Asked<typeof values>;
export type Request = Partial<Parameters> & Pick<Parameters, "kind">;
export const lagoon = {
	kind: "lagoon",
	reefWidth: 176,
	lagoonDepth: 4,
	peak: 114,
	passes: 1,
	passWidth: 156,
	cayCover: 0,
} as const;
export const twins = { kind: "barrier" } as const;
export const atoll = {
	kind: "atoll",
	reefWidth: 176,
	lagoonDepth: 3,
	passWidth: 144,
	cayCover: 0.38,
} as const;
export const reefGrid = { cells: 512, metres: 4096 };
const { cells, metres } = reefGrid;
const turn = Math.PI * 2,
	step = metres / cells;
type Point = { x: number; z: number };
type Stage = Point & { width: number; depth: number; y: number };
export type Palm = Point & {
	y: number;
	size: number;
	yaw: number;
	lean: number;
	crown: number;
};
export type Group = ReturnType<typeof archipelago>;

function rim(p: Parameters, seed: number) {
	const random = randomOf(seed, 11);
	const terms = [2, 3, 5, 8].map((n, i) => ({
		n,
		phase: random() * turn,
		weight: [0.34, 0.32, 0.21, 0.13][i]!,
	}));
	const radius = (a: number) =>
		p.radius *
		(1 +
			p.irregularity *
				terms.reduce((s, t) => s + t.weight * Math.sin(a * t.n + t.phase), 0));
	const point = (a: number, r = radius(a)) => ({
		x: r * Math.cos(a),
		z: p.aspect * r * Math.sin(a),
	});
	const crest = Array.from({ length: 256 }, (_, i) => point((turn * i) / 256));
	// Exact signed distance to the polyline near the reef. Bucket by the bounding boxes of its edges.
	// The lagoon beach reaches 112 + 216 × 1.12 m inland, plus up to 38 m of shoreline variation.
	const reach = p.reefWidth + (p.kind === "lagoon" ? 408 : 320),
		bins = 16;
	const buckets = Array.from(
		{ length: bins * bins },
		() => [] as { a: Point; dx: number; dz: number; inv: number }[],
	);
	const bin = (x: number) =>
		clamp(Math.floor((x / metres + 0.5) * bins), 0, bins - 1);
	for (const [i, a] of crest.entries()) {
		const b = crest[(i + 1) % crest.length]!,
			dx = b.x - a.x,
			dz = b.z - a.z;
		const edge = { a, dx, dz, inv: 1 / (dx * dx + dz * dz) };
		for (
			let j = bin(Math.min(a.z, b.z) - reach);
			j <= bin(Math.max(a.z, b.z) + reach);
			j++
		)
			for (
				let k = bin(Math.min(a.x, b.x) - reach);
				k <= bin(Math.max(a.x, b.x) + reach);
				k++
			)
				buckets[j * bins + k]!.push(edge);
	}
	function distance(x: number, z: number, a: number) {
		let best = reach * reach;
		for (const e of buckets[bin(z) * bins + bin(x)]!) {
			const u = x - e.a.x,
				v = z - e.a.z,
				t = clamp((u * e.dx + v * e.dz) * e.inv);
			best = Math.min(best, (u - t * e.dx) ** 2 + (v - t * e.dz) ** 2);
		}
		return (Math.hypot(x, z / p.aspect) < radius(a) ? -1 : 1) * Math.sqrt(best);
	}
	const cuts = Array.from({ length: p.passes }, (_, i) => {
		// Keep the working shore at +z clear even with three channels.
		const start = p.kind === "lagoon" ? 2.31 : p.passes === 3 ? -1.49 : -0.61;
		const a =
			start +
			((i + (p.kind === "lagoon" ? 0.023 : 0.18) * (random() - 0.5)) * turn) /
				p.passes;
		const c = point(a),
			r = Math.hypot(c.x, c.z);
		return {
			x: c.x / r,
			z: c.z / r,
			from: r - p.reefWidth - (p.kind === "lagoon" ? 402 : 78),
			to: r + 240,
			width: p.passWidth,
			bend: random() > 0.5 ? 1 : -1,
		};
	});
	function channel(x: number, z: number) {
		let mask = 0;
		for (const c of cuts) {
			const l = x * c.x + z * c.z,
				lateral = z * c.x - x * c.z;
			if (l < c.from - 148 || l > c.to + 130 || Math.abs(lateral) > 252)
				continue;
			const t = clamp((l - c.from) / (c.to - c.from)),
				swing = channelBend(c, t);
			const rough = noise2(x / 54, z / 54, seed + 18) - 0.5;
			const across = Math.abs(lateral - swing);
			const w =
				c.width * (0.5 + 0.28 * Math.sin(t * 5 + 0.4) ** 2 + 0.24 * rough);
			const shoulder = 58 + 82 * smooth(0, 1, 1 - t) + 48 * rough;
			const distance = Math.hypot(
				across,
				Math.max(0, c.from - l, l - c.to) * 1.4,
			);
			mask = Math.max(mask, 1 - smooth(w, w + shoulder, distance));
		}
		return mask;
	}
	return { crest, point, distance, cuts, channel };
}

export function channelBend(c: { bend: number }, t: number) {
	return c.bend * (44 * Math.sin(t * 5.5) + 13 * Math.sin(t * 11));
}

function depth(d: number, w: number, lagoon: number) {
	if (d < -w) return mix(lagoon, 1.8, smooth(-w - 80, -w, d));
	if (d < -0.25 * w) return mix(1.8, 1.3, smooth(-w, -0.25 * w, d));
	if (d < 0) return mix(1.3, 0.6, smooth(-0.25 * w, 0, d));
	if (d < 48) return mix(0.6, 5, smooth(0, 48, d));
	return mix(5, 12, smooth(48, 240, d));
}

function peaks(p: Parameters, seed: number) {
	if (p.kind !== "barrier") return [];
	const r =
		(p.radius * p.aspect * (1 - p.irregularity) -
			p.reefWidth -
			80 -
			p.gap -
			64) /
		2;
	if (r < 300 || p.peak > 0.6 * r)
		throw new RangeError(
			"peak must fit within 0.6 times the island radius, radius must leave 300 m per island",
		);
	return [-1, 1].map((side, i) => {
		const random = randomOf(seed, 12, i);
		const hill = mountain(
			i === 0 ? mountainKinds.gullied : mountainKinds.old,
			Math.floor(random() * 1e6),
		);
		const factor = i === 0 ? 1 : 0.55 + random() * 0.3;
		const angle = random() * turn;
		return {
			x: side * (r + 64),
			z: 0,
			r,
			hill,
			peak: p.peak * factor,
			c: Math.cos(angle),
			s: Math.sin(angle),
		};
	});
}

/** A reef and its islands in a 4096 m square. Heights in metres above sea level, +y up. */
export function archipelago(request: Request, seed: number) {
	seeded(seed);
	if (!request?.kind) throw new RangeError("kind is required");
	if (
		request.kind === "atoll" &&
		(request.peak !== undefined || request.gap !== undefined)
	)
		throw new RangeError("the low atoll has neither a peak nor a gap");
	if (request.passes === 0 && request.passWidth !== undefined)
		throw new RangeError("passWidth requires at least one pass");
	if (
		request.kind !== "lagoon" &&
		request.cayCover === 0 &&
		request.cayHeight !== undefined
	)
		throw new RangeError("cayHeight requires cays");
	if (
		request.kind === "lagoon" &&
		(request.gap !== undefined ||
			(request.cayCover !== undefined && request.cayCover !== 0) ||
			(request.passes !== undefined && request.passes !== 1))
	)
		throw new RangeError(
			"lagoon has a continuous shore with one pass, no gap or cays",
		);
	const p = understood(values, {
		...(request.kind === "atoll"
			? atoll
			: request.kind === "lagoon"
				? lagoon
				: twins),
		...request,
	});
	if (p.kind === "atoll" && p.cayCover < 0.16)
		throw new RangeError(
			"cayCover must be at least 0.16 for the stage on the atoll",
		);
	const w = p.reefWidth,
		reef = rim(p, seed),
		mountains = peaks(p, seed);
	const stages: Stage[] = (
		mountains.length
			? mountains.map((m) => ({ x: m.x, z: m.r * 0.61 }))
			: [
					{
						x: 0,
						z:
							reef.point(Math.PI / 2).z -
							(p.kind === "lagoon" ? w + 241 : w * 0.57),
					},
				]
	).map((centre) => ({
		...centre,
		width: 160,
		depth: 80,
		y: p.cayHeight * 0.9,
	}));
	const bed: Field = { cells, metres, height: new Float32Array(cells * cells) };
	const breaker = new Uint8Array(cells * cells),
		shelter = new Uint8Array(cells * cells);
	const random = randomOf(seed, 13);
	const coves = [1.57, 2.65, 3.65, 4.29, 4.64, 5.46, 0.56, 0.98].map(
		(a, i) => ({
			a: i === 0 ? a : a + 0.19 * (random() - 0.5),
			half:
				Math.PI *
				p.cayCover *
				[0.32, 0.1, 0.14, 0.07, 0.13, 0.1, 0.095, 0.045][i]!,
			width: i === 0 && p.kind === "atoll" ? 1.6 : 0.48 + 0.54 * random(),
			big: i === 0 && p.kind === "atoll",
		}),
	);
	const position = (k: number) => ({
		x: ((k % cells) + 0.5) * step - metres / 2,
		z: (Math.floor(k / cells) + 0.5) * step - metres / 2,
	});
	const peaksFound = mountains.map(() => ({ x: 0, z: 0, y: 0 }));
	const relief = new Float32Array(cells * cells);
	for (let k = 0; k < bed.height.length; k++) {
		const { x, z } = position(k),
			a = Math.atan2(z / p.aspect, x),
			radial = reef.distance(x, z, a),
			pass = reef.channel(x, z);
		const edge =
			(noise2(x / 98, z / 98, seed) - 0.5) * 0.22 +
			(noise2(x / 32, z / 32, seed + 1) - 0.5) * 0.09 +
			(noise2(x / 13, z / 13, seed + 2) - 0.5) * 0.04;
		const reach = noise2(x / 232, z / 232, seed + 77) - 0.5;
		const d =
			radial +
			(edge * 105 + reach * 33) * (1 - smooth(70, 215, Math.abs(radial)));
		const shelf = w * (0.94 + 0.23 * reach + 0.55 * edge);
		let h = -depth(d, shelf, p.lagoonDepth);
		// Scattered submerged spurs and banks at the edge of the shelf.
		h +=
			smooth(-shelf - 80, -shelf + 24, d) *
			(1 - smooth(10, 108, d)) *
			(edge * 1.8 + reach * 0.39);
		if (p.kind === "lagoon") {
			// The seaward ridge falls to a wide beach facing the lagoon. Leave a low saddle on the approach.
			const across = (-d - w - 112 + reach * 76) / 216;
			const beach = 1 - smooth(0.67, 1.12, Math.abs(across));
			const flank = 1 - smooth(0.08, 0.79, Math.abs(across + 0.16));
			const high = 0.15 + 0.85 * smooth(0.13, 0.85, Math.abs(Math.cos(a)));
			const ridge = clamp(
				0.69 +
					0.34 * reach +
					0.98 * edge +
					0.18 * Math.cos(5 * a) +
					0.11 * Math.sin(9 * a),
			);
			h = mix(
				h,
				p.cayHeight + flank * high * ridge * (p.peak - p.cayHeight),
				beach,
			);
		}
		if (d > -2.4 * w && d < 160 && p.cayCover > 0) {
			for (const c of coves) {
				const delta = Math.abs(
					Math.atan2(Math.sin(a - c.a), Math.cos(a - c.a)),
				);
				const t = delta / c.half;
				if (t > 1.45) continue;
				const offset =
					(c.big ? 0.57 : 0.38) + 0.19 * t * t + 0.12 * Math.sin(a * 19);
				const v = (radial / w + offset) / (c.width * (1 + 0.43 * reach));
				const r = Math.hypot(t, v / (v > 0 ? 0.43 : 0.76)) + edge * 1.25;
				const top = p.cayHeight * (0.98 + edge * 0.14);
				h = mix(
					h,
					top,
					(1 - smooth(0.43, 1.07, r)) *
						(1 - smooth(1, 1.43, t)) *
						(1 - smooth(0, 0.08, pass)),
				);
			}
		}
		for (const [i, m] of mountains.entries()) {
			const u = (x - m.x) / m.r,
				v = (z - m.z) / m.r;
			if (Math.hypot(u, v) >= 1) continue;
			const shore =
				Math.hypot(u, v) +
				edge * 0.94 +
				0.06 * Math.cos(5 * Math.atan2(v, u) + i);
			h = Math.max(
				h,
				mix(-p.lagoonDepth, 3.4 + edge * 3, 1 - smooth(0.63, 1, shore)),
			);
			const j = v + 0.14;
			const hill =
				readAt(
					m.hill.height,
					m.hill.cells,
					0.5 + 0.55 * (m.c * u - m.s * j),
					0.5 + 0.55 * (m.s * u + m.c * j),
				) *
				(1 - smooth(0.46, 0.82, Math.hypot(u, j)));
			relief[k] = hill;
			if (hill > peaksFound[i]!.y) peaksFound[i] = { x, z, y: hill };
		}
		for (const s of stages) {
			const l = Math.hypot(
				Math.max(0, Math.abs(x - s.x) - s.width / 2),
				Math.max(0, Math.abs(z - s.z) - s.depth / 2),
			);
			const flat = 1 - smooth(12, 66 + 34 * reach + 40 * edge, l);
			h = mix(h, s.y, flat);
			relief[k]! *= 1 - flat;
		}
		bed.height[k] = mix(h, Math.min(h, -7), pass);
		const breaks = clamp(0.52 + reach * 1.25 + edge * 2.1);
		breaker[k] = Math.round(
			255 *
				smooth(-0.28 * w, 0, d) *
				(1 - smooth(0, 26, d)) *
				breaks *
				(1 - pass),
		);
		shelter[k] = Math.round(255 * (1 - smooth(-w, 0, d)) * (1 - pass));
	}
	for (const [i, m] of mountains.entries()) {
		const top = peaksFound[i]!;
		const factor = 1 / top.y;
		for (let k = 0; k < relief.length; k++) {
			if (!relief[k] || position(k).x < 0 !== m.x < 0) continue;
			bed.height[k] = mix(bed.height[k]!, m.peak, relief[k]! * factor);
		}
		top.y = m.peak;
	}
	if (p.kind === "lagoon") {
		const k = bed.height.reduce(
			(best, h, i) => (h > bed.height[best]! ? i : best),
			0,
		);
		const top = bed.height[k]!;
		for (let i = 0; i < bed.height.length; i++)
			if (bed.height[i]! > p.cayHeight)
				bed.height[i] = mix(
					p.cayHeight,
					p.peak,
					(bed.height[i]! - p.cayHeight) / (top - p.cayHeight),
				);
		peaksFound.push({ ...position(k), y: p.peak });
	}
	const palms = groves(bed, stages, seed);
	return {
		bed,
		reef: breaker,
		shelter,
		stages,
		palms,
		peaks: peaksFound,
		crest: reef.crest,
		passes: reef.cuts,
		settings: p,
	};
}

// Leave a sight line from the playing area through the trees to the lagoon on the atoll.
export function approach(stages: Stage[], x: number, z: number, brush = false) {
	if (stages.length !== 1) return false;
	const stage = stages[0]!;
	const along = stage.z - stage.depth / 2 - z;
	const centre = stage.x + 42 - 0.19 * along;
	return (
		along > 0 &&
		along < 195 &&
		Math.abs(x - centre) < (brush ? 15 + 0.31 * along : 8 + 0.211 * along)
	);
}
function groves(bed: Field, stages: Stage[], seed: number) {
	const palms: Palm[] = [],
		random = randomOf(seed, 14);
	// A jittered grid with gaps for groves and paths. Leave room for a leaning crown outside the playing area.
	for (let i = -160; i < 160; i++)
		for (let j = -160; j < 160; j++) {
			const x = (i + 0.14 + 0.72 * random()) * 10,
				z = (j + 0.14 + 0.72 * random()) * 10;
			const y = heightAt(bed, x, z);
			if (y < 1.55 || y > 18) continue;
			if (approach(stages, x, z)) continue;
			const space = Math.min(
				...stages.map((s) =>
					Math.hypot(
						Math.max(0, Math.abs(x - s.x) - s.width / 2),
						Math.max(0, Math.abs(z - s.z) - s.depth / 2),
					),
				),
			);
			if (space < 12) continue;
			const density =
				0.61 * noise2(x / 56, z / 56, seed + 40) +
				0.39 * noise2(x / 19, z / 19, seed + 8);
			if (density < 0.34 + 0.18 * random() - 0.045 * Math.exp(-space / 20))
				continue;
			if (
				Math.abs(heightAt(bed, x + 2, z) - heightAt(bed, x - 2, z)) > 1 ||
				Math.abs(heightAt(bed, x, z + 2) - heightAt(bed, x, z - 2)) > 1
			)
				continue;
			palms.push({
				x,
				y,
				z,
				size: 8 + random() * 10,
				yaw: turn * random(),
				lean: 0.05 + random() * 0.22,
				crown: 0.8 + 0.4 * random(),
			});
		}
	return palms;
}
