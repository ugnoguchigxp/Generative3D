/** What grows low and what lies about where one walks up to a castle: reeds by its water, ferns under its trees, rocks at the foot of its crag. */
import { randomOf } from "../random";
import { fbm2 } from "../value-noise";
import { clamp, smooth, type V } from "../vector";
import { gap, HALF, isInside, offRim, type P } from "./ground";
import type { Castle } from "./index";
import { wooded } from "./woods";

export type Herb = "fern" | "shrub" | "reed" | "white" | "yellow";
/** `size`: 1 as it commonly is; `chance`: 0 to 1, its own. */
export type Growing = {
	herb: Herb;
	at: V;
	size: number;
	turn: number;
	chance: number;
};
/** Rocks, so many metres across all of them: one alone, some fallen together, a head of rock coming out of the ground, or small ones. */
export type Lying = {
	pattern: "single" | "heap" | "outcrop" | "pebbles";
	at: P;
	across: number;
};
/** Nobody sees them from further off than this. */
const [LOW, ROCKS] = [27, 85] as const;

export function strewnOf(c: Castle): { plants: Growing[]; rocks: Lying[] } {
	const { land, state, age, region } = c.values;
	const r = randomOf(c.seed, 211);
	const along = c.route.filter((_, i) => i % 2 === 0);
	const plants: Growing[] = [];
	const rocks: Lying[] = [];
	if (!along.length) return { plants, rocks };
	const parched = region === "castile" || region === "levant";
	const kept = state === "used" && age !== "timber";
	const slope = ([x, z]: P, y: number) =>
		Math.hypot(c.ground(x + 1, z) - y, c.ground(x, z + 1) - y);
	/** Whether something is built there, or it is trodden. */
	const taken = (p: P, room: number) =>
		(c.barbican && isInside(c.barbican.rim, p)) ||
		along.some((q) => gap(p, q) < 2.9 + room) ||
		c.spans.some(({ a, b }) => gap(p, a) < 5 || gap(p, b) < 5) ||
		c.towers.some((t) => gap(p, t.at) < t.r * 1.35 + room) ||
		c.houses.some((h) => gap(p, h.at) < Math.max(h.long, h.broad) * 0.62) ||
		c.gates.some((g) => gap(p, g.at) < g.half + 3);
	const about = (reach: number): P => {
		const from = along[Math.floor(r() * along.length)]!;
		const [a, d] = [r() * 2 * Math.PI, 2 + (reach - 2) * r() ** 0.75];
		return [from[0] + Math.cos(a) * d, from[1] + Math.sin(a) * d];
	};
	const within = (p: P) =>
		c.wards.find(({ rim }) => isInside(rim, p) && offRim(rim, p) > 0.4);
	for (let n = 0; n < 9000 && plants.length < 2600; n++) {
		const at = about(LOW);
		const [pick, own, chance, turn] = [r(), r(), r(), r() * 2 * Math.PI];
		if (Math.max(Math.abs(at[0]), Math.abs(at[1])) > HALF - 4) continue;
		const y = c.ground(...at);
		const dry = y - c.water;
		const patch = fbm2(at[0] / 6 + 3, at[1] / 6 + 3, c.seed + 41);
		const ward = within(at);
		let herb: Herb | undefined;
		if (dry < 0.3)
			herb =
				dry > -0.45 && patch > (kept ? 0.56 : 0.42) && !ward
					? "reed"
					: undefined;
		else if (ward) {
			// (Only where nobody goes any more does anything grow in a yard.)
			if (state === "ruin" && patch > 0.5) herb = pick < 0.6 ? "shrub" : "fern";
			else if (state === "old" && patch > 0.62 && offRim(ward.rim, at) < 3)
				herb = "shrub";
		} else {
			const shade = wooded(c, ...at);
			const steep = slope(at, y);
			if (steep > 1.1) continue;
			if (!parched && shade > 0.5 && patch > 0.42) herb = "fern";
			else if (patch > 0.6 && pick < 0.45) herb = "shrub";
			else if (patch < 0.42 && steep < 0.4 && pick < 0.7)
				herb = own < 0.55 ? "white" : "yellow";
		}
		if (!herb || taken(at, herb === "shrub" ? 0.8 : 0.35)) continue;
		plants.push({
			herb,
			at: [at[0], y, at[1]],
			size:
				{ fern: 0.75, shrub: 0.95, reed: 1.35, white: 0.55, yellow: 0.5 }[
					herb
				] *
				(0.7 + 0.6 * own),
			turn,
			chance,
		});
	}
	const rocky =
		{ crag: 1, ridge: 1, lake: 0.8, spur: 0.7, hill: 0.4, flat: 0.12 }[land] *
		(age === "timber" ? 0.4 : 1);
	const many = Math.round(150 * rocky);
	for (let n = 0; n < many * 14 && rocks.length < many; n++) {
		const at = about(ROCKS);
		const [pick, own] = [r(), r()];
		if (Math.max(Math.abs(at[0]), Math.abs(at[1])) > HALF - 8) continue;
		if (within(at)) continue;
		const y = c.ground(...at);
		const dry = y - c.water;
		if (dry < -0.8) continue;
		const steep = slope(at, y);
		// They lie where a steep side comes to its foot, and along the water.
		const foot = smooth(0.25, 0.6, steep) * smooth(1.5, 0.9, steep);
		const shore = land === "flat" ? 0 : smooth(1.4, 0.1, dry);
		if (pick > Math.max(foot, shore) + 0.04) continue;
		const across = (shore > foot ? 1 : 1.5) * (0.7 + 2.6 * own ** 2);
		if (taken(at, across * 0.75)) continue;
		rocks.push({
			at,
			across: clamp(across, 0.6, 4.6),
			pattern: own > 0.62 ? "outcrop" : own > 0.3 ? "heap" : "pebbles",
		});
	}
	return { plants, rocks };
}
