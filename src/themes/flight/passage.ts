import { TILE } from "../../parts/noise";
import { cloudWind } from "../../parts/clouds/volume";
import { smooth, mix } from "../../algorithms/vector";
import { reefSite, SPAN } from "./reefs";
import type { FlightPose } from "./course";

/** Fly down a chain. A quintic between centre lines matches both position and heading at the channel.
 * Across a twin island the first derivative is the tangent of the channel, so the flight is
 * still between the two shores as the group turns. A small bend between reefs keeps the bank gentle. */
export function passage(seed: number, speed: number) {
	const lane = (seed % 211) - 105;
	const first = lane + 3 * ((seed * 13) % 89);
	const start = first * SPAN + 3200;
	const route = (z: number) => {
		const j = Math.floor(z / SPAN),
			t = (z - j * SPAN) / SPAN;
		const a = reefSite(lane, j),
			b = reefSite(lane, j + 1);
		const x = mix(
			a.x - (a.s / a.c) * (z - a.z),
			b.x - (b.s / b.c) * (z - b.z),
			t * t * t * (10 + t * (-15 + 6 * t)),
		);
		return x + Math.sin(t * Math.PI) ** 3 * ((j + lane) & 1 ? 305 : -305);
	};
	const heading = (z: number) => Math.atan((route(z - 5) - route(z + 5)) / 10);
	let flown = 0,
		z = start;
	return {
		land: "archipelago" as const,
		get flown() {
			return flown;
		},
		step(seconds: number) {
			const ds = speed * seconds;
			// Midpoint integration along the curve keeps horizontal airspeed independent of bank.
			z -= ds * Math.cos(heading(z - 0.5 * ds * Math.cos(heading(z))));
			flown += ds;
		},
		pose(): FlightPose {
			const x = route(z),
				tx = Math.floor(x / TILE),
				tz = Math.floor(z / TILE);
			const yaw = heading(z);
			const turn =
				((heading(z - 40) - heading(z + 40)) * speed * Math.cos(yaw)) / 80;
			const row = Math.round(z / SPAN);
			const d = Math.abs(z - row * SPAN);
			const near = reefSite(lane, row);
			const rise = smooth(180, 2390, d);
			// The low pass over the water is bounded by the island's design. At the rim of the
			// mountainous lagoon, climb above even its highest summit before crossing it.
			const saddle =
				near.index % 3 === 2
					? 105 * smooth(185, 640, d) * (1 - smooth(770, 2150, d))
					: 0;
			const time = flown / speed;
			return {
				tile: [tx, tz],
				x: x - tx * TILE,
				z: z - tz * TILE,
				y: 69 + rise * 213 + saddle + 3 * Math.sin(time / 8),
				centre: 0,
				yaw,
				roll: 0.173 * Math.tanh(turn * 13),
				pitch: -0.105 - 0.117 * rise - 0.045 * Math.sin(time / 12),
				drift: [time * cloudWind[0], time * cloudWind[1]],
			};
		},
	};
}
