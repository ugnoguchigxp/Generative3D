/** How the water for one, and what was put there for the next two (../play/tales/water-for-one.json), are heard. */
import tale from "../play/tales/water-for-one.json" with { type: "json" };
import { around, music, once } from "./kinds";
import type { Sound } from "./score";
import { taleScore } from "./tale";

/** Made with Csound, and not by LARM (as in ./two-wards.ts): laid beside the script before ../sound.ts is run. */
const csound = (sound: Sound, takes = 1): Sound => ({ ...sound, takes });
/**
 * What it is played with. Two winds are the two on the road: one asks and the other answers; for whoever goes on alone
 * nobody answers; and at the end somebody does.
 */
const film =
	"instrumental film score, a dry land long ago, nylon guitar, clarinet, oboe, harp and soft strings, plain and warm, no vocals";
const tune = (means: string, prompt: string, seconds: number, bpm: number) =>
	csound(music(`BGM（${means}）`, `${film}, ${prompt}`, seconds, bpm));
/** The same sound again and again, at those seconds, each time as another take of it. */
const each = (event: string, clips: readonly string[], ...at: number[]) =>
	at.map((it, i) => [event, clips[i % clips.length]!, it] as const);
const pegs = ["peg-1", "peg-2", "peg-3"];
const drops = ["drop-1", "drop-2", "drop-3"];
const stones = ["stone-1", "stone-2", "stone-3"];
const feet = ["step-sand-1", "step-sand-2", "step-sand-3"];
/** Seconds from one stage on the table to the next, and from one print in the sand to the next (src/props/modelled/road.ts). */
const [PACE, EVERY] = [1.5, 0.62];
const stages = (event: string, many: number, from = 0.6, pace = PACE) => [
	...each(
		event,
		pegs,
		...Array.from({ length: many }, (_, i) => from + (0.3 + i) * pace),
	),
	...each(
		event,
		drops,
		...Array.from({ length: many }, (_, i) => from + 0.1 + i * pace),
	),
];
/** On the table where one goes, and then both: when these two set out, the first of them faster (there too). */
const [ALONE, QUICK, BOTH] = [0.6, 0.6, 14.9];
const prints = (event: string, first: number, second: number) => [
	...each(
		event,
		feet,
		...Array.from({ length: first }, (_, i) => 0.3 + i * EVERY),
	),
	...each(
		event,
		feet,
		...Array.from({ length: second }, (_, i) => 0.57 + i * EVERY),
	),
];

export const waterForOne = taleScore("water-for-one", tale, {
	walks: ["sand-road", "slab-floor", "clay-pavers", "mud-village", "kitchen"],
	sounds: {
		wind: csound(
			around("砂の道の風", "A low soft wind over dry open sand", -41),
		),
		night: csound(
			around("夜の町", "Crickets at night in a small quiet town", -42),
		),
		square: around(
			"昼の町の広場",
			"A quiet village square of clay houses by day, a few small birds, a light breeze",
			-41,
		),
		home: around(
			"夕方の台所",
			"A quiet kitchen at home in the evening, a faint refrigerator hum",
			-43,
		),
		breaks: once(
			"水がめが割れる",
			"A clay water jar full of water falls on dry ground and shatters, pieces of pottery, a short splash",
			2,
			-19,
			{ takes: 3 },
		),
		sways: once(
			"水がめの中の水",
			"Water sloshing gently inside a clay jar as somebody lifts it",
			2,
			-29,
			{ takes: 3 },
		),
		draught: once(
			"湯のみの水を飲む",
			"Somebody quietly drinks one sip of water from a small cup",
			1.2,
			-32,
			{ takes: 2 },
		),
		glass: once(
			"コップを置く",
			"A drinking glass set down gently on a wooden table",
			1,
			-28,
			{ takes: 2 },
		),
		jarset: once(
			"水がめを置く",
			"A heavy clay pot is set down on the ground, one short thud of pottery",
			1,
			-26,
			{ takes: 3 },
		),
		stone: once(
			"石を積む",
			"One heavy rough stone is set on top of another stone, a short dull knock",
			1,
			-25,
			{ takes: 3 },
		),
		reed: once(
			"あしのペンで字を書く",
			"A reed pen writes slowly on parchment, soft dry scratching, close, a quiet room",
			5,
			-33,
		),
		drop: csound(
			once(
				"水が1滴、落ちる",
				"One single water drop falling into a hollow stone",
				1.4,
				-30,
			),
			3,
		),
		peg: csound(
			once(
				"木の人形が歩く",
				"A small wooden figure takes two light steps on a table",
				0.9,
				-31,
			),
			3,
		),
		light: csound(
			once(
				"町の灯がともる",
				"A soft tap on wood with a glassy chime",
				1.4,
				-28,
			),
			2,
		),
		boom: csound(
			once(
				"水が消えた後",
				"A deep dark cinematic low boom fading slowly into silence",
				5,
				-27,
				{ above: 25, alone: true },
			),
		),
		"music-road": tune("砂の道の二人", "two friends on a road", 51, 88),
		"music-kitchen": tune("台所の問題", "calm, a talk at a table", 49, 84),
		"music-give": tune("全部、あげる", "a quiet question to and fro", 25, 88),
		"music-table": tune(
			"問いの机",
			"a low clarinet that asks and stops before the answer",
			45.5,
			76,
		),
		"music-share": tune("二人で飲む", "slow, evening, two winds", 45, 66),
		"music-alone": tune("一人で歩く", "one wind alone", 74.5, 66),
		"music-stone": tune("四十歳の一年生", "patient, warm, evening", 43, 72),
		"music-line": tune("同じ一行", "step by step, a last insight", 23.5, 92),
		"music-words": tune(
			"いっしょに、あなたと",
			"two winds, slow, light",
			46,
			72,
		),
		"music-awake": tune("眠れない夜", "a lonely cello, loss", 36.5, 60),
		"music-two": tune("二人分の水", "an answer at last", 36.5, 84),
		"music-sisters": tune("何年も、あと", "two sisters on a road", 78, 88),
		"music-both": tune("二人とも", "both arrive, wide", 31.5, 84),
		"music-home": tune("食卓で", "calm and sure, a gentle ending", 72.5, 84),
	},
	scenes: {
		"two-friends": { around: ["wind-1"], music: ["music-road-1"] },
		"one-left": { around: ["wind-1"], music: [] },
		"the-question": { around: ["home-1"], music: ["music-kitchen-1"] },
		"take-it": { around: ["wind-1"], music: ["music-give-1"] },
		"two-answers": { around: ["home-2"], music: [] },
		"six-stages": { around: ["home-1"], music: ["music-table-1"] },
		"one-teacher": { around: ["square-1"], music: [] },
		"side-by-side": { around: ["wind-1"], music: ["music-share-1"] },
		"not-alone": { around: ["wind-1"], music: ["music-share-1"] },
		"to-the-end": { around: ["home-2"], music: ["music-share-1"] },
		"other-teacher": { around: ["square-1"], music: [] },
		"the-hand-stops": { around: ["wind-1"], music: ["music-alone-1"] },
		"cold-or-not": { around: ["home-2"], music: [] },
		"the-worn-stone": { around: ["square-1"], music: ["music-stone-1"] },
		"first-letters": { around: ["square-2"], music: ["music-stone-1"] },
		"the-same-line": { around: ["square-2"], music: ["music-line-1"] },
		"one-line": { around: ["home-1"], music: ["music-words-1"] },
		"what-then": { around: ["home-1"], music: ["music-words-1"] },
		"the-town-well": { around: ["night-1"], music: [] },
		"straight-back": { around: ["night-1"], music: [] },
		"too-late": { around: ["wind-1"], music: [] },
		"by-his-side": { around: ["wind-1"], music: ["music-awake-1"] },
		"both-of-them": { around: [], music: ["music-awake-1"] },
		"a-load": { around: ["square-1"], music: ["music-two-1"] },
		"for-two": { around: ["wind-1"], music: ["music-two-1"] },
		"stone-by-stone": { around: ["wind-1"], music: ["music-two-1"] },
		"his-and-yours": { around: ["wind-1"], music: ["music-two-1"] },
		"two-jars": { around: ["wind-1"], music: ["music-two-1"] },
		"years-later": { around: ["wind-1"], music: ["music-sisters-1"] },
		"the-stone-house": { around: ["wind-1"], music: ["music-sisters-1"] },
		"two-waiting": { around: ["wind-1"], music: ["music-sisters-1"] },
		"both-go-on": { around: ["wind-1"], music: ["music-both-1"] },
		"both-arrive": { around: ["wind-1"], music: ["music-both-1"] },
		"at-the-table": { around: ["home-1"], music: ["music-home-1"] },
	},
	deeds: [
		// (It falls for 0.42 seconds.)
		["one-left comeOpen broken", "breaks-1", 0.38],
		["「……すべった", "boom-1", 0],
		["one-left putDown", "jarset-1", 1.4],
		["「シモン。君が、飲んで", "sways-1", 0],
		["「……ぼくだけ助かるのは", "sways-2", 4.2],
		...stages("six-stages comeOpen", 6, ALONE, QUICK),
		["six-stages comeOpen", "light-1", ALONE + 6 * QUICK],
		...stages("six-stages comeOpen", 3, BOTH),
		["side-by-side use", "draught-1", 1.6],
		...prints("not-alone comeOpen", 8, 8),
		["the-hand-stops use drink", "draught-2", 1.6],
		["the-hand-stops pickUp", "sways-3", 1.5],
		...prints("the-hand-stops comeOpen", 8, 3),
		// (A drop is in the hollow 1.25 seconds after it has come open, and every 1.8 from then on: heard are those of the
		// three pictures from near by.)
		...each("the-worn-stone comeOpen", drops, 1.25, 6.65, 8.45, 10.25, 19.25),
		["first-letters use write", "reed-1", 1.3],
		["straight-back feel yona-back", "sways-2", 0.2],
		["too-late putDown", "jarset-2", 1.4],
		// (Row upon row, and the roof: as they come there, in the same file. The second jar has been set down as one sees both.)
		...each("stone-by-stone comeOpen", stones, 1.65, 2.95, 4.35),
		["two-jars feel yona", "jarset-3", 0.05],
		["years-later putDown", "jarset-2", 1.4],
		["「石をけずる、しずく", "drop-1", 0.6],
		["both-go-on feel elder", "sways-1", 0.2],
		["at-the-table putDown", "glass-1", 0.8],
	],
});
