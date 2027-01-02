import { BufferGeometry, Float32BufferAttribute } from "three";
import type { Fountain } from "../algorithms/fountain";
import {
	flowWidth,
	pointOn,
	room,
	tau,
	polar,
} from "../algorithms/fountain/water";
import { add, cross, mix, sub, unit, type V } from "../algorithms/vector";
import { randomOf } from "../algorithms/random";
const floats = (a: number[], n = 3) => new Float32BufferAttribute(a, n);
export function levels(plan: Fountain) {
	const vertices: number[] = [],
		faces: number[] = [];
	for (const p of plan.pools) {
		if (p.floor) continue;
		const start = vertices.length / 3;
		const n = 192;
		vertices.push(...p.at);
		for (let i = 0; i < n; i++) {
			vertices.push(...pointOn(p, (i * tau) / n));
			faces.push(start, start + i + 1, start + ((i + 1) % n) + 1);
		}
	}
	const g = new BufferGeometry().setAttribute("position", floats(vertices));
	g.setIndex(faces);
	return g;
}
export function running(plan: Fountain) {
	const vertices: number[] = [],
		faces: number[] = [],
		times: number[] = [],
		shapes: number[] = [];
	for (const f of plan.streams) {
		const tube = f.kind === "jet" || f.kind === "plume";
		const plume = f.kind === "plume";
		const curtain =
			f.kind === "spill" &&
			(plan.values.style === "steps" || plan.values.style === "trevi");
		const start = vertices.length / 3;
		const n = tube ? 8 : 2,
			steps = f.samples ? f.samples.length - 1 : plume ? 56 : tube ? 32 : 14;
		const delta = sub(f.to, f.from);
		const side = tube ? unit([delta[2], 0, -delta[0]]) : f.side;
		for (let i = 0; i <= steps; i++) {
			const t = f.samples?.[i] ?? i / steps,
				p = f.path(t);
			const axis = tube
				? unit(
						cross(
							side,
							sub(
								f.path(Math.min(1, t + 0.001)),
								f.path(Math.max(0, t - 0.001)),
							),
						),
					)
				: f.side;
			let width = flowWidth(f, t);
			if (f.kind === "film")
				width = (tau * Math.hypot(p[0], p[2])) / plan.streams.length;
			for (let j = 0; j < n; j++) {
				const a = (tau * j) / n;
				const offset = tube
					? add(
							add(p, side, 0.5 * width * Math.cos(a)),
							axis,
							0.5 * width * Math.sin(a),
						)
					: add(p, side, (j - 0.5) * width * 1.006);
				vertices.push(...offset);
				times.push(
					t * f.seconds,
					t,
					f.kind === "film"
						? f.phase + (j - 0.5) / plan.streams.length
						: f.phase,
					plume ? 2 : tube ? 1 : f.kind === "film" ? -1 : curtain ? -2 : 0,
				);
				const wave = plume ? width * t * (1 - t) : 0;
				shapes.push(
					tube ? p[1] - mix(f.from[1], f.to[1], t) : 0,
					side[0] * wave,
					side[2] * wave,
				);
				if (i && (tube || j === 0)) {
					const u = start + (i - 1) * n + j,
						v = start + (i - 1) * n + ((j + 1) % n);
					faces.push(u, v, u + n, u + n, v, v + n);
				}
			}
		}
	}
	const g = new BufferGeometry()
		.setAttribute("position", floats(vertices))
		.setAttribute("aTime", floats(times, 4))
		.setAttribute("aShape", floats(shapes));
	g.setIndex(faces);
	g.computeVertexNormals();
	return g;
}
export function spray(plan: Fountain) {
	const vertices: number[] = [],
		faces: number[] = [],
		uv: number[] = [],
		life: number[] = [],
		waves: number[] = [],
		heights: number[] = [];
	const random = randomOf(plan.seed, 752);
	for (const f of plan.streams) {
		const plume = f.kind === "plume";
		const reach = Math.max(
			0.042,
			Math.min(f.width * (plume ? 7 : 6) + 0.06, Math.sqrt(f.rate) * 3 + 0.18),
		);
		function sheet(p: V, r: number, kind: number, age: number, dx = 0, dz = 0) {
			const first = vertices.length / 3;
			const offset = random(),
				speed =
					kind === 0 ? 1.37 : kind === 2 ? 0.21 : Math.sqrt(9.81 / (8 * r));
			for (const [a, b] of [
				[-1, -1],
				[1, -1],
				[1, 1],
				[-1, 1],
			] as const) {
				vertices.push(...p);
				uv.push(a, b);
				life.push(offset, speed, dx, dz);
				heights.push(
					kind > 0 && age < f.seconds
						? p[1] - mix(f.from[1], f.to[1], age / f.seconds)
						: 0,
				);
				waves.push(age, f.phase, r, kind);
			}
			faces.push(first, first + 1, first + 2, first, first + 2, first + 3);
		}
		const r = Math.min(reach, room(f.into, f.to) * 0.96);
		const centre = add(f.to, [0, 0.006, 0]);
		if (r > 0.008) sheet(centre, r, 0, f.seconds);
		const n = plume ? 42 : f.kind === "jet" ? 18 : 5;
		for (let j = 0; j < n; j++) {
			const [x, , z] = polar(r * (0.36 + 0.64 * random()), 0, tau * random());
			const h =
				Math.min(0.6 * reach, Math.sqrt(f.rate) * 2 + 0.059) *
				(0.19 + 0.81 * random());
			sheet(centre, h, 1, f.seconds, x, z);
		}
		if (plume) {
			// Droplets separate from the core at the crest. Wind is already in the path.
			const count = plan.values.style === "geneva" ? 1900 : 72;
			for (let j = 0; j < count; j++) {
				const t = 0.19 + 0.81 * random();
				const radius = f.width * (0.5 + t * 6);
				const spread = polar(radius * random(), 0, tau * random());
				const p = add(f.path(t), spread);
				const mist = j % 3 === 0;
				sheet(
					p,
					mist ? radius * 0.78 : 0.154 * radius,
					mist ? 2 : 1,
					f.seconds * t,
					spread[0],
					spread[2],
				);
			}
		}
	}
	const g = new BufferGeometry()
		.setAttribute("position", floats(vertices))
		.setAttribute("uv", floats(uv, 2))
		.setAttribute("aLife", floats(life, 4))
		.setAttribute("aWave", floats(waves, 4))
		.setAttribute("aRise", floats(heights, 1));
	g.setIndex(faces);
	return g;
}
