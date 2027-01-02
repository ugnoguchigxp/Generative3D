import {
	bodies,
	moons,
	names,
	rad,
	type Name,
} from "../../src/algorithms/solar/bodies";
import type { V } from "../../src/algorithms/vector";
export const systems = {
	sun: "太陽と8惑星",
	earth: "地球と月",
	jupiter: "木星と4衛星",
};
export type System = keyof typeof systems;
/** Circular coplanar teaching orbits, starting at illustrative longitudes.
 * True distances and period-based phase are retained alongside display positions. */
export function orbits(
	center: System,
	days: number,
	spread: number,
	scale: number,
) {
	const children =
		center === "earth"
			? ["moon" as const]
			: center === "jupiter"
				? moons
				: names.filter(
						(k) => k !== "sun" && k !== "moon" && !moons.includes(k),
					);
	const far = bodies[children.at(-1)!].distance;
	return [center, ...children].map((name, i) => {
		const value = bodies[name];
		const phase = i
			? ((i * 137 + 32) % 360) * rad + (days * 2 * Math.PI) / value.days
			: 0;
		const actual = i ? value.distance : 0;
		const path = i
			? (spread * i) / children.length + ((1 - spread) * actual) / far
			: 0;
		const orbit = (r: number): V => [
			r * Math.cos(phase),
			0,
			-r * Math.sin(phase),
		];
		const radiusRatio = value.km / bodies[center].km;
		const size = i ? 0.014 + 0.029 * Math.sqrt(radiusRatio) : 0.073;
		return {
			name,
			physicalKm: orbit(actual),
			phase,
			path,
			at: orbit(path),
			radius: (value.km / far) * (1 - scale) + scale * size,
			tilt: value.tilt * rad,
			spin: (days * 24 * 2 * Math.PI) / value.spin,
		};
	});
}
export function reference(name: Name): System {
	return name === "moon" ? "earth" : moons.includes(name) ? "jupiter" : "sun";
}
