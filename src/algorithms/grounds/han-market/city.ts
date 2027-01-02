/** Wall centre lines. The northern road meets the street between the east gates. */
export const city = {
	x: 121,
	z: 88,
	north: 70,
	bastion: 31,
	foot: 4.3,
	crest: 2.52,
	height: 6.15,
	gate: { halfWidth: 8, halfDepth: 6.75, clear: 4, sill: 3.457 },
} as const;

export const ascent = {
	x: city.x - 6.5,
	half: 1.9,
	landing: 12,
	top: 16,
	ramp: 36,
	steps: 42,
	tread: 0.35,
} as const;

// South of the gate is a broad ramp. North of it is a flight of stone steps.
// Leave a flat landing between the slope and the opening in the parapet.
export function wallFloor(x: number, z: number) {
	const b = Math.abs(z),
		{ half, top, landing, steps, tread, ramp } = ascent;
	if (
		Math.abs(b - city.bastion) <= 2.6 &&
		x >= city.x + 1.51 &&
		x <= city.x + 5.52
	)
		return city.height + (x >= city.x + 2.435 ? 0.025 : 0);
	if (x >= city.x - 1.79 && x <= city.x + 1.52 && b >= 8.63 && b <= 77)
		return city.height;
	if (
		b >= landing + 0.4 &&
		b <= top - 0.4 &&
		x >= ascent.x - half + 0.48 &&
		x < city.x
	)
		return city.height;
	if (b > 55 || Math.abs(x - ascent.x) > half - 0.48 || b < landing + 0.4)
		return;
	if (b < top) return city.height;
	const travel = b - top;
	if (z > 0) {
		// Short raised brick courses across the ramp give hooves purchase.
		const rib = Math.round(travel);
		if (rib > 0 && rib < ramp && Math.abs(travel - rib) <= 0.0425)
			return city.height * (1 - rib / ramp) + 0.013;
		return city.height * Math.max(0, 1 - travel / ramp);
	}
	return city.height * Math.max(0, 1 - Math.floor(travel / tread) / steps);
}

const passage = city.gate.halfDepth + 1.31;
const clearance = city.gate.clear / 2 - 0.43;
export function onApproach(x: number, z: number) {
	const u = x - city.x,
		b = Math.abs(z),
		v = -z - city.z,
		a = Math.abs(x - city.north);
	if (Math.abs(v) <= passage && a < 10) return a <= clearance;
	if (v > passage) return a <= 8 && v <= 35;
	if (a <= 2.65 && z <= 22) return true;
	if (u >= passage) return u <= 40 && b <= 48;
	if (x >= 112.22 && b <= city.gate.halfWidth + 0.6) return b <= clearance;
	if (x >= 109.6 && x <= 112.22 && b <= 55) return true;
	if (x >= 112.22 && x <= 116 && b <= 55) {
		const length = z > 0 ? ascent.ramp : ascent.tread * ascent.steps;
		return b >= ascent.top + length + 0.4;
	}
	return x < 109.6 && b <= 5.5;
}

export const drainEnd = 109;
export const crossings = [
	// bridges in front of the dyer, crossroad, well, unloading area and guardhouse
	[56, 3.1],
	[city.north, 3.4],
	[81, 2.2],
	[93, 4.4],
	[103, 2.55],
] as const;
export function bridgeAt(x: number, margin = 0) {
	return crossings.some(
		([centre, half]) => Math.abs(x - centre) <= half - margin,
	);
}
