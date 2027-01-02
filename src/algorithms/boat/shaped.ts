import { submarinePieces, submarineRib, type VesselPlan } from "./submarine";
import { add, mix, unit, type V } from "../vector";
import {
	belongs,
	centreBreak,
	shipHull,
	wreckPlan,
	type Damage,
} from "./wreck";
import { equipment } from "./equipment";
import {
	paint,
	iron,
	steel,
	teak,
	red,
	brass,
	dulled,
	type Painter,
	type Surface,
} from "./paint";
import { haulingFrame, type ShipPlan } from "./ship";
import { deckwork } from "./deckwork";
import { funnels, bridgeTop } from "./topsides";
import { carrier } from "./carrier";
import { barqueDeck, barqueRig } from "./barque";
import { spread } from "./canvas";
import { oceanDeck } from "./ocean";
import { screw } from "./submarine-parts";
import { paddleBox } from "./steamer";
import { launch, groundTackle, surface } from "./outfit";
import { cabin, ladder, outside } from "./structure";

export type Piece = {
	id: string;
	host?: string;
	surface: Surface;
	axis?: V;
	at: V;
};

/** Geometry shared by both sides. The paddle blade, outer ring and spokes turn as one. */
function paddle(p: Painter, r: number, w: number) {
	const paint: V = [0.68, 0.067, 0.041];
	p.pipe(iron, [-w / 2 - 0.09, 0, 0], [w / 2 + 0.09, 0, 0], 0.37, 20);
	for (let i = 0; i < 16; i++) {
		const a = (i * Math.PI) / 8;
		const at = (x: number, d: number, t = a): V => [
			x,
			d * Math.cos(t),
			d * Math.sin(t),
		];
		for (const s of [-1, 1]) {
			const x = s * w * 0.46;
			p.pipe(paint, [x, 0, 0], at(x, r), 0.162);
			for (const d of [r * 0.46, r * 0.95])
				p.pipe(paint, at(x, d), at(x, d, a + Math.PI / 8), 0.156);
		}
		p.panel(
			teak,
			at(-w / 2, r),
			at(w / 2, r),
			at(w / 2, r - 0.58),
			at(-w / 2, r - 0.58),
		);
		p.pipe(teak, at(-w / 2, r), at(w / 2, r), 0.086);
	}
}
function rigging(
	p: Painter,
	roof: Painter,
	upper: Painter,
	house: Painter,
	plan: ShipPlan,
) {
	const { pipe, box } = p,
		{ asked, deck, rig, fittings } = plan;
	const y = deck.floor,
		beam = asked.wide / 2,
		z = (t: number) => (t - 0.5) * asked.long;
	funnels(upper, plan);
	bridgeTop(roof, plan);
	if (rig !== "nets" && !plan.sails && !plan.ocean?.cable)
		groundTackle(p, plan);
	if (plan.wheel) paddleBox(p, plan);
	if (rig === "balcony") {
		const arms = fittings.filter((f) => f.gear === "davit");
		for (let i = 0; i < arms.length; i += 2) {
			const [x, , a] = arms[i]!.at,
				b = arms[i + 1]!.at[2];
			launch(
				house,
				[x + Math.sign(x) * equipment.davit.grip[0], y, (a + b) / 2],
				9.64,
				true,
			);
		}
	} else if (rig === "nets") {
		const { at: aft, foot } = haulingFrame(plan);
		pipe(steel, [-2, y + 4, aft], [2, y + 4, aft], 0.22);
		for (const f of fittings.filter((it) => it.gear === "winch")) {
			const [x] = f.at,
				s = Math.sign(x);
			for (const v of [-1, 1])
				pipe(steel, [s * 1.9, y, aft + v * foot], [s * 1.9, y + 4, aft], 0.17);
			pipe(
				brass,
				[x - 0.08, y + 3.73, aft],
				[x + 0.08, y + 3.73, aft],
				0.43,
				14,
			);
			pipe(iron, [x, y + 4, aft], [x, y + 3.73, aft], 0.085);
			pipe(teak, add(f.at, equipment.winch.grip), [x, y + 3.86, aft], 0.047);
			pipe(teak, [x, y + 3.86, aft], [x, y + 0.64, z(0.047)], 0.047);
			for (let k = 0; k < 7; k++)
				pipe(
					k % 2 ? steel : iron,
					[x - 0.61, y + 0.12, z(0.047) + k * 0.093],
					[x + 0.61, y + 0.12, z(0.047) + k * 0.093],
					0.235,
				);
		}
	}
	if (plan.sails) return;
	// Fore mooring bitts and a pair of guards on every ship.
	for (const s of [-1, 1]) {
		const x = beam * s * 0.28,
			at = z(0.881),
			base = surface(plan, at);
		box(iron, [x, base + 0.128, at], [0.69, 0.32, 0.99]);
		for (const dz of [-0.29, 0.29]) {
			const h = base + 0.28;
			pipe(steel, [x, h, at + dz], [x, h + 0.54, at + dz], 0.22, 12);
			pipe(iron, [x, h + 0.49, at + dz], [x, h + 0.57, at + dz], 0.315, 12);
		}
	}
}

export function shaped(plan: VesselPlan, housed?: readonly number[]) {
	if (plan.rig === "submarine") return submarinePieces(plan);
	const pieces: Piece[] = [];
	function part(id: string, host?: string, x = 0) {
		const p = paint();
		pieces.push({ id, host, at: [x, 0, 0], surface: p.out });
		return p;
	}
	outside(part("hull"), part("deck", "hull"), plan, housed);
	let host = "deck",
		first: Painter | undefined;
	for (const h of plan.houses) {
		const p = part(h.id, host);
		cabin(p, h, plan);
		if (h.id === "house-0") {
			first = p;
			ladder(p, h);
		}
		host = h.id;
	}
	const island = plan.flight ? part("island", "deck") : undefined;
	cabin(
		part("bridge", plan.flight ? "island" : host, plan.flight?.island),
		plan.bridge,
		plan,
	);
	const rig = part("rig", plan.flight ? "island" : "deck");
	const upper = plan.houses.length ? part("upper", host) : rig;
	const work = part("deckwork", "deck");
	if (plan.ocean) oceanDeck(work, part("masts", "deck"), plan, plan.ocean);
	else if (plan.rig === "barque") pieces.push(...barqueDeck(work, plan));
	else if (!plan.flight) deckwork(work, upper, first ?? rig, plan);
	const roof = part("roof", "bridge", plan.flight?.island);
	if (plan.flight && island)
		pieces.push(...carrier(island, rig, work, roof, plan, plan.flight));
	else rigging(rig, roof, upper, first ?? rig, plan);
	if (plan.sails)
		(plan.rig === "barque" ? barqueRig : spread)(
			rig,
			roof,
			part("spars", "rig"),
			part("canvas", "spars"),
			plan,
		);
	if (plan.wheel) {
		const {
			at: [x, y, z],
			radius,
			thick,
		} = plan.wheel;
		const wheel = paint();
		paddle(wheel, radius, thick);
		for (const s of [-1, 1])
			pieces.push({
				id: "paddle-" + s,
				host: "deck",
				axis: [1, 0, 0],
				at: [x * s, y, z],
				surface: wheel.out,
			});
	}
	const drive = plan.ocean ?? plan.flight;
	if (drive) {
		const prop = paint();
		screw(prop, drive.radius, 4);
		drive.shafts.forEach((at, i) =>
			pieces.push({
				id: "screw-" + i,
				host: "hull",
				axis: [0, 0, i ? -1 : 1],
				at,
				surface: prop.out,
			}),
		);
	}
	return pieces;
}

/** Independent of scattering on the seabed. Clip crossing triangles, never stretch a broken part. */
export function clipped(
	src: Surface,
	cut: number,
	side: number,
	axis: 0 | 2 = 2,
) {
	const out = paint().out;
	const v = (a: number[], i: number): V => [
		a[i * 3]!,
		a[i * 3 + 1]!,
		a[i * 3 + 2]!,
	];
	const original = new Int32Array(src.position.length / 3).fill(-1);
	const keys = ["position", "normal", "tint"] as const;
	function copy(a: number) {
		if (original[a] !== -1) return original[a]!;
		const i = out.position.length / 3;
		for (const key of keys) out[key].push(...v(src[key], a));
		original[a] = i;
		return i;
	}
	for (let t = 0; t < src.index.length; t += 3) {
		// If a panel lies exactly in the cut plane its entire face belongs to the bow.
		if (
			side < 0 &&
			src.position[3 * src.index[t]! + axis] === cut &&
			src.position[3 * src.index[t + 1]! + axis] === cut &&
			src.position[3 * src.index[t + 2]! + axis] === cut
		)
			continue;
		const face: number[] = [];
		for (let i = 0; i < 3; i++) {
			const a = src.index[t + i]!,
				b = src.index[t + ((i + 1) % 3)]!;
			const za = src.position[3 * a + axis]!,
				zb = src.position[3 * b + axis]!;
			if (side * (za - cut) >= 0) face.push(copy(a));
			if ((za - cut) * (zb - cut) >= 0) continue;
			face.push(out.position.length / 3);
			const f = (cut - za) / (zb - za);
			for (const key of keys) {
				const from = v(src[key], a),
					to = v(src[key], b);
				const at: V = [
					mix(from[0], to[0], f),
					mix(from[1], to[1], f),
					mix(from[2], to[2], f),
				];
				out[key].push(...(key === "normal" ? unit(at) : at));
			}
		}
		for (let i = 2; i < face.length; i++)
			out.index.push(face[0]!, face[i - 1]!, face[i]!);
	}
	return out;
}

function tornFrame(plan: VesselPlan, at: number, side: number): Piece {
	if (plan.rig === "submarine")
		return {
			id: "rib-" + side,
			host: "hull",
			surface: submarineRib(plan, at, side),
			at: [0, 0, 0],
		};
	const edge = paint(),
		frame = plan.sails ? dulled(teak, 0.36) : iron;
	const hi = plan.sections.findIndex((s) => s.z >= at);
	const a = plan.sections[hi - 1]!,
		b = plan.sections[hi]!,
		f = (at - a.z) / (b.z - a.z);
	const half = mix(a.half, b.half, f),
		height = mix(a.top, b.top, f);
	for (const s of [-1, 1]) {
		for (let i = 1; i < 7; i++) {
			const x = s * half * (1 - (1 - i / 7) ** 4),
				y = height * (i / 7) ** 1.45;
			edge.pipe(
				dulled(plan.sails ? teak : red, 0.56),
				[x, y, at + side * 0.53],
				[x * 1.06, y + 0.23, at - side * (i % 3) * 0.26],
				0.19,
			);
		}
		edge.pipe(frame, [0, 0.17, at], [s * half * 0.92, height * 0.43, at], 0.19);
		edge.pipe(
			frame,
			[s * half * 0.92, height * 0.43, at],
			[s * half, height, at],
			0.19,
		);
	}
	return {
		id: "rib-" + side,
		host: "hull",
		surface: edge.out,
		at: [0, 0, 0],
	};
}

/** The portable GLB and the viewer both consume this one placement and its surviving pieces. */
export function wrecked(plan: VesselPlan, damage: Damage = centreBreak) {
	const missing = new Set(damage.lost);
	const hull = shipHull(plan);
	const pieces = shaped(plan);
	const all = [...pieces, ...plan.fittings];
	for (const id of missing)
		if (id === "hull" || !all.some((it) => it.id === id))
			throw RangeError("cannot remove " + id);
	if (plan.sails) missing.add("spars");
	for (const it of all) if (it.host && missing.has(it.host)) missing.add(it.id);
	const finish = hull.material === "wood" ? dulled(teak, 0.45) : red;
	// Both paddle wheels share one surface. Age each fresh surface once, before cutting it.
	for (const surface of new Set(pieces.map((it) => it.surface))) {
		const colour = surface.tint;
		for (let i = 0; i < colour.length; i++)
			colour[i] = mix(colour[i]!, finish[i % 3]!, 0.37);
	}
	const forms: {
		pieces: Piece[];
		fittings: ShipPlan["fittings"];
		bounds: { min: number[]; max: number[] };
	}[] = [];
	const record = wreckPlan(hull, { ...damage, lost: [...missing] }, (reach) => {
		const { side } = reach;
		const at = ((side < 0 ? reach.to : reach.from) - 0.5) * hull.length;
		const here = (z: number) => belongs(reach, z, hull.length);
		const remains = pieces.flatMap((it) => {
			if (missing.has(it.id) || (it.axis && !here(it.at[2]))) return [];
			const surface =
				side && !it.axis
					? clipped(it.surface, at - it.at[2], side)
					: it.surface;
			if (!surface.index.length) return [];
			return [{ ...it, surface }];
		});
		if (side) remains.push(tornFrame(plan, at, side));
		const fittings = plan.fittings.filter(
			(it) =>
				!missing.has(it.id) &&
				here(it.at[2]) &&
				remains.some((p) => p.id === it.host),
		);
		const roll =
			side === 1
				? -0.19
				: side === -1
					? 0.34
					: damage.pose === "side"
						? -1.42
						: 0.06;
		const c = Math.cos(roll),
			s = Math.sin(roll);
		let bottom = Infinity;
		const min = [Infinity, Infinity, Infinity],
			max = [-Infinity, -Infinity, -Infinity];
		for (const p of remains)
			p.surface.position.forEach((v, i) => {
				const j = i % 3,
					value = v + p.at[j]!;
				min[j] = Math.min(min[j]!, value);
				max[j] = Math.max(max[j]!, value);
				if (j === 0)
					bottom = Math.min(
						bottom,
						s * value + c * (p.surface.position[i + 1]! + p.at[1]),
					);
			});

		forms.push({ pieces: remains, fittings, bounds: { min, max } });
		return {
			at: [0, bottom === 0 ? 0 : -bottom, side * hull.beam * 0.49],
			roll,
			yaw: 0,
			pitch: 0,
			pivot: 0,
		};
	});
	return {
		record,
		sections: record.sections.map((frame, i) => ({ ...frame, ...forms[i]! })),
	};
}

export function broken(
	plan: VesselPlan,
	cut: number,
	lost: readonly string[] = [],
) {
	return wrecked(plan, { pose: "broken", cut, lost }).sections;
}
