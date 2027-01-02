/**
 * How the tale of what falls together (../play/tales/falling-together.json) is heard. Whatever comes to be afloat has two
 * high notes of its own: he in the lift, the water in the station, and both of them there. The music leaves off where the
 * cup is let go and where the rope parts.
 */
import tale from "../play/tales/falling-together.json" with { type: "json" };
import { hall, home, office } from "./common";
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
/** A harp begins while nobody speaks yet: in the last second of the scene before. */
const LEADS = -0.9;

export const fallingTogether = taleScore("falling-together", tale, {
	walks: ["oak-floor", "painted-floor"],
	sounds: {
		home,
		hall,
		office,
		aloft: csound(
			around("高い所の機械の部屋", "A low steady hum of ventilation", -41),
		),
		trickles: around(
			"穴からふき出す水",
			"Water trickling steadily from a small hole into a basin",
			-34,
		),
		stops: once(
			"ふき出していた水が、はたと止まる",
			"Water trickling steadily from a small hole into a basin",
			1.5,
			-29,
			{ above: 200, takes: 2 },
		),
		past: sign("昔へ行く", "A harp glissando going up", 3, -27),
		back: sign("今へ帰る", "A harp glissando going down", 3, -27),
		afloat: sign("うく", "Two high clear chimes, one after the other", 2, -26, {
			above: 200,
		}),
		snaps: sign(
			"つなが切れて、落ちはじめる",
			"One deep hit and its long echo",
			4,
			-23,
			{ above: 30, alone: true },
		),
		upwards: sign("塔をのぼる", "Notes running up", 3.2, -28),
		passes: sign("目の前を通りすぎる", "A large swish of air", 1.6, -29),
		plate: once(
			"体重計に乗る",
			"A heavy step onto a metal bathroom scale with a clank",
			0.9,
			-26,
			{ takes: 3 },
		),
		letter: once(
			"手紙をわたす",
			"A sheet of paper rustling in a hand",
			1.1,
			-27,
			{ takes: 3 },
		),
		writes: once("ペンで書く", "A pen writing on paper", 2.4, -29, {
			above: 200,
			takes: 3,
		}),
		splash: once(
			"コップが水の中に落ちる",
			"One big water splash as something drops into a pool",
			1.4,
			-24,
			{ takes: 3 },
		),
		pops: once("玉を打ち出す", "A small cannon firing once", 1.2, -26, {
			takes: 3,
		}),
		lands: once(
			"とんで、足がゆかに着く",
			"Two shoes landing on a wooden floor after a jump",
			0.7,
			-24,
			{ takes: 3 },
		),
		"music-question": tune(
			"うく水",
			"piano, marimba, guitar and strings, a friendly question",
			56,
			92,
		),
		"music-easy": tune(
			"三分の返事",
			"bassoon and plucked strings, tiptoeing and sure of itself",
			62,
			104,
		),
		"music-scale": tune(
			"体重計",
			"marimba and plucked strings, one thing after the other",
			34,
			100,
		),
		"music-tower": tune("塔", "a pulse that climbs step by step", 26, 96),
		"music-top": tune(
			"塔のてっぺん",
			"strings and a slow piano, wide and quiet",
			44,
			66,
		),
		"music-passes": tune(
			"すれちがい",
			"harp, celesta and distant strings",
			44,
			72,
		),
		"music-cup": tune(
			"コップの実験",
			"a low clarinet and vibraphone, a silent experiment",
			40,
			76,
		),
		"music-stops": tune(
			"止まった水",
			"plucked strings and a light ticking pulse, investigation",
			44,
			96,
		),
		"music-kyoto": tune(
			"京都の講演",
			"cello and piano, patient and warm",
			32,
			72,
		),
		"music-chair": tune(
			"いすの上で",
			"notes that come in one by one, until it is clear",
			34,
			88,
		),
		"music-lift": tune(
			"エレベーター",
			"harp, celesta and distant strings, weightless",
			48,
			72,
		),
		"music-hit": tune(
			"なぜ、ぶつからない",
			"piano, marimba, guitar and strings, the question again",
			56,
			96,
		),
		"music-newton": tune(
			"ニュートンの夜",
			"lute and recorder, light and courtly",
			44,
			104,
		),
		"music-shots": tune(
			"もっと速く",
			"the same phrase again and again, each time a step higher",
			40,
			120,
		),
		"music-orbit": tune(
			"地球を回る",
			"harp and strings opening, the phrase reaches the top at last",
			50,
			80,
		),
		"music-together": tune(
			"いっしょに落ちる",
			"piano, strings and horn, the phrase of the moon comes home",
			30,
			76,
		),
		"music-letter": tune(
			"書き直した返事",
			"piano, marimba and guitar, a question that comes to rest",
			44,
			84,
		),
		"music-jump": tune(
			"一瞬なら",
			"bassoon and plucked strings, tiptoeing",
			22,
			104,
		),
		"music-you": tune(
			"あなたも",
			"horn, strings and harp, wide and calm",
			56,
			84,
		),
	},
	scenes: {
		"floating-water": { around: ["hall-1"], music: ["music-question-1"] },
		"three-minutes": { around: ["office-1"], music: ["music-easy-1"] },
		sixty: { around: ["hall-1"], music: ["music-scale-1"] },
		"tall-tower": { around: ["hall-1"], music: ["music-tower-1"] },
		"at-the-top": { around: ["aloft-1"], music: ["music-top-1"] },
		"station-passes": { around: ["aloft-1"], music: ["music-passes-1"] },
		"cup-with-a-hole": { around: ["trickles-1"], music: ["music-cup-1"] },
		"water-stops": { around: ["hall-2"], music: ["music-stops-1"] },
		kyoto: { around: ["hall-2"], music: ["music-kyoto-1"] },
		"on-the-chair": { around: ["home-1"], music: ["music-chair-1"] },
		"the-lift": { around: ["aloft-1"], music: ["music-lift-1"] },
		"will-it-hit": { around: ["hall-1"], music: ["music-hit-1"] },
		"newtons-night": { around: ["home-2"], music: ["music-newton-1"] },
		"first-shot": { around: ["hall-1"], music: ["music-shots-1"] },
		"second-shot": { around: ["hall-1"], music: ["music-shots-1"] },
		"third-shot": { around: ["hall-1"], music: ["music-shots-1"] },
		"eight-kilometres": { around: ["hall-2"], music: ["music-orbit-1"] },
		"falling-together": { around: ["aloft-1"], music: ["music-together-1"] },
		"written-again": { around: ["office-1"], music: ["music-letter-1"] },
		"one-jump": { around: ["hall-1"], music: ["music-jump-1"] },
		"you-too": { around: ["hall-1"], music: ["music-you-1"] },
	},
	deeds: [
		["floating-water comeOpen", "afloat-1", 1.2],
		["floating-water give", "letter-1", 0.5],
		["three-minutes use", "writes-1", 0.6],
		["written-again shot reply-again", "writes-2", 0.4],
		// He gets onto the scale, and up the tower.
		["sixty comeOpen", "plate-1", 0],
		["tall-tower comeOpen", "upwards-1", 0.6],
		["station-passes comeOpen", "passes-1", 0.6],
		// The cup goes down for three seconds, slowly, as it is shown, and meets the water a little before that. Beside it, the water runs on until it is let go.
		["water-stops comeOpen cup", "splash-1", 2.8],
		["water-stops comeOpen cup-beside", "stops-1", 0],
		// Long ago, and back.
		["「一九二二年十二月", "past-1", LEADS],
		["「その考えを、エレベーターで", "back-1", LEADS],
		["「イギリスの学者", "past-1", LEADS],
		["「動く絵の模型で", "back-1", LEADS],
		// The rope parts, and he comes off the floor.
		["the-lift comeOpen scale-falls", "snaps-1", 0],
		["「針は……ゼロ", "afloat-1", -0.4],
		["falling-together comeOpen", "afloat-1", 0.8],
		// Three shots.
		["first-shot comeOpen", "pops-1", 0],
		["second-shot comeOpen", "pops-2", 0],
		["third-shot comeOpen", "pops-3", 0],
		// Whoever leaps comes down after 1.2 seconds.
		["one-jump gesture", "lands-1", 1.18],
		["you-too comeOpen scale-again", "lands-2", 1.18],
		["「足がゆかをはなれたら", "lands-1", 1.18],
		["「足がゆかをはなれたら", "lands-3", 1.24],
		["「上がるときも", "lands-2", 1.18],
		["「上がるときも", "lands-1", 1.24],
		["「あなたも、宇宙", "lands-3", 1.18],
		["「あなたも、宇宙", "lands-2", 1.24],
	],
});
