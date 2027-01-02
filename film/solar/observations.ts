import tables from "./positions.json";
import { within } from "../../src/algorithms/limits";
import { bodies, wrap } from "../../src/algorithms/solar/bodies";

export const records = {
	earth: {
		from: 0,
		until: 1440,
		step: 15,
		observer: "月の中心",
		table: tables[0]!,
	},
	io: {
		from: 930,
		until: 1110,
		step: 1,
		observer: "地球の中心",
		table: tables[1]!,
	},
};
export const events = [
	"通常",
	"木星面を通過",
	"木星の裏",
	"部分食",
	"皆既食",
	"木星の裏・部分食",
	"木星の裏・皆既食",
];
/** Minutes from 2026-01-01 00:00 UT at the observer. Positions already include light time.
 * The odd records are held out to check interpolation. Codes are sampled, never blended. */
export function observed(name: keyof typeof records, minute: number) {
	const { table, from, until, step, observer } = records[name];
	within("minute UT", minute, from, until);
	const t = (minute - from) / step,
		i = 2 * Math.floor(t / 2),
		a = table[i]!,
		b = table[i + 2] ?? a;
	const read = (k: number, angle = false) => {
		const d = b[k]! - a[k]!,
			v = a[k]! + ((angle ? wrap(d) : d) * (t - i)) / 2;
		return angle ? wrap(v) : v;
	};
	const code = table[Math.floor(t)]![8]!;
	const range = name === "io" ? read(12) : 0;
	const eclipse =
		name === "io" && code === 3
			? {
					at: [read(9), read(10), read(11)] as const,
					r: bodies.jupiter.km,
					sunDistance: range,
					solarAngle: Math.asin(bodies.sun.km / range),
				}
			: undefined;
	return {
		observer,
		eclipse,
		emittedUT: minute - read(6),
		lon: read(0, true),
		lat: read(1),
		north: read(4, true),
		sunLon: read(2, true),
		sunLat: read(3),
		arcsec: read(5),
		lightMinutes: read(6),
		phase: read(7),
		code,
		hidden: [2, 5, 6].includes(code),
		event: events[code]!,
	};
}
