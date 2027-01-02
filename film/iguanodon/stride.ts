// One cycle takes two seconds. The camera, limbs, footprints and sound all follow it.
export const speed = 0.92;
const lead = 0.46;
const start = 0.6;

export function strideTime(elapsed: number) {
	const t = Math.max(elapsed, 0);
	return t < start ? (t * t) / (2 * start) : t - start / 2;
}

export function phaseAt(time: number, front: boolean, near: boolean) {
	return ((time + (near ? 1 : 0) + (front ? lead : 0)) / 2) % 1;
}

export function landings(until: number) {
	const steps = [];
	for (let i = 1; i - lead + start / 2 < until; i++) {
		for (const front of [true, false]) {
			const at = i - (front ? lead : 0) + start / 2;
			if (at < until) steps.push({ at, front, near: i % 2 === 1 });
		}
	}
	return steps;
}
