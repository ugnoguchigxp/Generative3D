/** What is let into the rest of its skin or stands before it: bumpers of their own, openings for air, a flap, and a truck's steps. */
import { block, line, rounds, spun, swept } from "../solid";
import { add, clamp, mix, scale, unit, type V } from "../vector";
import { K, type Hull } from "./body";
import { standing, type Frame } from "./frame";
import { rounded, sight, type P, type Ring } from "./inlay";
import { both, type Add, type Find } from "./kit";
import { rimmed, slatted, type Open } from "./lamps";
import { bar, box, set, type On } from "./panels";

/**
 * A level line along a stretch of the skin, as if that stood upright, and rounder at its corners. Along the sides it stays
 * close to the skin: a bumper makes the car no wider.
 */
function levelled(
	on: On,
	v: number,
	[from, to]: readonly [number, number],
): On {
	const many = 40;
	let spots = Array.from({ length: many + 1 }, (_, i) => {
		const { at, look } = on(mix(from, to, i / many), v);
		return { at, look: unit([look[0], 0, look[2]]) };
	});
	const high = spots[0]!.at[1];
	for (let turn = 0; turn < 3; turn++)
		spots = spots.map((own, i) => {
			const [p, q] = [spots[i - 1], spots[i + 1]];
			if (!p || !q) return own;
			const between = (a: V, b: V, c: V) => scale(add(add(a, b, 2), c), 1 / 4);
			return {
				at: between(p.at, own.at, q.at),
				look: unit(between(p.look, own.look, q.look)),
			};
		});
	return (u, up, under = 0) => {
		const x = clamp(u) * many;
		const i = Math.min(many - 1, Math.floor(x));
		const [p, q] = [spots[i]!, spots[i + 1]!];
		const look = unit(add(scale(p.look, 1 - x + i), q.look, x - i));
		const at = add(scale(p.at, 1 - x + i), q.at, x - i);
		const far = under * look[2] ** 2 - 0.012 * look[0] ** 2;
		return { at: add([at[0], high + up, at[2]], look, -far), look };
	};
}

export function bumpersOn(f: Frame, h: Hull, find: Find, put1: Add) {
	const { v } = f;
	if (v.bumper === "one") return;
	const own = standing[v.bumper];
	const column = (b: number) => h.columns.findIndex((c) => c.b >= b - 1e-6) + K;
	const ends = [
		["front", find("wall", [0, 1], [column(1) - 1, 2])],
		...(f.loaded
			? []
			: ([["rear", find("wall", [column(4), 1], [h.count - 1, 2])]] as const)),
	] as const;
	const big = v.bumper === "bar";
	/** From the middle to where the wheel is; in one with its twin. */
	const lineOf = (on: On, name: string) =>
		levelled(on, big ? 0.5 : 0.8, name === "front" ? [0, 0.97] : [1, 0.03]);
	const steps = f.far ? 10 : 24;
	for (const [name, on] of ends) {
		const [piece, strip] = [box(), box()];
		const along = [
			[0, 0],
			[1, 0],
		] as const;
		const way = lineOf(on, name);
		bar(piece, way, along, big ? 0.15 : 0.075, big ? 0.13 : 0.05, -own, steps);
		bar(strip, way, along, big ? 0.04 : 0.012, 0.012, -own - 0.004, steps);
		put1(`bumper ${name}`, "trim", both(piece));
		put1(`bumper strip ${name}`, big ? "gloss" : "steel", both(strip));
	}
	if (!big) return;
	// Lamps for fog, in the bar in front
	const [ring, glass] = [box(), box()];
	const { at, look } = lineOf(ends[0][1], "front")(0.56, 0, -own - 0.004);
	const [out, lit] = [box(), box()];
	spun(
		out,
		rounds([
			[0.062, -0.02],
			[0.06, 0.012, 0.005],
			[0.046, 0.01],
			[0.044, 0],
		]),
		20,
	);
	spun(
		lit,
		rounds([
			[0.047, 0.004],
			[0.03, 0.01],
			[0, 0.012],
		]),
		20,
	);
	set(ring, out, at, look, [0, 1, 0]);
	set(glass, lit, at, look, [0, 1, 0]);
	put1("fog rings", "gloss", both(ring));
	put1("fog lamps", "lit", both(glass));
}

export function extrasOn(f: Frame, h: Hull, find: Find, open: Open, put1: Add) {
	const { v, front, rear } = f;
	if (v.vents === "wings") {
		// Behind the front wheels, leaning back
		const z = front.z - front.r - 0.115;
		const y = mix(f.clear, f.belt, 0.5);
		const s = sight([f.wideAt(z), y, z], 90);
		const ring = rounded(
			[
				[-0.052, -0.16],
				[0.012, -0.16],
				[0.062, 0.13],
				[0.018, 0.155],
			],
			0.012,
		);
		const o = open(s, [ring]);
		put1("wing vents", "dark", both(o.ground(0.045)));
		put1("wing vent edges", "trim", both(o.edge(0.045)));
		const blade = box();
		bar(
			blade,
			o.on,
			[
				[-0.042, -0.15],
				[0.026, 0.142],
			],
			0.026,
			0.02,
			-0.004,
			6,
		);
		put1("wing blades", "gloss", both(blade));
		// And two in the bonnet
		if (h.at("A") > K) {
			const z1 = mix(f.a, f.zf, 0.42);
			const s1 = sight([f.half * 0.36, f.line(z1) + 0.02, z1], 0, 78);
			const duct = open(s1, [
				rounded(
					[
						[-0.03, -0.095],
						[0.03, -0.095],
						[0.062, 0.06],
						[-0.062, 0.06],
					],
					0.012,
				),
			]);
			put1("ducts", "dark", both(duct.ground(0.016)), "bonnet");
			put1("duct edges", "trim", both(duct.edge(0.016)), "bonnet");
		}
	}
	if (v.vents === "lid" && f.boot) {
		// Under the rear window, with slats across
		const D = h.at("D");
		const rows = h.count - K - D;
		const on = find("lid", [0, 0], [rows - 1, 0]);
		const [p, q] = [on(0.3, 0).at, on(0.94, 0).at];
		const slope = (Math.atan2(q[1] - p[1], q[2] - p[2]) * 180) / Math.PI;
		const s = sight([0, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], 180, 90 - slope);
		const tall = Math.hypot(q[1] - p[1], q[2] - p[2]) / 2;
		const w = f.half * 0.5;
		const half: P[] = [
			[w * 0.94, -tall],
			[w, tall],
		];
		const ring: Ring = rounded(
			[...half, ...half.toReversed().map(([x, y]): P => [-x, y])],
			0.03,
		);
		const o = open(s, [ring], false);
		put1("lid vent", "dark", o.ground(0.015), "lid");
		put1("lid vent edge", "trim", o.edge(0.015), "lid");
		const slats = box();
		slatted(
			slats,
			o,
			ring,
			Math.max(3, Math.round(tall / 0.018)),
			[0.014, 0.01, 0.002],
			6,
		);
		rimmed(slats, o, ring, 0.012, 0.01, -0.002);
		put1("lid vent slats", "gloss", slats, "lid");
	}
	if (!f.loaded) {
		// The flap over what it is filled by: cut out of the skin, and put back a little smaller
		const z = rear.z - rear.r * 0.28;
		const top = f.top(z);
		const y = Math.min(top - 0.075, mix(rear.y + rear.r, top, 0.62));
		if (y - 0.045 > rear.y + rear.r) {
			const s = sight([f.wideAt(z), y, z], 90);
			const far = Math.min(0.07, y - rear.y - rear.r - 0.005, top - y);
			const ring = rounded(
				[
					[-far, -far],
					[far, -far],
					[far, far],
					[-far, far],
				],
				far * 0.45,
			);
			const o = open(s, [ring], false);
			put1("flap edge", "dark", o.edge(0.012));
			put1("flap", "paint", o.cover(0.0028, 0.0004));
		}
	}
	const step = front.z + front.r;
	const room = h.columns[0]!.top - step;
	if (f.over && f.clear > 0.3 && room > 0.3) {
		// Two steps up to the door, before the wheel, and handles to hold on by
		const plates = box();
		const w = Math.min(0.2, room * 0.27);
		const z = step + 0.07 + w;
		// (Where its lamps are not in the bumper, they are where the upper one would be.)
		const ups = v.lamp === "low" ? [0.16, 0.44] : [0.16];
		for (const [k, up] of ups.entries()) {
			const y = f.clear + up;
			const s = sight([f.wideAt(z), y, z], 90);
			const ring = rounded(
				[
					[-w, -0.085],
					[w, -0.085],
					[w * 0.94, 0.085],
					[-w * 0.94, 0.085],
				],
				0.025,
			);
			const o = open(s, [ring]);
			put1(`step ${k}`, "dark", both(o.ground(0.16)));
			put1(`step edge ${k}`, "trim", both(o.edge(0.16)));
			const x = Math.min(o.on(-w, -0.08).at[0], o.on(w, -0.08).at[0]);
			block(
				plates,
				[x - 0.15, y - 0.083, z - w * 0.96],
				[x - 0.004, y - 0.066, z + w * 0.96],
				0.003,
			);
		}
		put1("step plates", "alu", both(plates));
		const rods = box();
		const A = h.at("A");
		const up = find("cabin", [A, 0], [A, 2]);
		const places = [0.06, 0.1, 0.5, 0.8, 0.84].map(
			(t, i): V => up(0.45, t, i % 4 ? -0.055 : 0.01).at,
		);
		swept(rods, line(places), [0.024, 0.024], { rows: 14, sides: 8 });
		put1("grab handles", "trim", both(rods));
	}
}
