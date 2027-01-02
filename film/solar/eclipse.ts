import { bodies, type Name } from "../../src/algorithms/solar/bodies";
import {
	across,
	add,
	cross,
	dot,
	length,
	scale,
	unit,
	type V,
} from "../../src/algorithms/vector";
import { sunlight, uncovered } from "../../src/algorithms/solar/light";

export const eclipses = {
	lunar: ["moon", "earth", "月食　地球の影が月を通る"],
	solar: ["earth", "moon", "日食　月の影が地球を通る"],
	io: ["io", "jupiter", "イオが木星の影を通る"],
	transit: ["jupiter", "io", "イオの影が木星を通る"],
} as const satisfies Record<string, readonly [Name, Name, string]>;
export type EventName = keyof typeof eclipses;
/** A central passage in a circular orbit. Physical distances in km. The
 * satellite may be enlarged for a diagram without entering this calculation. */
export function passage(
	event: EventName,
	minutes: number,
	axis: V = [0, 0, 1],
) {
	const [target, block] = eclipses[event];
	const a = bodies[target],
		b = bodies[block];
	const [sat, parent] = a.km < b.km ? [a, b] : [b, a];
	const rate = (2 * Math.PI) / (sat.days * 1440),
		angle = rate * minutes;
	const distanceAt = (theta: number) =>
		parent.distance + (a === sat ? sat.distance * Math.cos(theta) : 0);
	const sunDistance = distanceAt(angle);
	const dist = sat.distance,
		along = dist * Math.cos(angle),
		off = dist * Math.sin(angle);
	const side =
		Math.abs(axis[1]) < 0.999 ? unit(cross([0, 1, 0], axis)) : across(axis)[0];
	const at = add(scale(axis, along), side, off);
	const r = b.km;
	const cone = (z: number) => ({
		umbra: r - (z * (bodies.sun.km - r)) / (sunDistance - along),
		penumbra: r + (z * (bodies.sun.km + r)) / (sunDistance - along),
	});
	const { umbra, penumbra } = cone(along);
	const visible = sunlight(
		[0, 0, 0],
		{ at: scale(axis, sunDistance), r: bodies.sun.km },
		[{ at, r }],
	);
	// The common tangent touches the near or far limb of each disk. Solve
	// for the angle of the tangent as the satellite's solar distance changes.
	function contact(limit: number, sunLimb: number) {
		const beta = Math.asin((r + limit) / dist);
		let theta = beta;
		for (let i = 0; i < 4; i++)
			theta = beta - Math.asin((sunLimb + limit) / distanceAt(theta));
		return theta > 0 ? theta / rate : null;
	}
	return {
		target,
		block,
		r,
		at,
		off,
		along,
		dist,
		sunDistance,
		visible,
		umbra,
		penumbra,
		cone,
		limbMinutes: contact(a.km, -bodies.sun.km)!,
		coreMinutes: contact(-a.km, bodies.sun.km),
		solarAngle: Math.asin(bodies.sun.km / sunDistance),
	};
}
/** Light left over the visible hemisphere, useful when a moon fits in one pixel. */
export function discLight(
	event: EventName,
	minutes: number,
	eye: V = [0, 0, 1],
) {
	const pass = passage(event, minutes),
		radius = bodies[pass.target].km;
	const [xx, yy] = across(eye);
	let direct = 0,
		full = 0;
	const samples = event === "transit" ? 8192 : 1024;
	for (let k = 0; k < samples; k++) {
		const d = Math.sqrt((k + 0.5) / samples),
			angle = 2.39996323 * k;
		const n = add(
			add(scale(eye, Math.sqrt(1 - d * d)), xx, d * Math.cos(angle)),
			yy,
			d * Math.sin(angle),
		);
		const v = add(pass.at, n, -radius),
			sun = add([0, 0, pass.sunDistance], n, -radius);
		const factor = Math.max(0, dot(n, unit(sun)));
		direct +=
			factor *
			uncovered(
				Math.asin(bodies.sun.km / length(sun)),
				Math.asin(pass.r / length(v)),
				Math.atan2(length(cross(v, sun)), dot(v, sun)),
			);
		full += factor;
	}
	return direct / Math.max(full, 1e-10);
}
