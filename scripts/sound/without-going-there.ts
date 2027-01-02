/**
 * How the tale of those who measured without going there (../play/tales/without-going-there.json) is heard. A harp goes
 * up each time that they go to long ago, and comes down each time that they are back; and whatever is counted is counted
 * by notes that go up, at the seconds at which it is seen (../../src/props/modelled/sky.ts).
 */
import type { Plays } from "../../src/props/modelled/playing";
import {
	aFiftieth,
	allFifty,
	blinks,
	bothTowns,
	compared,
	longer,
	rows,
	tenEach,
	thirty,
	triangle,
} from "../../src/props/modelled/sky";
import tale from "../play/tales/without-going-there.json" with { type: "json" };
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
const SCALE = 11;
const tones = Object.fromEntries(
	Array.from({ length: SCALE }, (_, i) => [
		`tone${i}`,
		sign(`数える音 ${i + 1}`, "One soft note of a marimba", 1.2, -31),
	]),
);
type Deed = readonly [event: string, clip: string, after: number];
/** The second at which a part comes to be seen. */
const seen = (plays: Plays, part: string) =>
	plays[part]!.keys.find((key) => key.seen)!.at;
/** Notes that go up from the lowest to the highest as these parts come. */
const counted = (event: string, plays: Plays, parts: readonly string[]) =>
	parts.map((part, i): Deed => [
		event,
		`tone${Math.round((i * (SCALE - 1)) / Math.max(1, parts.length - 1))}-1`,
		seen(plays, part),
	]);
const named = (name: string, many: number, from = 0) =>
	Array.from({ length: many }, (_, i) => `${name}-${i + from}`);
/** One note for one thing. */
const note = (
	event: string,
	plays: Plays,
	part: string,
	tone: number,
): Deed => [event, `tone${tone}-1`, seen(plays, part)];
/** How far the finger jumps is how far these two are from each other: less, when the arm is stretched out. */
const jumps = (near: boolean) =>
	blinks
		.hand!.keys.slice(1)
		.filter(({ size }) => (size === 1) === near)
		.map(({ at, to }): Deed => [
			"one-eye comeOpen",
			`tone${near ? (to![0] < 0 ? 0 : 5) : to![0] < 0 ? 3 : 4}-1`,
			at,
		])
		// (Nobody is to hear it all the time that it goes on.)
		.slice(0, 4);

export const withoutGoingThere = taleScore("without-going-there", tale, {
	walks: ["temple-veranda", "slabs", "herring-floor", "gravel", "grass"],
	sounds: {
		home,
		crickets: csound(
			around("夜の虫", "A few crickets in a quiet garden at night", -41),
		),
		wind: csound(around("外の風", "A low soft wind over an open place", -41)),
		sea: csound(around("遠い海", "Calm sea waves far away", -41)),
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
		meet: sign(
			"二本の線が出会う",
			"High notes going down and low notes going up until they meet",
			10.2,
			-24,
			{ alone: true },
		),
		sway: sign(
			"線がずれて、もどる",
			"Notes of a harp going apart and back",
			3.4,
			-27,
		),
		fill: sign(
			"月まで、いっぱいになる",
			"A marimba running up very fast",
			3.2,
			-28,
		),
		dark: sign(
			"太陽が、かくれる",
			"A deep dark cinematic low boom fading slowly into silence",
			5,
			-26,
			{ above: 25, alone: true },
		),
		bend: once(
			"模型の地面が曲がる",
			"A wooden plank slowly bending and creaking",
			4,
			-30,
			{ above: 120, takes: 3 },
		),
		boat: once(
			"舟で南へ行く",
			"A small wooden boat creaking on gentle water",
			5,
			-32,
			{ above: 100, takes: 3 },
		),
		"music-moon": tune("月と影", "harp, celesta and distant strings", 75, 72),
		"music-round": tune(
			"いつも丸い影",
			"a low clarinet and vibraphone, a silent experiment",
			97,
			76,
		),
		"music-red": tune("赤い月", "harp, celesta and distant strings", 49, 72),
		"music-sea": tune(
			"昔の海の町",
			"lyre, flute and a light frame drum, seven to a bar",
			87,
			88,
		),
		"music-bends": tune(
			"わけを考える",
			"marimba and plucked strings, one step more in every bar",
			54,
			100,
		),
		"music-angle": tune(
			"影の角度",
			"lyre, flute and a light frame drum, seven to a bar",
			35,
			88,
		),
		"music-steps": tune(
			"一つずつ測る",
			"walking plucked strings and marimba, five to a bar",
			88,
			116,
		),
		"music-eyes": tune(
			"片目ずつ",
			"piano, marimba and guitar, a gentle question",
			65,
			92,
		),
		"music-eclipse": tune(
			"二つの日食",
			"plucked strings and a light ticking pulse, investigation",
			112,
			96,
		),
		"music-lines": tune(
			"月までの線",
			"walking plucked strings and marimba, five to a bar",
			101,
			116,
		),
		"music-doubt": tune(
			"まだ、終わりではない",
			"cello and piano, patient and warm",
			77,
			72,
		),
		"music-nearer": tune(
			"本当の答えへ",
			"two pulses that come together and brighten",
			70,
			100,
		),
		"music-coin": tune(
			"五円玉の月",
			"harp, celesta and distant strings",
			57,
			72,
		),
		"music-row": tune(
			"月をならべる",
			"marimba and plucked strings, one thing after the other",
			77,
			100,
		),
		"music-home": tune(
			"行かずに測る",
			"piano, strings and horn, warm, coming home",
			31,
			84,
		),
	},
	scenes: {
		eclipse: { around: ["crickets-1"], music: ["music-moon-1"] },
		"round-shadow": { around: ["wind-1"], music: ["music-round-1"] },
		"all-in-shadow": { around: ["crickets-1"], music: ["music-red-1"] },
		librarian: { around: ["sea-1"], music: ["music-sea-1"] },
		"no-shadow": { around: ["wind-1"], music: ["music-sea-1"] },
		"a-shadow": { around: ["sea-1"], music: ["music-sea-1"] },
		bends: { around: ["home-1"], music: ["music-bends-1"] },
		"one-of-fifty": { around: ["sea-1"], music: ["music-angle-1"] },
		"times-fifty": { around: ["home-1"], music: ["music-steps-1"] },
		"one-eye": { around: ["home-1"], music: ["music-eyes-1"] },
		"two-towns": { around: ["sea-1"], music: ["music-eclipse-1"] },
		"right-and-left": { around: ["home-1"], music: ["music-eclipse-1"] },
		triangle: { around: ["crickets-1"], music: ["music-lines-1"] },
		"not-yet": { around: ["sea-1"], music: ["music-doubt-1"] },
		thirty: { around: ["crickets-1"], music: ["music-nearer-1"] },
		"moon-in-coin": { around: ["crickets-1"], music: ["music-coin-1"] },
		"moon-size": { around: ["crickets-1"], music: ["music-row-1"] },
		"same-answer": { around: ["crickets-1"], music: ["music-home-1"] },
	},
	deeds: [
		// They go, and are back.
		["「着いたのは、二千二百年以上前", "past-1", 0],
		["「想像の中なら、ひとっとび", "past-1", 0],
		["「今の夜に、帰って来ました", "back-1", 0],
		["「もう一度、昔のアレクサンドリア", "past-1", 0],
		["「部屋へもどって来たよ", "back-1", 0],
		["「もう一度、想像の中へ。エラトステネス", "past-1", 0],
		["「今の部屋に、もどりました", "back-1", 0],
		["「もう一度、想像の中へ。ヒッパルコスが", "past-1", 0],
		["「今の広場で、二つの答えを", "back-1", 0],
		// The stars that come up over the sea.
		["「舟で何日も、南へ", "boat-2", 0.6],
		...[7, 8, 9, 10].map((tone, i): Deed => [
			"round-shadow comeOpen south-sky",
			`tone${tone}-1`,
			4.6 + 2 * i,
		]),
		["all-in-shadow comeOpen", "dark-1", 4.2],
		// The shadow that is gone, and the one that stays.
		["「消えた！", "fits-1", 0],
		["「止まった。影が", "tone0-1", 0],
		["bends comeOpen", "bend-3", 0.2],
		note("one-of-fifty comeOpen", aFiftieth, "one", 0),
		note("one-of-fifty comeOpen", aFiftieth, "circle", 7),
		...counted("times-fifty comeOpen", allFifty, [
			...named("one", 4, 1),
			...named("five", 9),
		]),
		note("times-fifty comeOpen", allFifty, "width", 2),
		...["laid-0", "laid-1", "laid-2"].map((part, i) =>
			note("times-fifty comeOpen", allFifty, part, 5 + i),
		),
		...jumps(true),
		...jumps(false),
		["two-towns comeOpen sun-hidden", "dark-1", 5.6],
		note("right-and-left comeOpen", bothTowns, "night", 2),
		note("right-and-left comeOpen", bothTowns, "level", 7),
		// Where the two lines meet; and Earth after Earth on the way there.
		["triangle comeOpen", "meet-1", 0.4],
		...counted("triangle comeOpen", triangle, named("globe", 38).reverse()),
		["triangle comeOpen", "fits-1", seen(triangle, "first")],
		...counted(
			"not-yet comeOpen table-of-lengths",
			longer,
			named("line", 5),
		).slice(1),
		note("not-yet comeOpen shadow-again", compared, "wide-near", 1),
		note("not-yet comeOpen shadow-again", compared, "wide-far", 6),
		note("thirty comeOpen", thirty, "second", 5),
		["thirty comeOpen", "fill-1", seen(thirty, "globe-0")],
		["thirty comeOpen", "sway-1", thirty.upper!.keys[2]!.at],
		["moon-in-coin comeOpen coin", "fits-1", 2.8],
		...counted("moon-size comeOpen ten-each", tenEach, named("hole", 10)),
		note("moon-size comeOpen ten-each", tenEach, "ball", 2),
		...counted("moon-size comeOpen ten-each", tenEach, named("each", 10)),
		...counted("moon-size comeOpen rows", rows, named("ten", 11)),
		...counted("moon-size comeOpen rows", rows, named("three", 10)),
		note("moon-size comeOpen rows", rows, "one", 7),
		["moon-size comeOpen rows", "fits-1", seen(rows, "pair")],
	],
});
