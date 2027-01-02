/** All of a stage, from where those are seen best who are there then (../play/opens.ts). */
import { eyesAt, type Scene, type StagePlan } from "../play";
import { own, type Spot } from "../play/registered";
import { hasRoom } from "../play/within";
import type { Seen } from "./drawn";
import type { Heights } from "./near";

/** Pictures are so much wider than they are high. */
const ASPECT = 16 / 9;
/** How much of the height of a picture whoever is nearest takes at the most; metres beside those at its sides; and how much of it is under their feet, and over their heads at the least. */
const [TAKES, BESIDE, UNDER, ABOVE] = [0.44, 1, 0.13, 0.06] as const;
/** Degrees of the lens for as far off as one likes to be. */
const LENS = 32;
/** Metres up to a seat, how much of somebody's height is over it, and metres from their eyes to the top of their head. */
const [SEAT, SAT, OVER] = [0.45, 0.55, 0.13] as const;
const tanOf = (fov: number) => Math.tan((fov * Math.PI) / 360);

type Stage = Pick<StagePlan, "shots" | "opening"> &
	Partial<Pick<StagePlan, "made" | "roam" | "within">>;
type There = NonNullable<Scene["there"]>;
const known = new WeakMap<
	There,
	{ stage: Stage["shots"]; seen: Seen | undefined }
>();

export function wideOf(
	{ there, of }: Partial<Pick<Scene, "there" | "of">>,
	stage: Stage,
	heights: Heights | undefined,
): Seen | undefined {
	if (!there?.length || of) return undefined;
	const old = known.get(there);
	if (old?.stage === stage.shots) return old.seen;
	// (What a work puts together knows best from where it is seen.)
	const seen = stage.made?.opens
		? (stage.made.opens(there) as Seen | undefined)
		: heights && nearerTo(there, stage, heights);
	if (stage.made?.opens || heights)
		known.set(there, { stage: stage.shots, seen });
	return seen;
}
/** More than two who are to be seen together, on a stage that a work has put together: as all of it is, but for whoever is not one of them. */
export function manyOf(
	{ of }: Partial<Pick<Scene, "of">>,
	stage: Stage,
): Seen | undefined {
	const { heads = [] } = of ?? {};
	if (!stage.made?.opens || new Set(heads.map(({ who }) => who)).size < 3)
		return undefined;
	let there = meant.get(heads);
	if (!there)
		meant.set(
			heads,
			(there = heads.map(({ who, at, sits }) => ({
				who,
				at,
				sits: sits !== undefined,
			}))),
		);
	return wideOf({ there }, stage, undefined);
}
const meant = new WeakMap<object, There>();

/** As the stage has itself seen, but from so much nearer to them along the same line that they are as large as they ought to be: what is open to that picture is open to this one. */
function nearerTo(
	there: There,
	{ shots, opening, roam, within }: Stage,
	{ groundAt, eyes }: Heights,
): Seen | undefined {
	const { eye, to } = own(shots, opening)!;
	const ahead = Math.atan2(to[0] - eye[0], to[2] - eye[2]);
	const [s, c] = [Math.sin(ahead), Math.cos(ahead)];
	const all = there.map(({ who, at: [x, z], sits }) => {
		const ground = groundAt(x, z);
		const [a, b] = [x - eye[0], z - eye[2]];
		return {
			aside: a * c - b * s,
			far: a * s + b * c,
			ground,
			high: eyesAt(eyes(who), sits ? SEAT : undefined, SAT) + OVER,
		};
	});
	const sides = all.map(({ aside }) => aside);
	const middle = (Math.min(...sides) + Math.max(...sides)) / 2;
	const near = Math.min(...all.map(({ far }) => far));
	if (near < 2) return undefined;
	const ground = Math.min(...all.map((it) => it.ground));
	/** What is to be seen where the nearest of them is, in metres from the bottom of the picture to its top. */
	const needs = (off: number) =>
		Math.max(
			...all.map((it) => {
				const part = (near - off) / Math.max(0.5, it.far - off);
				const wide = (Math.abs(it.aside - middle) + BESIDE) * 2;
				// (Whoever stands higher up, on steps, is to be in it, and need not be as large for that.)
				const up = (it.ground - ground + it.high) / (1 - UNDER - ABOVE);
				return part * Math.max(wide / ASPECT, up, it.high / TAKES);
			}),
		);
	const room = roam ?? within;
	for (let part = 0; part <= 1; part += 0.1) {
		const wanted = needs(0) / 2 / tanOf(LENS);
		const off = Math.max(0, near - wanted) * (1 - part);
		// (It goes to their middle as it comes nearer, and not at once: beside where it was there may be a house.)
		const goes = off / near;
		const aside = middle * goes;
		const at: Spot = [
			eye[0] + off * s + aside * c,
			eye[2] + off * c - aside * s,
		];
		if (off && room && !hasRoom(room, at)) continue;
		if (!off) return undefined;
		const high = needs(off);
		const far = near - off;
		const up = groundAt(...at) + (eye[1] - groundAt(eye[0], eye[2]));
		const aim = ground + high * (0.5 - UNDER);
		const turn = Math.atan2(middle - aside, far);
		const wide = high / Math.cos(turn);
		return {
			eye: [at[0], up, at[1]],
			to: [
				at[0] + far * s + (middle - aside) * c,
				aim,
				at[1] + far * c - (middle - aside) * s,
			],
			fov: (Math.atan(wide / 2 / far) * 360) / Math.PI,
		};
	}
	return undefined;
}
