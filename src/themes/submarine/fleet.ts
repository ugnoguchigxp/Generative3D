import { planned } from "../../algorithms/boat/ship";
import {
	submarine,
	submarineKinds,
	type VesselPlan,
} from "../../algorithms/boat/submarine";
import { steelHulls, type WreckHull } from "../../algorithms/boat/wreck";
import { mixSeed, random } from "./noise";
import type { SightKind } from "./order";

export type Vessel = VesselPlan["asked"]["kind"];
type Hull = WreckHull["kind"];
const wood: Hull[] = ["galleon", "carrack", "ship-of-the-line"];
const military: Hull[] = [
	...steelHulls.map((h) => h.kind),
	"cruiser",
	...submarineKinds,
];
const steel: Hull[] = [...military, "steamer", "liner", "tanker", "trawler"];

/** A permutation per voyage, not a draw per dive. Seeking and preparing do not advance it. */
export function wreckOf(
	kind: SightKind,
	seed: number,
	round: number,
	held?: number,
) {
	if (kind !== "galleon" && kind !== "warship") return;
	const list = [
		...(kind === "galleon" ? wood : held === undefined ? steel : military),
	];
	const next = random(mixSeed(seed, kind === "galleon" ? 8451 : 8452));
	for (let i = list.length - 1; i > 0; i--) {
		const j = Math.floor(next() * (i + 1));
		[list[i], list[j]] = [list[j]!, list[i]!];
	}
	return list[(held ?? round) % list.length]!;
}
function legacy(kind: Hull): kind is (typeof steelHulls)[number]["kind"] {
	return steelHulls.some((h) => h.kind === kind);
}
export function planOf(kind: Vessel, seed: number) {
	return kind === "u-boat" || kind === "modern-sub"
		? submarine({ kind }, seed % 10000)
		: planned({ kind }, seed);
}

/** Use the dimensions, never the mesh, when looking ahead. Allow for roll, outboard gear and the gap. */
export function passOf(kind: Hull | undefined, pose: number, seed: number) {
	if (!kind || kind === "galleon") return;
	if (legacy(kind))
		return {
			variant: steelHulls.findIndex((h) => h.kind === kind),
			pose,
			vessel: undefined,
		};
	const plan = planOf(kind, seed);
	const { long, wide, freeboard, draught } = plan.asked;
	const depth = draught + freeboard;
	const sub = plan.rig === "submarine";
	const turn = sub ? pose : pose === 1 ? 0 : pose;
	const broken = turn === 2;
	const span = sub ? long : plan.bounds.long;
	const reach = span - long / 2 + (broken ? wide * 0.5 : 0) + 2;
	const beam = sub ? wide * 1.55 : plan.bounds.wide;
	const out =
		turn === 1
			? depth + 11
			: beam * 0.5 + (broken ? depth * 0.49 : depth * 0.11) + 2;
	const distance = out + (long > 100 ? 7 : 10);
	const flat = Math.ceil(Math.hypot(reach, out)) + 4;
	const clearance = sub ? depth * 0.65 + 2 : depth + Math.min(7, wide * 0.31);
	return {
		pose: turn,
		vessel: { kind, flat, reach, clearance },
		half: Math.min(71, Math.max(10, long * 0.46)),
		distance,
		focus: sub ? clearance + 1 : depth + 1,
	};
}
