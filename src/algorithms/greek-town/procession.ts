import { frame, point, within, type P } from "../house/pieces";
import { theatre, assembly } from "./precincts";
import { baths } from "./south";
import { dot, sub } from "../vector";

// All lengths in metres. The avenue, the stair and the gap between the middle columns line up.
const flights = 6,
	count = 24,
	rise = 0.14,
	tread = 0.34,
	rest = 1.44;
const start = -21;
const run = count * tread + rest;
const level = flights * count * rise;
const end = start - flights * run + rest;
const centre = frame([94, level, -103], -0.225);
const pitch = 3.24,
	half = pitch * 2.5,
	length = pitch * 6;
const axis = point(centre, [0, 0, length])[0];
const steps = 9,
	floor = 1.24,
	lip = 1.08,
	depth = 0.3;
export const ascent = {
	centre,
	pitch,
	half,
	length,
	axis,
	start,
	end,
	flights,
	count,
	rise,
	tread,
	rest,
	run,
	level,
	steps,
	floor,
	lip,
	depth,
	width: 4.4,
	west: 75,
	east: 113,
	north: -129,
} as const;
const door = point(centre, [0, 0, 17.46]);
export function approach(width: number): P[] {
	return [
		[86 + width / 2, 16],
		[86 + width / 2, -2.5],
		[axis, -7.5],
		[axis, start],
		[axis, end],
		[axis, centre.at[2] + centre.z[2] * length],
		[door[0], door[2]],
	];
}

/** Continuous cut into the hill. The flagstones follow this line in discrete steps. */
export function stairHeight(z: number, stepped: boolean) {
	if (z >= start) return 0;
	if (z <= end) return level;
	const distance = start - z;
	const flight = Math.floor(distance / run);
	const step = Math.min(count, (distance - flight * run) / tread);
	return rise * (flight * count + (stepped ? Math.ceil(step) : step));
}
export function sanctuaryFloor(x: number, z: number): number | undefined {
	if (z > start) {
		if (Math.abs(x - axis) <= 2.55) return 0;
		return;
	}
	if (z > end) {
		if (Math.abs(x - axis) < ascent.width / 2 - 0.34)
			return stairHeight(z, true);
		return;
	}
	// Keep away from the open edge, except where the last flight arrives.
	if (
		x < ascent.west + 0.55 ||
		x > ascent.east - 0.55 ||
		z < ascent.north + 0.55 ||
		(z > end - 0.55 && Math.abs(x - axis) >= ascent.width / 2 - 0.34)
	)
		return;
	const delta = sub([x, level, z], centre.at);
	const a = Math.abs(dot(delta, centre.x)),
		b = Math.abs(dot(delta, centre.z));
	if (a < 6.14 && b < 16.59) return;
	// Each outside row has a column centred on both corners.
	const nearX = Math.abs(a + half - Math.round((a + half) / pitch) * pitch);
	const nearZ = Math.abs(b + length - Math.round((b + length) / pitch) * pitch);
	if (
		(Math.hypot(a - half, nearZ) < 1.04 && b <= length + 1.04) ||
		(Math.hypot(nearX, b - length) < 1.04 && a <= half + 1.04)
	)
		return;
	const excess = Math.max(a - half, b - length) - lip;
	const i = Math.max(0, steps - Math.max(0, Math.ceil(excess / depth)));
	return level + (floor * i) / steps;
}

// Keep the altar and dedication on the western side of the approach, beyond the last step.
export function monuments(
	eastOfStoa: number,
	east: number,
	athena: "armed" | "unarmed",
) {
	const model =
		athena === "unarmed" ? ("athenaUnarmed" as const) : ("athena" as const);
	return {
		altar: { place: within(centre, [-5.7, 0, 25.12]), half: 1.86, depth: 1.12 },
		athena: {
			model,
			place: within(centre, [-9.77, 0, 25.12], 0.96),
			half: 1.08,
			depth: 1.08,
		},
		zeus: {
			place: frame([assembly.x + 7.25, 0, assembly.z - 1.67], -1.95),
			half: 1,
			depth: 1,
		},
		poseidon: {
			place: frame([east + 30.15, 0, 31.24], -2.84),
			half: 1.015,
			depth: 1.015,
		},
		ares: {
			place: frame([axis + 4.84, 0, -14.4], -0.82),
			half: 0.968,
			depth: 0.968,
		},
		nike: {
			place: frame([103.3, level, -80.51], -0.99),
			half: 1.034,
			depth: 1.034,
		},
		apollo: {
			place: frame([theatre.x - 12.44, 0, theatre.z + 3.76], 1.97),
			half: 0.943,
			depth: 0.943,
		},
		heracles: {
			// Between the two eastern entrance columns, beyond the last shop awning.
			place: frame([baths.x + 3.07, baths.level, baths.steps + 1.66], Math.PI),
			half: 0.78,
			depth: 0.78,
		},
		orator: {
			place: frame([eastOfStoa, 0, 8.35], -0.54),
			half: 0.93,
			depth: 0.93,
		},
	};
}

export function obstructed(
	{
		altar,
		athena,
		orator,
		zeus,
		poseidon,
		ares,
		nike,
		apollo,
		heracles,
	}: ReturnType<typeof monuments>,
	x: number,
	z: number,
) {
	function inside({ place, half, depth }: typeof altar) {
		const dx = x - place.at[0],
			dz = z - place.at[2];
		return (
			Math.abs(dx * place.x[0] + dz * place.x[2]) < half + 0.33 &&
			Math.abs(dx * place.z[0] + dz * place.z[2]) < depth + 0.33
		);
	}
	if (z <= end) return inside(altar) || inside(athena) || inside(nike);
	if (z < -5) return inside(zeus) || inside(ares) || inside(apollo);
	if (z < 11) return inside(orator);
	return z > 28 && (inside(poseidon) || inside(heracles));
}
