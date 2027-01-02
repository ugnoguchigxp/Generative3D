import { G } from "./flow";

/** Metres a second that nothing falls faster than, for the air: heavy lumps of water, and spray. */
export const [HEAVY, LIGHT] = [42, 15] as const;

/** How long something takes to fall `down` metres, `first` metres a second fast to begin with, and never faster than `most`. */
export function timeFor(down: number, most: number, first = 0) {
	const before = (most / G) * Math.atanh(Math.min(0.9999, first / most));
	const x = Math.exp((G * down) / most ** 2) * Math.cosh((G * before) / most);
	return (most / G) * Math.acosh(Math.max(1, x)) - before;
}
/** How far it has fallen by then, and how fast it goes. */
export function fallen(t: number, most: number, first = 0) {
	const before = (most / G) * Math.atanh(Math.min(0.9999, first / most));
	const a = (G * (t + before)) / most;
	return {
		down:
			(most ** 2 / G) *
			(Math.log(Math.cosh(a)) - Math.log(Math.cosh((G * before) / most))),
		fast: most * Math.tanh(a),
	};
}

/** The face that the water comes down, from the side: corners from the lip down to the pool, each so far out and so high. */
export type Face = readonly (readonly [out: number, y: number])[];
/** Where the water is `t` seconds after it has left the lip. */
export type Sample = {
	t: number;
	/** The same for spray, which is slower. */
	light: number;
	out: number;
	y: number;
	/** How fast it goes, out and down. */
	fast: readonly [out: number, down: number];
	/** How far it has broken up: 0 whole, 1 to pieces, more after it has struck rock. */
	broken: number;
	/** 1 where it runs down over rock, 0 in the air. */
	touch: number;
};
/** Seconds from one place that is looked at to the next. */
const STEP = 0.02;
/** Of its speed the water keeps so much when it strikes rock, and so much of what goes along that already. */
const [KEEPS, SLIDES] = [0.35, 0.85] as const;
/** On a step it gathers, and leaves that no faster than this for all that it has fallen. */
const GATHERS = 3.5;
/** It stays on rock that falls away under it by no more than this, as an angle. */
const HOLDS_ON = 0.3;

/** How much rough rock holds back what runs down it (Darcy and Weisbach's number for it): the thinner that is, the slower it goes. */
const ROUGH = 0.1;

/** The way of the water down a face: through the air, and where it strikes a step along that and off its edge again. `q`: how much comes over a metre in a second. */
export function drop(
	face: Face,
	{ fast, holds, q = 1 }: { fast: number; holds: number; q?: number },
): Sample[] {
	const way: Sample[] = [];
	let [t, light, broken] = [0, 0, 0];
	let [out, y] = face[0]!;
	let [vx, vy] = [fast, 0];
	/** The corner that it has gone off. */
	let corner = 0;
	let touch = 0;
	const put = () =>
		way.push({ t, light, out, y, fast: [vx, vy], broken, touch });
	const upAt = (x: number, from: number) => {
		for (let k = from; k + 1 < face.length; k++) {
			const [a, b] = [face[k]!, face[k + 1]!];
			if (x < b[0] || (k + 2 === face.length && x <= b[0]))
				return {
					y: a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1e-9),
					k,
				};
		}
		return { y: 0, k: face.length - 1 };
	};
	put();
	while (y > 0 && t < 120) {
		// Through the air.
		const [x0, y0, t0, light0, broken0, first] = [out, y, t, light, broken, vy];
		let hit = corner;
		for (let s = STEP; ; s += STEP) {
			const { down, fast: now } = fallen(s, HEAVY, first);
			[out, y, vy] = [x0 + vx * s, y0 - down, now];
			const under = upAt(out, corner);
			const floor = Math.max(0, under.y);
			t = t0 + s;
			if (y <= floor) {
				// (Back to where it was that high.)
				const before = fallen(s - STEP, HEAVY, first).down;
				const share = (y0 - before - floor) / (down - before || 1);
				const own = Math.min(1, Math.max(0, share));
				t = t0 + s - STEP * (1 - own);
				out = x0 + vx * (t - t0);
				y = floor;
			}
			light = light0 + timeFor(y0 - y, LIGHT, Math.min(first, LIGHT * 0.99));
			broken = broken0 + (y0 - y) / holds;
			put();
			if (y <= floor) {
				hit = under.k;
				break;
			}
		}
		if (y <= 0) break;
		// It strikes, and runs on along the rock until that falls away under it.
		let k = hit;
		let speed = 0;
		for (; k + 1 < face.length; k++) {
			const [a, b] = [face[k]!, face[k + 1]!];
			const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
			if (long < 1e-9) continue;
			const [cos, sin] = [(b[0] - a[0]) / long, (a[1] - b[1]) / long];
			if (!speed) {
				// (The harder the more square to the rock it comes.)
				broken =
					Math.max(broken, 1) +
					0.6 * Math.min(1, Math.max(0, (vy * cos - vx * sin) / 6));
				speed = Math.max(
					Math.min(GATHERS, Math.hypot(vx, vy) * KEEPS),
					(vx * cos + vy * sin) * SLIDES,
				);
				touch = 1;
			}
			// Much steeper than what it runs on: it goes off into the air.
			else if (Math.atan2(sin, cos) - Math.atan2(vy, vx) > HOLDS_ON) break;
			const most = 1 + Math.cbrt((8 * G * Math.max(q, 0.02) * sin) / ROUGH);
			let left = Math.hypot(b[0] - out, b[1] - y);
			while (left > 1e-6) {
				speed += G * sin * STEP;
				speed += (Math.min(speed, most) - speed) * 0.12;
				speed = Math.max(speed, 0.9);
				const gone = Math.min(left, speed * STEP);
				left -= gone;
				out += cos * gone;
				y -= sin * gone;
				t += gone / speed;
				light += gone / speed;
				[vx, vy] = [cos * speed, sin * speed];
				put();
			}
			[out, y] = b;
			if (y <= 1e-6) y = 0;
		}
		corner = k;
		touch = 0;
		if (k + 1 >= face.length) break;
	}
	return way;
}

/** The same way as so many places on it, as far from each other in time: so the pattern on the water, which goes by time, is bent the least. */
export function evenly(way: readonly Sample[], many: number): Sample[] {
	const long = way.at(-1)!.t;
	let k = 0;
	return Array.from({ length: many + 1 }, (_, i) => {
		const t = (long * i) / many;
		while (k + 2 < way.length && way[k + 1]!.t < t) k++;
		const [a, b] = [way[k]!, way[Math.min(way.length - 1, k + 1)]!];
		const s = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t || 1)));
		const mix = (p: number, q: number) => p + (q - p) * s;
		return {
			t,
			light: mix(a.light, b.light),
			out: mix(a.out, b.out),
			y: mix(a.y, b.y),
			fast: [mix(a.fast[0], b.fast[0]), mix(a.fast[1], b.fast[1])],
			broken: mix(a.broken, b.broken),
			touch: mix(a.touch, b.touch),
		};
	});
}
