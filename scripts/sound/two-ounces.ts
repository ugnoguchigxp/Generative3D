/**
 * How the tale of the two ounces (../play/tales/two-ounces.json) is heard. A harp goes up each time that they go to long
 * ago, and comes down when they are back; whatever is counted is counted by notes that go up; and the grains of air have
 * two high notes of their own wherever they come to be seen: at the furnace, at the willow, over the hearth, in the jar.
 */
import tale from "../play/tales/two-ounces.json" with { type: "json" };
import { home } from "./common";
import { around, music, once } from "./kinds";
import type { Sound } from "./score";
import { taleScore } from "./tale";

/** Made with Csound, and not by LARM (as in ./fourth-launch.ts): laid beside the script before ../sound.ts is run. */
const csound = (sound: Sound): Sound => ({ ...sound, takes: 1 });
const tune = (means: string, prompt: string, seconds: number, bpm: number) =>
	csound(
		music(
			`BGM（${means}）`,
			`instrumental film score, quiet and curious, ${prompt}, no vocals`,
			seconds,
			bpm,
		),
	);
const sign = (
	means: string,
	prompt: string,
	seconds: number,
	loud: number,
	more: Partial<Sound> = {},
) => csound(once(means, prompt, seconds, loud, { above: 60, ...more }));

/** Two octaves of five notes each, and the D on top. */
const tones = Object.fromEntries(
	Array.from({ length: 11 }, (_, i) => [
		`tone${i}`,
		sign(`数える音 ${i + 1}`, "One soft note of a marimba", 1.2, -31),
	]),
);
/** A harp begins while nobody speaks yet: in the last second of the scene before. */
const LEADS = -0.9;
type Deed = readonly [event: string, clip: string, after: number];
/** These notes, one after the other. */
const notes = (
	event: string,
	from: number,
	every: number,
	which: readonly number[],
) => which.map((tone, i): Deed => [event, `tone${tone}-1`, from + i * every]);
/** The seconds are those at which it is seen: ../../src/props/modelled/weighed.ts and breathed.ts. */
const SPRINGS = [0.9, 2.8, 4.7, 6.6, 8.5];
const IRONS = [1.6, 2.35, 3.1, 3.85, 4.6];

export const twoOunces = taleScore("two-ounces", tale, {
	walks: ["oak-floor", "dark-floor", "herring-floor", "slab-floor", "grass"],
	sounds: {
		home,
		fire: around("だんろの火", "A wood fire crackling in a fireplace", -37),
		garden: around(
			"庭の鳥と葉",
			"A few birds singing in a quiet garden with a soft breeze",
			-40,
		),
		wind: csound(around("外の風", "A low soft wind over an open place", -41)),
		...tones,
		past: sign("昔へ行く", "A harp glissando going up", 3, -27),
		back: sign("今へ帰る", "A harp glissando going down", 3, -27),
		fits: sign(
			"ぴったり合う",
			"Two high clear chimes, one after the other",
			2,
			-27,
			{ above: 200 },
		),
		plate: once(
			"はかりの皿に乗る",
			"A thin metal dish clinking once",
			0.8,
			-28,
			{ takes: 3 },
		),
		iron: once(
			"鉄のおもりを置く",
			"A heavy iron weight set down on a metal plate with one dull clank",
			1,
			-26,
			{ takes: 3 },
		),
		beam: once(
			"天びんのさおがきしむ",
			"A big wooden beam creaking slowly as it tilts",
			2.4,
			-30,
			{ takes: 3 },
		),
		catches: once(
			"いすに火がつく",
			"Dry wood catching fire with a rush of flames",
			2.4,
			-27,
			{ takes: 3 },
		),
		falls: once(
			"燃えたいすがくずれる",
			"Burning wood cracking and breaking apart in a fire",
			2,
			-26,
			{ takes: 3 },
		),
		sinks: once(
			"土がしずんで、穴になる",
			"Gravel and dirt pouring down a slope",
			3.6,
			-27,
			{ takes: 3 },
		),
		pours: once(
			"鉢に水をやる",
			"Water poured from a watering can onto a metal lid",
			1,
			-31,
			{ takes: 3 },
		),
		bubbling: once(
			"葉っぱから出る泡",
			"Small bubbles rising slowly in a glass of water",
			3.2,
			-31,
			{ takes: 3 },
		),
		board: once(
			"板を立てて、日をさえぎる",
			"A wooden board set down on a wooden table",
			0.8,
			-27,
			{ takes: 3 },
		),
		out: once(
			"ろうそくが消える",
			"A candle flame going out with a faint hiss",
			0.8,
			-31,
			{ takes: 3 },
		),
		sits: once(
			"木のいすにすわる",
			"The squeak of an old wooden chair",
			1,
			-29,
			{ takes: 3 },
		),
		"music-chair": tune(
			"四キロのいす",
			"piano, marimba and guitar, a gentle question",
			50,
			92,
		),
		"music-fire": tune(
			"燃えるいす",
			"cello and piano, patient and warm",
			25,
			72,
		),
		"music-hearth": tune(
			"だんろの前",
			"cello and piano, patient and warm",
			35,
			72,
		),
		"music-handful": tune(
			"のこりは、どこへ",
			"marimba and plucked strings, one step more in every bar",
			70,
			100,
		),
		"music-woods": tune(
			"木の下の穴",
			"plucked strings and a light ticking pulse, investigation",
			36,
			96,
		),
		"music-helmont": tune(
			"ヘルモントの庭",
			"lute and recorder, a light old dance",
			58,
			96,
		),
		"music-years": tune(
			"五年",
			"walking plucked strings and marimba, five to a bar",
			51,
			116,
		),
		"music-tree": tune(
			"木を量る",
			"marimba and plucked strings, one thing after the other",
			28,
			100,
		),
		"music-egg": tune(
			"土を量る",
			"a low clarinet and vibraphone, a silent experiment",
			49,
			76,
		),
		"music-coal": tune(
			"消えた六十一",
			"plucked strings and a light ticking pulse, investigation",
			61,
			96,
		),
		"music-drift": tune(
			"見えないガス",
			"harp, celesta and distant strings",
			44,
			72,
		),
		"music-candle": tune(
			"ろうそくとミント",
			"bassoon and plucked strings, tiptoeing",
			80,
			104,
		),
		"music-lawn": tune(
			"日なたの葉っぱ",
			"clarinet and violin, a light waltz",
			55,
			132,
		),
		"music-weighed": tune(
			"空気ごと量る",
			"walking plucked strings and marimba, five to a bar",
			68,
			116,
		),
		"music-left": tune(
			"左が重い",
			"two pulses that come together and brighten",
			52,
			100,
		),
		"music-again": tune(
			"もう一度、同じ五年",
			"horn, strings and harp, wide and calm",
			72,
			84,
		),
		"music-back": tune(
			"いすの行き先",
			"cello and piano, patient and warm",
			64,
			72,
		),
		"music-new": tune(
			"新しいいす",
			"piano, marimba and guitar, a question that comes to rest",
			51,
			84,
		),
	},
	scenes: {
		"four-kilos": { around: ["home-1"], music: ["music-chair-1"] },
		"chair-goes": { around: ["fire-1"], music: ["music-fire-1"] },
		handful: { around: ["home-1"], music: ["music-handful-1"] },
		"under-the-tree": { around: ["wind-1"], music: ["music-woods-1"] },
		soil: { around: ["garden-1"], music: ["music-helmont-1"] },
		years: { around: ["garden-2"], music: ["music-years-1"] },
		"tree-weighed": { around: ["garden-1"], music: ["music-tree-1"] },
		"egg-weighs": { around: ["garden-2"], music: ["music-egg-1"] },
		"three-pages": { around: ["home-2"], music: ["music-hearth-1"] },
		coal: { around: ["fire-2"], music: ["music-coal-1"] },
		drift: { around: ["fire-2"], music: ["music-drift-1"] },
		candle: { around: ["home-1"], music: ["music-candle-1"] },
		"days-later": { around: ["home-1"], music: ["music-candle-1"] },
		bubbles: { around: ["garden-1"], music: ["music-lawn-1"] },
		"air-weighed": { around: ["home-2"], music: ["music-weighed-1"] },
		"coal-of-plants": { around: ["home-2"], music: ["music-left-1"] },
		"years-again": { around: ["garden-2"], music: ["music-again-1"] },
		"where-it-went": { around: ["fire-1"], music: ["music-back-1"] },
		"what-is-left-out": { around: ["home-1"], music: ["music-new-1"] },
	},
	deeds: [
		// They go, and are back.
		["「今から四百年ほど前", "past-1", LEADS],
		["「だんろの部屋へ、もどってきました", "back-1", LEADS],
		["「ヘルモントの部屋です", "past-1", LEADS],
		["「植物は、空気を変えるのか", "past-1", LEADS],
		["「それから二十五年", "past-1", LEADS],
		["「同じ庭。同じ鉢", "past-1", LEADS],
		["「じゃあ、わたしのいすは？", "back-1", LEADS],
		// What is laid on a scale.
		["four-kilos comeOpen", "plate-1", 0.3],
		["handful comeOpen", "plate-3", 0.3],
		["soil comeOpen", "beam-1", 0.2],
		...IRONS.map((at, i): Deed => [
			"tree-weighed comeOpen",
			`iron-${1 + (i % 2)}`,
			at,
		]),
		["tree-weighed comeOpen", "beam-2", 5],
		["tree-weighed comeOpen", "fits-1", 7.4],
		["egg-weighs comeOpen", "plate-1", 2.8],
		["egg-weighs comeOpen", "fits-1", 4.7],
		["coal-of-plants comeOpen", "beam-1", 0.6],
		// What burns, and what goes out.
		["chair-goes comeOpen", "catches-2", 0.3],
		["chair-goes comeOpen", "falls-3", 4.6],
		["where-it-went comeOpen fire-air", "catches-2", 0.3],
		["where-it-went comeOpen fire-air", "falls-3", 4.6],
		["candle comeOpen", "out-1", 3.4],
		["days-later comeOpen", "out-2", 2.6],
		["under-the-tree comeOpen", "sinks-3", 0.8],
		["under-the-tree comeOpen", "tone0-1", 5.6],
		// Five years, twice; and six days.
		...SPRINGS.flatMap((at, i): Deed[] => [
			["years comeOpen", `tone${i * 2}-1`, at],
			["years comeOpen", `pours-${1 + (i % 2)}`, at + 0.4],
			["years-again comeOpen", `tone${i * 2}-1`, at],
		]),
		...notes("air-weighed comeOpen", 0.3, 0.8, [0, 2, 4, 5, 7, 9]),
		["「葉っぱから、泡が出てる！", "bubbling-1", 0],
		["bubbles comeOpen", "board-1", 1],
		["what-is-left-out sit", "sits-3", 0.6],
		// The air that comes to be seen.
		...notes("drift comeOpen", 0.9, 0.52, [7, 9, 7, 10]),
		...notes("years-again comeOpen", 9.7, 0.4, [7, 10]),
		...notes("where-it-went comeOpen fire-air", 1.2, 0.45, [7, 9, 7, 10]),
		...notes("where-it-went comeOpen jars-air", 0.6, 0.4, [7, 10]),
		...notes("what-is-left-out comeOpen jars-air", 0.6, 0.4, [7, 10]),
	],
});
