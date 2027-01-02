/**
 * How the tale of the letters that nobody could read (../play/tales/unread-letters.json) is heard. Each of the eleven
 * sounds that are found has a note of its own: where the same picture comes again, the same note does, at the second at
 * which it is seen (../../src/props/modelled/signs.ts).
 */
import type { Plays } from "../../src/props/modelled/playing";
import {
	alexander,
	filled,
	firstName,
	fourRead,
	inOneGo,
	pictures,
	ringsLight,
	saysName,
	talkedOver,
	uncovered,
	wallLights,
} from "../../src/props/modelled/signs";
import tale from "../play/tales/unread-letters.json" with { type: "json" };
import { fallOn } from "./common";
import { around, music, once } from "./kinds";
import type { Sound } from "./score";
import { taleScore } from "./tale";

/** Made with Csound, and not by LARM (as in ./fourth-launch.ts): laid beside the script before ../sound.ts is run. */
const csound = (sound: Sound): Sound => ({ ...sound, takes: 1 });
const tune = (means: string, prompt: string, seconds: number, bpm: number) =>
	csound(
		music(
			`BGM（${means}）`,
			`instrumental film score, quiet historical drama about a riddle, ${prompt}, no vocals`,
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

/** The sounds in the order in which they are found: the first has the lowest note of two octaves of five. */
const FOUND = ["P", "T", "M", "I", "O", "L", "S", "K", "E", "A", "R"] as const;
type Letter = (typeof FOUND)[number];
const tones = Object.fromEntries(
	FOUND.map((letter, i) => [
		`tone${i}`,
		sign(`${letter} の音`, "One soft note of a marimba", 1.2, -31),
	]),
);
type Deed = readonly [event: string, clip: string, after: number];
const noteOf = (letter: Letter) => `tone${FOUND.indexOf(letter)}-1`;
/** The seconds at which a part comes to be seen. */
const seen = (plays: Plays, part: string) =>
	plays[part]!.keys.filter((key) => key.seen).map(({ at }) => at);
/** What is read, by the parts that show it: of two in one part the second is heard right after the first. */
const read = (event: string, plays: Plays, parts: Record<string, Letter[]>) =>
	Object.entries(parts).flatMap(([part, letters]) =>
		letters.map((letter, i): Deed => [
			event,
			noteOf(letter),
			seen(plays, part)[0]! + i * 0.35,
		]),
	);
/** Notes that go up, one for each of these seconds. */
const counted = (event: string, at: readonly number[]) =>
	at.map((after, i): Deed => [event, `tone${i}-1`, after]);

export const unreadLetters = taleScore("unread-letters", tale, {
	walks: ["oak-floor", "herring-floor", "slab-floor", "sand", "sand-road"],
	sounds: {
		night: around(
			"夜の部屋",
			"A quiet old wooden room late at night, one clock ticking slowly far away",
			-42,
		),
		court: around(
			"カイロの昼",
			"A quiet stone courtyard in an old Egyptian town by day, a few sparrows and far away voices",
			-40,
		),
		wind: csound(around("石の中の風", "A low soft wind over stone", -40)),
		river: csound(
			around("川岸の水", "Small waves of a wide river on a sandy shore", -39),
		),
		street: around(
			"窓の外の通り",
			"A quiet old city street far below a closed window, one horse carriage passing far away",
			-42,
		),
		crowd: around(
			"広間の人たち",
			"Quiet murmur of a few visitors in a very large old stone hall, long echo",
			-42,
		),
		...tones,
		pen: once(
			"羽根ペンで書く",
			"A quill pen scratching on rough paper",
			3,
			-32,
			{ above: 200, takes: 3 },
		),
		page: once(
			"紙を手に取る",
			"One thick old paper page being turned",
			1.4,
			-30,
			{
				above: 150,
				takes: 2,
			},
		),
		roller: once(
			"ローラーで押す",
			"A heavy rubber roller being rolled slowly over paper on a stone",
			2.4,
			-29,
			{ above: 80, takes: 3 },
		),
		peel: once(
			"紙をはがす",
			"A large sheet of damp paper being peeled slowly off a stone",
			3,
			-26,
			{ above: 150, takes: 3 },
		),
		chisel: once(
			"石にきざむ",
			"A small hammer tapping a chisel on stone three times",
			2,
			-28,
			{ above: 150, takes: 3 },
		),
		door: once("とびらが開く", "A wooden door thrown open quickly", 1.2, -24, {
			above: 80,
			takes: 2,
		}),
		papers: once(
			"紙のたばを置く",
			"A stack of papers dropped on a wooden floor",
			0.9,
			-23,
			{ above: 100, takes: 2 },
		),
		fall: fallOn.wood,
		fits: sign(
			"ぴったり合う",
			"Two high clear chimes, one after the other",
			2,
			-27,
			{ above: 200 },
		),
		dark: sign(
			"絵の文字が、読めなくなる",
			"A deep dark cinematic low boom fading slowly into silence",
			5,
			-26,
			{ above: 25, alone: true },
		),
		end: csound({
			means: "おしまい",
			task: "music",
			prompt:
				"two last warm chords, very short musical sting, soft piano and strings, no vocals",
			seconds: 5,
			takes: 1,
			loud: -24,
			goes: { once: 4 },
			above: 60,
			alone: true,
		}),
		"music-alone": tune(
			"一人ごとの言葉",
			"cello and piano, a patient warm evening",
			74,
			72,
		),
		"music-stone": tune(
			"白く写った文字",
			"piano, marimba and guitar, a gentle question",
			63,
			92,
		),
		"music-last": tune(
			"最後の文字",
			"a lonely cello, few notes of a piano",
			51,
			60,
		),
		"music-lion": tune(
			"坂と、ライオン",
			"a bassoon on tiptoe and plucked strings, puzzled",
			63,
			100,
		),
		"music-first": tune(
			"はじめの音",
			"marimba and plucked strings, thoughts that add up",
			72,
			88,
		),
		"music-stuck": tune(
			"たしかめられない",
			"a low clarinet that asks and stops before the answer",
			29,
			76,
		),
		"music-island": tune(
			"島の石の柱",
			"lyre, flute and a light frame drum, seven to a bar",
			45,
			88,
		),
		"music-try": tune(
			"五番目の絵",
			"plucked strings and a light ticking pulse",
			54,
			96,
		),
		"music-same": tune(
			"同じ音、同じ絵",
			"a small pattern that repeats",
			72,
			92,
		),
		"music-fill": tune(
			"残りをうめる",
			"walking plucked strings and marimba, five to a bar",
			96,
			116,
		),
		"music-lock": tune(
			"さびた、かぎ穴",
			"calm and sure piano and strings",
			42,
			84,
		),
		"music-older": tune(
			"もっと昔の王たち",
			"harp, celesta and distant strings at night",
			43,
			72,
		),
		"music-count": tune(
			"数えてみる",
			"marimba and plucked strings, one thing after the other",
			61,
			100,
		),
		"music-sun": tune(
			"太陽の名前",
			"harp and strings that open wide, then quiet",
			82,
			72,
		),
		"music-gate": tune(
			"砂にうまった神殿",
			"a lone clarinet, few notes of a guitar and low strings",
			32,
			72,
		),
		"music-temple": tune(
			"砂の中の神殿",
			"clarinet and oboe that answer each other, strings and horn that open wide",
			46,
			72,
		),
		"music-read": tune(
			"読めますか",
			"piano, marimba and guitar, a gentle question",
			48,
			92,
		),
		"music-beside": tune(
			"となりに、並べる",
			"horn, strings and harp, warm, coming home",
			38,
			80,
		),
	},
	scenes: {
		"talking-alone": { around: ["night-1"], music: ["music-alone-1"] },
		"white-letters": { around: ["court-1"], music: ["music-stone-1"] },
		"the-last-sign": {
			around: ["wind-1", "river-1"],
			music: ["music-last-1"],
		},
		"slope-lion-leaf": { around: [], music: ["music-lion-1"] },
		"the-first-sound": { around: ["street-1"], music: ["music-first-1"] },
		"the-same-name": { around: ["street-2"], music: ["music-stuck-1"] },
		"the-broken-stone": { around: ["crowd-1"], music: ["music-stuck-1"] },
		"another-name": { around: ["river-1"], music: ["music-island-1"] },
		"the-fifth-picture": { around: ["street-2"], music: ["music-try-1"] },
		"the-same-sound": { around: ["street-2"], music: ["music-same-1"] },
		"the-mouth": { around: ["night-1"], music: ["music-fill-1"] },
		// (He is to be heard alone.)
		"i-have-it": { around: ["street-1"], music: [] },
		"the-rusty-lock": { around: ["crowd-2"], music: ["music-lock-1"] },
		"the-older-kings": { around: ["night-2"], music: ["music-older-1"] },
		counting: { around: ["street-2"], music: ["music-count-1"] },
		"the-suns-name": { around: ["night-2"], music: ["music-sun-1"] },
		"the-gate-in-the-sand": {
			around: ["wind-1"],
			music: ["music-gate-1"],
		},
		"the-temple-in-the-sand": {
			around: ["wind-1"],
			music: ["music-temple-1"],
		},
		"can-you-read-it": { around: ["crowd-2"], music: ["music-read-1"] },
		"side-by-side": { around: ["night-2"], music: ["music-beside-1"] },
	},
	deeds: [
		["talking-alone use", "pen-1", 0.6],
		["「石にインクをぬって", "roller-1", 1.6],
		["white-letters comeOpen", "peel-1", 0.3],
		["「分かっている中で、", "chisel-1", 0],
		["the-last-sign light gloom", "dark-1", 0.2],
		...counted("slope-lion-leaf comeOpen", seen(pictures, "points")),
		...read("the-first-sound comeOpen", fourRead, {
			"said-pt": ["P", "T"],
			"said-mi": ["M", "I"],
		}),
		...counted(
			"another-name comeOpen",
			["ring-0", "ring-1"].flatMap((it) => seen(ringsLight, it)),
		),
		["「クレオパトラだろう。", "pen-2", 3.4],
		["「一八二二年。柱の写しが", "page-1", 0.4],
		...read("the-fifth-picture comeOpen", firstName, {
			"said-o": ["O"],
			"said-l": ["L"],
			"said-s": ["S"],
		}),
		...read("the-same-sound comeOpen", uncovered, {
			"pair-p": ["P"],
			"pair-o": ["O"],
			"pair-l": ["L"],
		}),
		// (Each slip of paper as it comes off.)
		...["slip-5", "slip-4", "slip-2", "slip-rest"].map((slip): Deed => [
			"the-same-sound comeOpen",
			"page-2",
			uncovered[slip]!.keys[1]!.at,
		]),
		["「まったく、同じだ", "fits-1", 1.4],
		...read("the-mouth comeOpen rings-all", filled, {
			"more-ke": ["K", "E"],
			"more-a": ["A"],
			"pair-t": ["T"],
			"more-r": ["R"],
		}),
		["「一人で話していたあの言葉と", "fits-1", 2.4],
		...read("the-mouth comeOpen alexander", alexander, {
			known: ["A", "L", "S", "E", "T", "R"],
		}),
		["the-mouth comeOpen alexander", "fits-1", seen(alexander, "whole")[0]!],
		["i-have-it walk champ", "door-1", 0],
		["i-have-it putDown", "papers-1", 0.1],
		["i-have-it startle champ", "fall-1", 1],
		["「たしかなのは、九月", "page-2", 0.2],
		["the-rusty-lock comeOpen", "fits-1", 1.6],
		["the-rusty-lock comeOpen", "door-1", 2.3],
		...read("the-suns-name comeOpen king-long", talkedOver, {
			ends: ["S", "S"],
			sun: ["R"],
			middle: ["M"],
		}),
		[
			"the-suns-name comeOpen king-long",
			"fits-1",
			seen(talkedOver, "whole")[0]!,
		],
		...counted(
			"the-temple-in-the-sand comeOpen",
			Array.from(
				{ length: 9 },
				(_, i) => seen(wallLights, `lit-${i}`)[0]!,
			).sort((a, b) => a - b),
		),
		...(["M", "I", "S", "A", "K", "I"] as const).map((letter, i): Deed => [
			"can-you-read-it comeOpen",
			noteOf(letter),
			seen(saysName, `said-${i}`)[0]!,
		]),
		...read("side-by-side comeOpen", inOneGo, {
			sun: ["R"],
			middle: ["M"],
			ends: ["S", "S"],
		}),
		["side-by-side comeOpen", "fits-1", seen(inOneGo, "whole")[0]!],
		["side-by-side light gloom", "end-1", 0.2],
	],
});
