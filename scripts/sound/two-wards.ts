/** How the two wards and the hands that were washed (../play/tales/two-wards.json) are heard. */
import tale from "../play/tales/two-wards.json" with { type: "json" };
import { around, music, once } from "./kinds";
import type { Sound } from "./score";
import { taleScore } from "./tale";

/** Made with Csound, and not by LARM (as in ./fourth-launch.ts): laid beside the script before ../sound.ts is run. */
const csound = (sound: Sound, takes = 1): Sound => ({ ...sound, takes });
/** What it is played with: a film of people who lost somebody, and of one who asks why. */
const film =
	"instrumental film score, quiet historical drama, piano, cello and plucked strings, serious and warm, no vocals";
const tune = (means: string, prompt: string, seconds: number, bpm: number) =>
	csound(music(`BGM（${means}）`, `${film}, ${prompt}`, seconds, bpm));
/** What is heard each time that some of the candles go out, or a mark is seen (src/props/modelled/wards.ts). */
const each = (event: string, clips: readonly string[], ...at: number[]) =>
	at.map((it, i) => [event, clips[i % clips.length]!, it] as const);
const outs = ["out-1", "out-2", "out-3"];

export const twoWards = taleScore("two-wards", tale, {
	walks: [
		"slab-floor",
		"dark-floor",
		"herring-floor",
		"stone-bridge",
		"kitchen",
	],
	sounds: {
		rain: csound(around("雨", "Steady rain falling on a stone street", -35)),
		canal: csound(
			around("運河", "Quiet water lapping against a stone quay", -36),
		),
		wind: csound(
			around("窓の外の風", "A low soft wind outside a closed window", -42),
		),
		ward: around(
			"昼の病棟",
			"Quiet murmur of a few people in a large old stone hall, distant footsteps",
			-40,
		),
		home: around(
			"夕方の台所",
			"A quiet kitchen at home in the evening, a faint refrigerator hum",
			-43,
		),
		handbell: csound(
			once(
				"司祭の鐘",
				"A small brass hand bell ringing steadily as someone walks",
				6,
				-27,
				{ above: 300 },
			),
			2,
		),
		out: csound(
			once("ろうそくが消える", "A soft breath blowing out a candle", 0.6, -25),
			3,
		),
		mark: csound(
			once(
				"手の跡が浮かぶ",
				"A soft tap on wood with a glassy chime",
				1.4,
				-26,
			),
			2,
		),
		boom: csound(
			once(
				"気づいた後",
				"A deep dark cinematic low boom fading slowly into silence",
				5,
				-26,
				{ above: 25, alone: true },
			),
		),
		heart: csound(
			once("両手を見る", "A slow deep heartbeat", 5, -25, {
				above: 25,
				alone: true,
			}),
		),
		wash: once(
			"おけで手を洗う",
			"Hands washing and splashing in a wooden tub of water",
			3,
			-27,
			{ takes: 3 },
		),
		tap: once(
			"蛇口の水",
			"Water running from a kitchen tap into a sink",
			5,
			-31,
			{ takes: 2 },
		),
		pen: once(
			"羽根ペンで書く",
			"A quill pen scratching on rough paper",
			3,
			-32,
			{ above: 200, takes: 3 },
		),
		bellset: once(
			"鐘を置く",
			"A small metal bell set down on a wooden table",
			1,
			-27,
			{ above: 150, takes: 2 },
		),
		cry: once("赤ちゃんの声", "A newborn baby cooing softly", 2, -30, {
			above: 200,
			takes: 3,
		}),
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
		"music-night": tune("雨の夜", "very quiet suspense, low strings", 40, 60),
		"music-morning": tune("熱心な先生", "a warm patient evening mood", 60, 72),
		"music-why": tune(
			"違うことをさがす",
			"curious and thoughtful investigation, plucked strings and a light ticking pulse",
			70,
			96,
		),
		"music-straw": tune(
			"わら一本",
			"a low clarinet that asks and stops before the answer",
			70,
			76,
		),
		"music-venice": tune("水の都", "wide and calm strings", 30, 66),
		"music-chair": tune("空いた椅子", "a lonely cello, loss", 54, 60),
		"music-spring": tune("春の数", "very quiet suspense, low strings", 66, 60),
		"music-water": tune("薬の水", "hopeful, a pulse that climbs", 52, 100),
		"music-october": tune("十月", "a lonely cello over slow piano", 48, 66),
		"music-again": tune("朝の入口", "warm and wide, coming home", 46, 80),
		"music-book": tune("最後の言葉", "wide and calm strings", 70, 66),
		"music-today": tune("二つの鉢", "calm and sure, a gentle ending", 72, 84),
	},
	scenes: {
		rain: { around: ["rain-1"], music: ["music-night-1"] },
		hundred: { around: [], music: [] },
		morning: { around: ["ward-1"], music: ["music-morning-1"] },
		"bell-goes": { around: ["ward-1"], music: [] },
		differences: { around: [], music: ["music-why-1"] },
		"bell-stops": { around: ["ward-1"], music: ["music-straw-1"] },
		"wrong-answer": { around: ["wind-1"], music: ["music-why-1"] },
		venice: { around: ["canal-1"], music: ["music-venice-1"] },
		"empty-chair": { around: [], music: ["music-chair-1"] },
		april: { around: ["wind-1"], music: ["music-spring-1"] },
		hands: { around: [], music: ["music-straw-1"] },
		"the-bed": { around: ["ward-1"], music: [] },
		washing: { around: ["ward-1"], music: ["music-water-1"] },
		october: { around: ["ward-1"], music: ["music-october-1"] },
		"not-one": { around: [], music: ["music-water-1"] },
		"foreigner-back": { around: [], music: ["music-venice-1"] },
		again: { around: [], music: ["music-again-1"] },
		nobody: { around: ["wind-1"], music: ["music-chair-1"] },
		"the-book": { around: ["wind-1"], music: ["music-book-1"] },
		tap: { around: ["home-1"], music: ["music-today-1"] },
	},
	deeds: [
		...each("hundred comeOpen candles-three", outs, 0.8, 1.8, 2.8),
		...each("hundred comeOpen candles-eleven", outs, 0.5, 1, 1.5, 2.1, 2.8),
		...each("wrong-answer comeOpen", outs, 0.7, 1.1, 1.5, 1.9),
		...each("wrong-answer comeOpen", outs, 4.7, 5.1, 5.5, 8.7, 9.1),
		...each("april comeOpen", outs, 0.4, 0.8, 1.2, 1.7, 2.3, 3.6),
		["not-one comeOpen candles-one-first", "out-1", 1],
		["not-one comeOpen candles-one-second", "out-2", 1],
		...each("washing comeOpen", outs, 4.4, 5, 7.8),
		...each(
			"hands comeOpen",
			["mark-1", "mark-2"],
			...Array.from({ length: 7 }, (_, i) => 1.05 + i * 0.376),
		),
		...["the-bed", "october"].flatMap((scene) =>
			each(
				`${scene} comeOpen`,
				["mark-1", "mark-2"],
				...Array.from({ length: 6 }, (_, i) => 0.6 + i * 0.7),
			),
		),
		["「司祭さまです", "handbell-1"],
		["「鐘は、お母さんたちの部屋を", "handbell-2"],
		["bell-stops putDown", "bellset-1"],
		["morning use wash", "wash-1", 0.6],
		["hands use wash", "wash-2", 0.6],
		["「お母さんの部屋に入る前に、みんな", "wash-1", 0.6],
		["「あの部屋のにおいが、消える", "wash-3", 0],
		["october use", "wash-2", 0.6],
		["empty-chair wait", "boom-1", 0.2],
		["「……ゼンメルワイス、本人", "boom-1", 1.6],
		["the-bed wait", "heart-1", 0.2],
		["the-book use", "pen-1", 0.8],
		["again use", "wash-1", 0.6],
		["「あの女の人は、赤ちゃん", "cry-1", 0.2],
		["「それから、百六十年", "tap-1", 0.8],
		["「手に付いていた物の", "tap-2", 0.6],
		["「どこが、違うんだろう", "end-1", 2],
	],
});
