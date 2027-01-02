/**
 * What chest, shoulders and head do as a face changes, so that it is seen from afar as well; and how somebody holds
 * themselves for as long as they feel so.
 */
import { Quaternion } from "three";
import { randomOf } from "../algorithms/random";
import type { PersonNow } from "../play";
import { about, all, clamp, eased, mix, X, Y, Z } from "./turns";

type Feels = NonNullable<PersonNow["feels"]>;
type Mood = Feels["mood"];
type Motion = {
	/** Degrees that the breast bends forward. */
	fore: number;
	/** Degrees that the shoulders come up. */
	up: number;
	/** Degrees that the head nods down, turns to the left and tips to the left. */
	nod: readonly [down: number, round: number, tip: number];
};
const wave = (t: number, often: number) => Math.sin(2 * Math.PI * often * t);
const still: Motion = { fore: 0, up: 0, nod: [0, 0, 0] };

const smiles = (mood: Mood) =>
	mood === "smirk" ||
	mood === "glad" ||
	mood === "laughing" ||
	mood === "relieved";

/** Some lead with the eyes and hardly lift the shoulders. Others turn
 * their whole head and draw breath first. Keep that preference across cues. */
export function manner(seed: number) {
	const draw = randomOf(seed, 131);
	return { reserve: draw(), tilt: 2 * draw() - 1, hands: draw(), pace: draw() };
}

/** The eyes can meet the other person before the smile, or the chin can
 * follow the lips. Both movements finish within the original beat. */
export function expressionTime(
	{ mood, how, cue }: Feels,
	seed: number,
	head = false,
) {
	if (!seed) return how;
	if (!smiles(mood)) {
		if (mood === "calm" || mood === "under" || mood === "pained") return how;
		const { reserve } = manner(seed);
		const delay = 0.17 * (head ? reserve : 1 - reserve);
		return clamp((how - delay) / (1 - delay));
	}
	// The same smile can begin differently each time. Keep its stronger
	// side and final pose, so the next expression picks up where it ended.
	const next =
		cue === undefined ? undefined : randomOf(seed, Math.round(cue * 1000));
	const { reserve } = manner(seed);
	const pause = next
		? 0.11 * (next() + 1 - reserve)
		: 0.22 * ((Math.abs(seed) % 11) / 10);
	const delay = head ? 0.16 - 0.6 * pause : pause;
	const duration = 0.61 + 0.16 * (next?.() ?? (Math.abs(seed) % 7) / 6);
	return clamp((how - delay) / duration);
}

export const smileSide = (seed: number) => (Math.abs(seed) % 5 < 3 ? 1 : -1);

/** A small intake of breath before the main movement, in degrees.
 * Brace before recoiling, or lift before the shoulders fall. */
const preparation: Partial<Record<Mood, [forward: number, lift: number]>> = {
	surprised: [1.5, -1],
	angry: [-1.8, 1.9],
	blazing: [-1.2, 2.3],
	troubled: [-1.1, 1.8],
	sad: [-1.5, 2.1],
	grave: [0.8, 1.2],
	smitten: [1.2, -0.7],
};

/** While a face changes. */
const motions: Record<Exclude<Mood, "calm">, (t: number) => Motion> = {
	glad: () => ({ fore: -4, up: 4, nod: [-5, 0, 7] }),
	laughing: (t) => ({
		fore: -6 + 2.5 * wave(t, 4.3),
		up: 5 + 3 * wave(t, 4.3),
		nod: [-10 + 3 * wave(t, 4.3), 0, 3],
	}),
	surprised: () => ({ fore: -9, up: 10, nod: [-9, 0, 0] }),
	angry: (t) => ({ fore: 8, up: 5, nod: [7, 6 * wave(t, 2.3), 0] }),
	// (It is in their eyes: the head hardly shakes, and comes down so that they look from under their brows.)
	blazing: (t) => ({ fore: 6, up: 9, nod: [10, 1.5 * wave(t, 5.1), 0] }),
	troubled: () => ({ fore: 4, up: -3, nod: [5, 0, 8] }),
	sad: () => ({ fore: 7, up: -6, nod: [12, 0, 4] }),
	// (A deep breath, that is let go of after.)
	relieved: () => ({ fore: -7, up: 11, nod: [-8, 0, 0] }),
	grave: () => ({ fore: 2, up: -2, nod: [4, 0, 0] }),
	// (A short breath through the nose, and the chin comes up.)
	smirk: () => ({ fore: -2, up: 3, nod: [-4, -3, -4] }),
	// (Caught by love: they lean in a little and tilt their head softly.)
	smitten: () => ({ fore: -5, up: 3, nod: [-4, 0, 9] }),
	// (It goes over into how they lie there, and no further.)
	under: () => still,
	pained: (t) => ({ fore: 5, up: 11, nod: [-7, 5 * wave(t, 3.1), 4] }),
};

/** Seconds from one fit of laughter to the next, and in which they grow weaker. */
const FITS = 2.3;
const TIRES = 5;
/** How hard somebody laughs so many seconds after they began. */
export function laughs(since: number) {
	const t = since % FITS;
	const fit = eased(t, 0, 0.3) * (1 - eased(t, 1.45, 2.1));
	return fit * Math.exp(-since / TIRES);
}
/** Seconds from one catch of the breath to the next of whoever is sad. */
const SOBS = 4.7;
/** How they hold themselves so many seconds after they began to feel so. Whoever is surprised, or calm, is as ever by then. */
const lasting: Partial<Record<Mood, (since: number) => Motion>> = {
	glad: () => ({ fore: -1.5, up: 1.5, nod: [-2, 0, 0] }),
	laughing: (since) => {
		const hard = laughs(since);
		const shakes = hard * wave(since, 4.3);
		return {
			fore: -1.5 + 8 * hard + 2.4 * shakes,
			up: 1.5 + 4 * hard + 3.4 * shakes,
			nod: [-2 + 3 * hard + 2.4 * shakes, 0, 3 * hard],
		};
	},
	angry: () => ({ fore: 3, up: 4, nod: [3, 0, 0] }),
	blazing: () => ({ fore: 3, up: 5, nod: [4, 0, 0] }),
	troubled: () => ({ fore: 2, up: -2, nod: [2, 0, 4] }),
	sad: (since) => {
		const t = since % SOBS;
		const catches = eased(t, 3.4, 3.65) * (1 - eased(t, 3.65, 4.3));
		return {
			fore: 6 - 2 * catches,
			up: -6 + 7 * catches,
			nod: [9 - 2 * catches, 0, 2],
		};
	},
	relieved: () => ({ fore: 0.5, up: -4, nod: [-1.5, 0, 0] }),
	grave: () => ({ fore: 1.5, up: -2, nod: [2, 0, 0] }),
	smirk: () => ({ fore: -1, up: 0, nod: [-2, 0, -2] }),
	smitten: () => ({ fore: -2.5, up: 2, nod: [-2, 0, 6] }),
	// (The head has fallen back, and to one side: slowly up and down with their breath.)
	under: (since) => ({
		fore: -5 + 0.9 * wave(since, 0.22),
		up: -8 + 0.9 * wave(since, 0.22),
		nod: [-9 + 0.6 * wave(since, 0.22), 9, 21],
	}),
	// (Their shoulders stay drawn up.)
	pained: (since) => ({
		fore: 5 + 1.2 * wave(since, 0.7),
		up: 8 + 1.2 * wave(since, 0.7),
		nod: [-3, 0, 5],
	}),
};

/** How far somebody has that mood, and no other. */
const feelsBy = (asked: Mood) => (feels: PersonNow["feels"]) => {
	if (!feels) return 0;
	const { mood, before, how } = feels;
	const [is, was] = [mood, before].map((it) => Number(it === asked)) as [
		number,
		number,
	];
	return mix(was, is, eased(how));
};
/** How far somebody is `under`: so far their eyes are shut, and look at nobody. */
export const underBy = feelsBy("under");
/** How far they are in pain: so far their eyes are shut tight. */
export const painedBy = feelsBy("pained");

const lasted = (mood: Mood, since: number | undefined) =>
	(since !== undefined && lasting[mood]?.(since)) || still;

export type Felt = {
	chest: Quaternion;
	/** For the shoulder of the side `g`, 1 the left and -1 the right. */
	shoulder(g: 1 | -1): Quaternion;
	nod: Quaternion;
};
/**
 * The most of it is there while the face changes, and what lasts comes with that. Whose hands are taken (`busy`) moves
 * less.
 */
export function feeling(
	feels: PersonNow["feels"],
	second: number,
	busy: number,
	seed = 0,
): Felt | undefined {
	if (!feels) return undefined;
	const { mood, before, since, was } = feels;
	const how = expressionTime(feels, seed, true);
	const { reserve, tilt, pace } = manner(seed);
	const own = (name: Mood, motion: Motion): Motion => {
		if (!seed || name === "under" || name === "pained") return motion;
		const [down, round, tip] = motion.nod;
		if (!smiles(name)) {
			return {
				fore: motion.fore * (1.1 - 0.42 * reserve),
				up: motion.up * (1.14 - 0.54 * reserve),
				nod: [
					down * (1.08 - 0.32 * reserve),
					round + tilt * 0.18 * down,
					tip * smileSide(seed) * (0.8 + 0.25 * tilt),
				],
			};
		}
		const side = smileSide(seed);
		const strength = 0.65 + (0.35 * (Math.abs(seed) % 13)) / 12;
		return {
			fore: motion.fore * strength,
			up: motion.up * strength,
			nod: [
				down * strength,
				side * round * strength,
				side * tip * (0.32 + (0.68 * (Math.abs(seed) % 17)) / 16),
			],
		};
	};
	// (Whoever is surprised starts sooner than they settle.)
	const at = mood === "surprised" ? how ** 0.7 : how;
	const parts: [number, Motion][] = [
		[eased(how), own(mood, lasted(mood, since))],
		[1 - eased(how), own(before, lasted(before, was))],
	];
	if (mood !== "calm" && how < 1)
		parts.push([Math.sin(Math.PI * at) ** 2, own(mood, motions[mood](second))]);
	// (Asleep, a head falls back whatever the hands do.)
	const much = mix(1, mix(0.35, 1, underBy(feels)), busy);
	const sum = (of: (motion: Motion) => number) =>
		much * parts.reduce((all, [part, motion]) => all + part * of(motion), 0);
	const [fore, up] = [sum((it) => it.fore), sum((it) => it.up)];
	const [down, round, tip] = [0, 1, 2].map((k) => sum((it) => it.nod[k]!)) as [
		number,
		number,
		number,
	];
	// Use the original phase so a breath can start ahead of the head
	// and lips. Leave working shoulders and both end poses alone.
	const cue =
		seed && feels.how > 0 && feels.how < 1 && busy < 1
			? randomOf(seed, Math.round((feels.cue ?? 0) * 1000), 11)
			: undefined;
	const direction = cue && smiles(mood) ? (2 * cue() - 1) * (1 - busy) : 0;
	const peak = mix(0.24, 0.14, pace);
	const pulse = eased(feels.how, 0, peak) * (1 - eased(feels.how, peak, 0.46));
	const breath = direction * pulse;
	const ready =
		mood !== before &&
		before !== "under" &&
		before !== "pained" &&
		preparation[mood];
	const intake = ready && cue ? pulse * (1 - busy) * (0.65 + 0.55 * cue()) : 0;
	const lean = ready ? ready[0] * intake * (1.2 - 0.6 * reserve) : 0;
	const rise = ready ? ready[1] * intake * (0.7 + 0.6 * reserve) : 0;
	if (!fore && !up && !down && !round && !tip && !breath && !intake)
		return undefined;
	// In a wider shot, a small uneven rise of the shoulders carries the
	// preferred side of a smile without pulling the mouth any further.
	const smile = mix(Number(smiles(before)), Number(smiles(mood)), eased(how));
	const lift = seed ? tip * (0.18 + 0.36 * (1 - reserve)) * smile : 0;
	// Turn into a smile or draw away from it. Vary the approach from
	// one cue to the next, never the held pose that the next cue inherits.
	const arc = how < 1 ? Math.sin(Math.PI * how) ** 2 : 0;
	const approach = direction * arc;
	// In a wide shot a shift across the ribs is still legible after
	// the first breath. A restrained smile travels mostly this way.
	const shift =
		cue && smiles(mood)
			? (2 * cue() - 1) * (1 - busy) * arc * (1 + 2 * reserve)
			: 0;
	// A reserved actor leads with one shoulder, a more expansive one
	// moves the breastbone. The stronger side stays the same across cues.
	const lead = smileSide(seed) * (1 + 1.6 * reserve) * breath;
	const turn = seed ? tilt * 0.48 * tip + smileSide(seed) * 5 * approach : 0;
	return {
		chest: all(
			about(Y, turn + lead),
			about(Z, -0.35 * turn + shift + tilt * rise * 0.55),
			about(X, fore + lean - 3.2 * approach - (2.4 - 1.2 * reserve) * breath),
		),
		shoulder: (g) =>
			about(Z, g * (up + rise) + lift + lead + shift * 0.8 + tilt * rise * 0.4),
		nod: all(about(Y, round), about(Z, tip), about(X, down)),
	};
}
