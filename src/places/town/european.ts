import {
	europeanTown,
	type District,
	type EuropeanTown,
} from "../../algorithms/european-town";
import { datePlace, visits } from "../../algorithms/european-town/regions";
import { hash } from "../../algorithms/random";
import type { Street } from "./street";
import type { Road, Section } from "../../parts/town/kinds";

function section(width: number, open = 0, both = false): Section {
	return {
		closed: width,
		right: width,
		far: open,
		beyond: open ? "square" : "wall",
		sort: 0,
		eaves: 11,
		...(both ? { both: true } : {}),
	};
}
const sections = {
	lane: section(2),
	row: section(3),
	garden: section(3, 12),
	square: section(4, 15, true),
	edge: section(3, 19),
	court: section(4),
	avenue: section(5, 10, true),
	fork: section(4),
	bend: section(5),
};
export function europeanStreet(
	seed: number,
	area: "auto" | (typeof visits)[number],
) {
	const town = europeanTown(
		datePlace(area === "auto" ? visits[hash(seed, 61) % visits.length]! : area),
		seed,
	);
	const street: Street<District> & { town: EuropeanTown } = {
		seed,
		sections,
		town,
		at: town.at,
		forget: town.forget,
		stretches(from, to) {
			return town.range(from, to).map(({ from, to, bend, district, open }) => ({
				from,
				to,
				bend,
				district,
				open,
				begins: true,
			}));
		},
		near(x, z, within) {
			let best = Infinity;
			// Positive x component throughout. Project onto each straight or circular arc.
			for (const site of town.range(
				x / 0.94 - within * 2 - 160,
				x / 0.94 + within * 2 + 160,
			)) {
				const c = Math.cos(site.heading),
					s = Math.sin(site.heading),
					dx = x - site.x,
					dz = z - site.z;
				const along = c * dx + s * dz,
					off = c * dz - s * dx;
				const t = site.bend
					? Math.atan2(along * site.bend, 1 - off * site.bend) / site.bend
					: along;
				for (const at of [
					site.from,
					site.to,
					Math.max(site.from, Math.min(site.to, site.from + t)),
				]) {
					const p = town.at(at);
					best = Math.min(best, Math.hypot(x - p.x, z - p.z));
				}
			}
			return best <= within ? best : Infinity;
		},
	};
	return street;
}
export function townOf(road: Road<District>) {
	if (!("town" in road)) throw new TypeError("Expected a European street");
	return road.town as EuropeanTown;
}
