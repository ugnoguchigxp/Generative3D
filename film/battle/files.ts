/** A file has its own pace, depth and fight. The same opponent always answers a push on the same clock. */
import { randomOf } from "../../src/algorithms/random";
import { smooth } from "../../src/algorithms/vector";
import { moved, pulse, type Formation } from "./drill";

export function rankFile(g: Formation, i: number, seed: number) {
	const row = Math.floor(i / g.columns),
		file = i % g.columns;
	const random = randomOf(seed, 73, i, g.facing);
	// Within a file they follow the runner in front. Neighbouring files can peel off independently.
	const lane = randomOf(seed, 183, file, g.facing);
	const spread = g.disorder ?? 0.55,
		mounted = !!g.mount;
	const settle = (random() - 0.5) * spread;
	const stagger = (random() - 0.5) * spread;
	const phase = random();
	const passing = g.breakAt !== undefined;
	const drifting =
		passing ||
		mounted ||
		(!g.press && !!g.move?.some((k) => Math.abs(k[1]) > 6));
	const lag =
		spread *
		(drifting
			? lane() * 0.54 + random() * 0.062
			: row * 0.04 + random() * 0.35);
	const start = g.breakAt ?? 0;
	const flee = passing
		? spread * (lane() * 0.59 + 0.19 * Math.sin(file * 0.95) + random() * 0.04)
		: 0;
	const angle = (random() - 0.5) * 0.38 * spread;
	const fan = spread * (passing ? -0.13 * file : mounted ? -0.06 * file : 0);
	const drift =
		spread *
		((lane() - 0.5) * (drifting ? 0.28 : 0.18) + (random() - 0.5) * 0.083);
	const depth =
		spread *
		((lane() - 0.5) *
			(passing ? 3.28 : mounted ? 1.74 : drifting ? 1.4 : 0.72) +
			(random() - 0.5) * 0.24);
	const cycle = randomOf(seed, 151, file, row);
	const period = 1.58 + cycle() * 1.02,
		offset = cycle() * 1.53;
	const first = cycle() > 0.5 ? 1 : -1;
	const swap = period * (0.34 + 0.24 * cycle());
	const width = g.spacing ?? (mounted ? 1.8 : 0.95),
		gap = g.gap ?? (mounted ? 3.8 : 1.34);
	// Only a run into a press carries through the first waypoint. Let the
	// line compress after contact, then push it back to the fighting distance.
	const startRun = g.move?.[0],
		contact = g.move?.[1];
	const arrival =
		g.press &&
		startRun &&
		contact &&
		contact[1] > startRun[1] &&
		contact[0] - startRun[0] > 0.5 &&
		g.move?.[2]?.[1] === contact[1]
			? contact[0]
			: undefined;
	const pace = (t: number) => t - lag - smooth(start, start + 1.3, t) * flee;
	function location(t: number) {
		const time = pace(t);
		let shift = moved(g.move, time);
		if (arrival !== undefined && time < arrival + 0.35) {
			const ramp = 0.29;
			const elapsed = Math.max(0, time - startRun![0]);
			const speed =
				(contact![1] - startRun![1]) / (arrival - startRun![0] - ramp / 2);
			const after = time - arrival;
			shift =
				after <= 0
					? startRun![1] +
						speed *
							(elapsed < ramp ? elapsed ** 2 / (2 * ramp) : elapsed - ramp / 2)
					: contact![1] + speed * after * (1 - after / 0.35) ** 3;
		}
		const way = smooth(0.05, drifting ? 8 : 2.1, Math.abs(shift));
		const turned = passing
			? smooth(start, start + 0.48 + phase * 0.34, t - lag - flee)
			: 0;
		const run = passing ? smooth(0.35, 6, Math.abs(shift)) : way;
		const sign = shift < 0 ? -1 : 1;
		// A deep file starts farther back. Never run it backwards during the charge.
		const front = g.front?.[file] ?? 0;
		const gone = shift + sign * depth * run + (front < 0 ? front : front * way);
		const x =
			g.at[0] +
			g.facing * (gone - row * gap + settle * (mounted ? 0.57 : 0.343));
		const z =
			g.at[1] -
			file * width +
			stagger * width * 0.185 +
			drift * run +
			fan * smooth(start + 0.6, start + 5, t);
		return { x, z, turned, time, gone };
	}
	function at(t: number) {
		const here = location(t),
			{ time, turned } = here;
		const velocity = (location(t + 0.04).gone - location(t - 0.04).gone) / 0.08;
		const up = g.brace
			? smooth(g.brace[0] - 0.55, g.brace[0], time - row * 0.028) *
				(1 - smooth(g.brace[1], g.brace[1] + 0.51, time - row * 0.028))
			: 0;
		const fight = g.press
			? smooth(g.press[0] - 0.47, g.press[0] + 0.05, t - lag) *
				(1 - smooth(g.press[1] - 0.36, g.press[1] + 0.18, t - lag))
			: 0;
		const beat = t - (g.press?.[0] ?? 0) - offset;
		const side = first === g.facing;
		const cycleTime = (at: number) =>
			beat - at - period * Math.round((beat - at) / period);
		const strike = cycleTime(side ? 0 : swap),
			receive = cycleTime(side ? swap : 0);
		const entry = arrival === undefined ? 0 : pulse(time - arrival, 0.33, 0.37);
		const swing = Math.max(pulse(strike, 0.29, 0.42), side ? entry : 0);
		const catchBlow = Math.max(
			pulse(receive - 0.125, 0.141, 0.4),
			side || arrival === undefined
				? 0
				: pulse(time - arrival - 0.125, 0.12, 0.32),
		);
		const change = pulse(strike + 0.31, 0.21, 0.21);
		const threat = Math.sin(t * 3.35 + phase * 18);
		const lean = fight * (swing - 0.85 * catchBlow - 0.29 * change);
		const yaw =
			(g.facing * Math.PI) / 2 +
			Math.PI * turned +
			angle +
			spread * (0.045 + 0.14 * fight) * threat;
		const pitch = mounted
			? 0
			: spread * (5 * threat + angle * 47 + 5) +
				fight *
					(g.press?.[2] ?? 1) *
					(row === 0 ? 1 : 0.55) *
					(18 + 30 * swing - 12 * catchBlow + 8 * phase) +
				turned * 10;
		return {
			...here,
			engaged:
				arrival !== undefined && time >= arrival && time < arrival + 0.36,
			velocity,
			yaw,
			up,
			fight,
			lean,
			pitch,
			phase,
		};
	}
	return { at, location };
}
