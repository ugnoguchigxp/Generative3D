import { clamp, type V } from "../vector";
import { type VesselPlan } from "./submarine";

/** The hull's half width at `t` along it (stern 0, bow 1), as a share of its beam. */
export const hullWidth = (t: number) =>
	t > 0.45
		? 0.5 * Math.sqrt(Math.max(0, 1 - ((t - 0.45) / 0.55) ** 2))
		: 0.5 * (0.8 + 0.2 * (t / 0.45));
/** How far the hull reaches down from its deck at `t`, as a share of its depth. */
export const hullDepth = (t: number) => 0.92 * (1 - 0.4 * ((t - 0.5) * 2) ** 4);
/**
 * The hull's half width at `t` along it and `height` up it (keel 0, deck 1), as a share of its
 * beam: the sides come in toward the keel.
 */
export function hullHalfAt(t: number, height: number) {
	const c = Math.min(1, Math.max(0, (1 - height) / hullDepth(t)) ** (1 / 0.7));
	return hullWidth(t) * Math.sqrt(1 - c * c);
}

export const pieces = {
	hull: [0, 1],
	hullAft: [0, 0.5],
	hullFore: [0.5, 1],
} as const;
export function alongPiece(shape: keyof typeof pieces, t: number) {
	const [a, b] = pieces[shape];
	return clamp(a + t * (b - a));
}
/** The order of these three entries and their poses is part of saved voyages. */
export const steelHulls = [
	{ kind: "battleship", length: 150, beam: 26, depth: 12 },
	{ kind: "destroyer", length: 100, beam: 11, depth: 8 },
	{ kind: "transport", length: 120, beam: 17, depth: 11 },
] as const;
export function steelHull(variant: number) {
	const hull = steelHulls[variant];
	if (!hull) throw RangeError("unknown steel hull");
	return hull;
}
/** In the old scenes each broken half stretches to the break. Its fittings use this same map. */
export function sectionOf(
	{ length, beam }: { length: number; beam: number },
	from = 0,
	to = 1,
) {
	const shape: keyof typeof pieces =
		from > 0 ? "hullFore" : to < 1 ? "hullAft" : "hull";
	const along = (share: number) =>
		alongPiece(shape, (share - from) / (to - from));
	return {
		shape,
		middle: ((from + to) / 2 - 0.5) * length,
		span: (to - from) * length,
		half: (share: number) => hullWidth(along(share)) * beam,
		halfAt: (share: number, height: number) =>
			hullHalfAt(along(share), height) * beam,
	};
}
export function timberHull(length: number) {
	const beam = length * 0.27,
		depth = length * 0.18,
		low = depth * 0.55;
	const section = sectionOf({ length, beam });
	const half = (x: number) => section.half(x / length + 0.5);
	const count = Math.floor(length / 1.25);
	const ribs = Array.from(
		{ length: count - 1 },
		(_, i) => -length * 0.47 + ((i + 1) / count) * length * 0.94,
	);
	const strakes = [0.62, 0.72, 0.82, 0.92].map((h, i) => ({
		py: depth * h,
		keep: 0.75 - i * 0.17,
		lean: (depth * h - low) / (depth - low),
	}));
	return { beam, depth, low, half, ribs, strakes };
}

export const wreckPoses = ["upright", "side", "broken"] as const;
export type WreckHull = {
	seed: number;
	kind:
		| VesselPlan["asked"]["kind"]
		| (typeof steelHulls)[number]["kind"]
		| "galleon";
	material: "wood" | "steel";
	length: number;
	beam: number;
	depth: number;
};
export type Damage = (
	{ pose: "broken"; cut: number } | { pose: "side" | "upright"; cut?: null }
) & { lost?: readonly string[] };
export const centreBreak = { pose: "broken", cut: 0.5 } as const;
export function shipHull(plan: VesselPlan): WreckHull {
	const { kind, long, wide, draught, freeboard } = plan.asked;
	return {
		kind,
		seed: plan.seed,
		material: plan.sails ? "wood" : "steel",
		length: long,
		beam: wide,
		depth: draught + freeboard,
	};
}
export type Reach = {
	name: "whole" | "bow" | "stern";
	side: -1 | 0 | 1;
	from: number;
	to: number;
};
/** Metres, bow +Z. Move the point (0,0,pivot) to at, turning about Y, Z, then X in local axes. */
export type Placement = {
	at: V;
	pivot: number;
	yaw: number;
	roll: number;
	pitch: number;
};
export type WreckPlan = Damage & {
	version: 1;
	hull: WreckHull;
	cut: number | null;
	lost: readonly string[];
	sections: (Reach & Placement)[];
};
/** The join belongs to the bow. Compare in metres as well as shares without rounding a fitting back to a fraction. */
export function belongs(section: Reach, station: number, length: number) {
	const start = (section.from - 0.5) * length,
		end = (section.to - 0.5) * length;
	return (
		(section.from === 0 || station >= start) &&
		(section.to === 1 || station < end)
	);
}
/** Keep the same partition for stretched older hulls, clipped surfaces and their fittings. */
export function wreckPlan(
	hull: WreckHull,
	damage: Damage,
	place: (reach: Reach) => Placement,
): WreckPlan {
	const { pose, cut, lost = [] } = damage;
	if (
		!wreckPoses.includes(pose) ||
		(pose === "broken"
			? !(typeof cut === "number" && cut > 0.1 && cut < 0.9)
			: cut != null)
	)
		throw RangeError("invalid wreck pose or cut");
	if (
		![hull.length, hull.beam, hull.depth].every(
			(n) => Number.isFinite(n) && n > 0,
		)
	)
		throw RangeError("invalid wreck dimensions");
	const reaches: Reach[] =
		cut == null
			? [{ name: "whole", side: 0, from: 0, to: 1 }]
			: [
					{ name: "stern", side: -1, from: 0, to: cut },
					{ name: "bow", side: 1, from: cut, to: 1 },
				];
	const sections = reaches.map((reach) => {
		const frame = place(reach);
		if (
			![...frame.at, frame.yaw, frame.roll, frame.pitch, frame.pivot].every(
				Number.isFinite,
			)
		)
			throw RangeError("invalid wreck placement");
		return { ...reach, ...frame };
	});
	return {
		version: 1,
		hull,
		...(pose === "broken" ? { pose, cut } : { pose, cut: null }),
		lost: [...new Set(lost)],
		sections,
	};
}
