import { clamp } from "./vector";

export const gravity = 9.81;
export const lipTransit = 0.094;
export const rimSamples = 96;
const tick = 1 / 120;
const flowTime = 3.6;
const tau = 2 * Math.PI;

export type Rim = {
	x: number;
	z: number;
	nx: number;
	nz: number;
	y: number;
	lip: number;
	canSpill: boolean;
};

export type Vessel = {
	rim: readonly Rim[];
	area: number;
	initial: number;
	/** Displacement expressed as a height in the vessel, before any water escapes. */
	displacement(t: number): number;
	wave(x: number, z: number, t: number): number;
	/** The diagram shows the receding amount after withdrawal on its original, enlarged scale. */
	recede?(t: number): number;
};

const ease = (from: number, to: number, t: number) => {
	const u = clamp((t - from) / (to - from));
	return u * u * (3 - 2 * u);
};

const bell = (x: number) => Math.exp(-x * x);

/** The entry makes a moving ring and drives a damped slosh. Both are evaluated at the rim too. */
export const bath: Vessel = {
	rim: Array.from({ length: rimSamples }, (_, index) => {
		const a = (index * tau) / rimSamples;
		const nx = Math.cos(a);
		const nz = Math.sin(a);
		return {
			x: nx * 0.488,
			z: nz * 0.488,
			nx,
			nz,
			y: 0.67 + 0.003 * Math.sin(3 * a + 0.8) + 0.002 * Math.sin(8 * a + 0.5),
			lip: 0.081,
			canSpill: true,
		};
	}),
	area: Math.PI * 0.488 ** 2,
	initial: 0.643,
	displacement: (t) => 0.028 * ease(0, 0.45, t) - 0.031 * ease(1.55, 2.85, t),
	wave(x, z, t) {
		const r = Math.hypot(x + 0.16, z - 0.13);
		const lag = t - r / 1.65;
		const ring =
			0.024 * bell((lag - 0.145) / 0.119) -
			0.01 * bell((lag - 0.3) / 0.11) +
			0.011 * bell((lag - 0.53) / 0.14);
		const energy =
			ease(0.22, 0.42, t) * Math.exp(-0.95 * Math.max(0, t - 0.36));
		const bounce =
			0.064 *
				(x * Math.sin(5.4 * (t - 0.51)) + z * Math.cos(3.35 * (t - 0.39))) +
			0.035 * (x * x - z * z) * Math.sin(9 * t);
		return ring + bounce * energy;
	},
};

export function fallingWater(p: Rim, head: number, travel: number) {
	const crest = clamp(travel / lipTransit);
	const free = Math.max(0, travel - lipTransit);
	const outward = Math.sqrt(2 * gravity * head) * 0.19;
	return {
		d: p.lip * crest + outward * free,
		y: p.y + head * (1 - 0.79 * crest) - 0.5 * gravity * free ** 2,
	};
}

/** The sectional drawing has four sides. Its exposed front is a cut in the model, not a spillway. */
function cutRim(): Rim[] {
	const x = 0.518;
	const z = 0.171;
	const walls = [
		{
			from: [-x, -z],
			to: [x, -z],
			nx: 0,
			nz: -1,
			count: 34,
			lip: 0.036,
			pours: true,
		},
		{
			from: [x, -z],
			to: [x, z],
			nx: 1,
			nz: 0,
			count: 14,
			lip: 0.098,
			pours: true,
		},
		{
			from: [x, z],
			to: [-x, z],
			nx: 0,
			nz: 1,
			count: 34,
			lip: 0,
			pours: false,
		},
		{
			from: [-x, z],
			to: [-x, -z],
			nx: -1,
			nz: 0,
			count: 14,
			lip: 0.098,
			pours: true,
		},
	];
	return walls.flatMap(({ from, to, nx, nz, count, lip, pours }) =>
		Array.from({ length: count }, (_, i) => {
			const u = i / count;
			return {
				x: from[0]! + (to[0]! - from[0]!) * u,
				z: from[1]! + (to[1]! - from[1]!) * u,
				y: 0.974,
				nx,
				nz,
				lip,
				canSpill: pours && i > 0,
			};
		}),
	);
}

const sectionRim = cutRim();

export function sectionWater(
	enter: number,
	submerged: number,
	recede: NonNullable<Vessel["recede"]>,
): Vessel {
	return {
		rim: sectionRim,
		area: 1.036 * 0.342,
		initial: 0.966,
		displacement: (t) =>
			0.022 * ease(enter, submerged, t) -
			0.022 * ease(submerged, submerged + 0.42, t),
		recede,
		wave(x, z, t) {
			const since = t - enter;
			const r = Math.hypot(x + 0.13, z - 0.02);
			const lag = since - r / 2.1;
			const energy = ease(0.16, 0.26, since) * (1 - ease(0.59, 1.06, since));
			const outgoing = 0.026 * bell((lag - 0.125) / 0.096);
			const returned =
				(0.039 * x * Math.sin(12 * (since - 0.31)) -
					0.017 * z * Math.sin(19 * since)) *
				energy;
			return outgoing + returned;
		},
	};
}

/** Weir discharge from a sampled rim. Precompute the loss once so random access is identical to playback. */
export function solveWater(vessel: Vessel) {
	const { rim, initial, displacement, wave, recede } = vessel;
	const frames = Math.round(flowTime / tick);
	const levels = new Float32Array(frames + 1);
	const runoff = new Float32Array((frames + 1) * rim.length);
	const widths = rim.map(({ x, z }, i) => {
		const next = rim[(i + 1) % rim.length]!;
		return Math.hypot(next.x - x, next.z - z);
	});
	let lost = 0;
	for (let frame = 0; frame <= frames; frame++) {
		const t = frame * tick;
		levels[frame] = initial + displacement(t) - lost / vessel.area;
		for (let i = 0; i < rim.length; i++) {
			const p = rim[i]!;
			const head = p.canSpill
				? Math.max(0, levels[frame]! + wave(p.x, p.z, t) - p.y)
				: 0;
			// Volume over this short span in one step; the velocity at the crest is proportional to sqrt(head).
			const escaped =
				0.58 * Math.sqrt(2 * gravity) * head ** 1.5 * widths[i]! * tick;
			lost += escaped;
			runoff[frame * rim.length + i] =
				(frame ? runoff[(frame - 1) * rim.length + i]! : 0) + escaped;
		}
	}
	const sample = (
		t: number,
		values: Float32Array,
		column: number,
		stride: number,
	) => {
		const frame = clamp(t / tick, 0, frames);
		const i = Math.min(Math.floor(frame), frames - 1);
		const a = values[i * stride + column]!;
		const b = values[(i + 1) * stride + column]!;
		return a + (b - a) * (frame - i);
	};
	let last = Number.NaN;
	let cached = initial;
	const mean = (t: number) => {
		if (t === last) return cached;
		last = t;
		const height = sample(t, levels, 0, 1);
		cached = recede
			? (height - initial) * (1 - ease(1.32, 1.85, t)) + recede(t)
			: height;
		return cached;
	};
	return {
		height(x: number, z: number, t: number) {
			return mean(t) + (t > 0 && t < flowTime ? wave(x, z, t) : 0);
		},
		head(i: number, t: number) {
			const p = rim[i]!;
			return p.canSpill && t > 0 && t < flowTime
				? Math.max(0, mean(t) + wave(p.x, p.z, t) - p.y)
				: 0;
		},
		wet(i: number, t: number) {
			return sample(t, runoff, i, rim.length);
		},
	};
}
