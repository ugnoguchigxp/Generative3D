/** How the rocket that flew at the fourth try (../play/tales/fourth-launch.json) is heard. */
import tale from "../play/tales/fourth-launch.json" with { type: "json" };
import { cheer, ring, rocket } from "./common";
import { around, music, once } from "./kinds";
import type { Sound } from "./score";
import { taleScore } from "./tale";

/**
 * Made with Csound, and not by LARM: one take each, laid beside the script before ../sound.ts is run (it makes only what
 * is not there). What is asked for in words here tells ./like.ts what it should sound like, and LARM if it is missing.
 */
const csound = (sound: Sound): Sound => ({ ...sound, takes: 1 });
/** What it is played with: a film about something that happened, and nothing to laugh at. */
const film =
	"instrumental film score, modern documentary drama, piano, strings and soft analog synth pulse, serious, no vocals";
export const fourthLaunch = taleScore("fourth-launch", tale, {
	walks: ["carpet-floor", "painted-floor", "sand"],
	sounds: {
		room: csound(
			around(
				"管制室",
				"A quiet control room with soft computer hum and faint beeps",
				-38,
			),
		),
		hold: csound(
			around(
				"輸送機の中",
				"Inside a military cargo plane in flight, a steady low engine drone",
				-35,
			),
		),
		beach: csound(
			around("島の浜辺", "Small waves on a quiet tropical beach at dusk", -37),
		),
		night: csound(
			around(
				"夜中の部屋",
				"A low quiet electrical hum in a dark room at night",
				-42,
			),
		),
		hall: csound(
			around("工場", "A large ventilation fan droning steadily in a hall", -39),
		),
		rocket,
		cheer,
		ring,
		drone: csound(
			once(
				"エンジンが止まった後",
				"A deep dark cinematic low boom fading slowly into silence",
				5,
				-24,
				{ above: 25, takes: 3, alone: true },
			),
		),
		splash: once(
			"海へ落ちる",
			"A heavy object crashing into the sea with one huge splash",
			2.6,
			-22,
			{ takes: 3 },
		),
		chopper: once(
			"ヘリコプター",
			"A helicopter flying past overhead",
			4.6,
			-29,
			{ takes: 2 },
		),
		nut: once(
			"ナットを置く",
			"A small metal nut dropped on a wooden table",
			1,
			-23,
			{ above: 150, takes: 3 },
		),
		whirl: csound(
			once(
				"ロケットが回る",
				"A big object spinning faster and faster with a whooshing sound",
				2.6,
				-22,
				{ takes: 3 },
			),
		),
		slosh: once(
			"液が揺れる",
			"Water sloshing back and forth in a big metal tank",
			5,
			-25,
			{ takes: 3 },
		),
		static: csound(
			once(
				"映像が切れる",
				"Television static noise, soft steady white noise hiss",
				7,
				-33,
				{ above: 150, takes: 2, alone: true },
			),
		),
		clang: once(
			"ロケットが追突する",
			"Two big metal tanks colliding with one loud clang",
			1.6,
			-19,
		),
		dent: once(
			"機体がへこむ",
			"A big metal sheet buckling with one loud bang",
			1.6,
			-19,
			{ takes: 3 },
		),
		creak: once(
			"機体がきしむ",
			"A metal ship hull groaning and creaking under pressure",
			4,
			-26,
			{ takes: 3 },
		),
		guitar: {
			means: "だれかのギター",
			task: "music",
			prompt:
				"solo acoustic guitar, relaxed quiet strumming by one person, intimate and dry, no drums, no bass, no vocals",
			seconds: 22,
			bpm: 84,
			takes: 1,
			loud: -31,
			goes: { once: 22 },
			alone: true,
		},
		wrench: once(
			"ナットを回す",
			"A wrench turning a stiff metal nut with short squeaks",
			3,
			-25,
			{ above: 150, takes: 3 },
		),
		hiss: once(
			"空気が入る",
			"Air rushing through a valve with a loud hiss",
			2.4,
			-23,
			{ above: 200 },
		),
		drag: once(
			"引きずられる",
			"Something heavy dragged over a rough metal floor",
			2.8,
			-23,
		),
		pop: once(
			"元の形に戻る",
			"A dented metal can popping back into shape",
			1,
			-18,
			{ takes: 3 },
		),
		clunk: once(
			"切り離し",
			"A heavy mechanical latch releasing with a clunk",
			1.4,
			-20,
		),
		heart: csound(
			once("待つ五秒", "A slow deep heartbeat", 5, -24, {
				above: 25,
				takes: 3,
				alone: true,
			}),
		),
		ignite: csound(
			once(
				"上の段に火がつく",
				"A big gas burner igniting with a deep whoosh",
				2.2,
				-23,
				{ takes: 3 },
			),
		),
		"music-climb": csound(
			music(
				"BGM（上がっていくロケット）",
				`${film}, hopeful and tense, a steady pulse that slowly climbs`,
				60,
				104,
			),
		),
		"music-loss": csound(
			music(
				"BGM（散らばった夢）",
				`${film}, a lonely cello over slow piano chords, loss, then a little resolve`,
				50,
				66,
			),
		),
		"music-why": csound(
			music(
				"BGM（わけを探す）",
				`${film}, curious and thoughtful investigation, plucked strings and a light ticking pulse`,
				90,
				96,
			),
		),
		"music-stand": csound(
			music(
				"BGM（あきらめない）",
				`${film}, sad and quiet at first, one held low string, then growing determination`,
				64,
				72,
			),
		),
		"music-clock": csound(
			music(
				"BGM（八週間）",
				`${film}, a ticking clock pulse, urgent, a countdown has begun`,
				48,
				120,
			),
		),
		"music-race": csound(
			music(
				"BGM（空の上の十分）",
				`${film}, hectic and urgent, driving low strings ostinato, racing against the clock`,
				118,
				140,
			),
		),
		"music-dark": csound(
			music(
				"BGM（まっ暗な中）",
				`${film}, very quiet suspense, tremolo low strings and a slow heartbeat drum`,
				56,
				60,
			),
		),
		"music-work": csound(
			music(
				"BGM（島の仕事）",
				`${film}, busy teamwork, forward moving pulse, bright and determined`,
				52,
				118,
			),
		),
		"music-orbit": csound(
			music(
				"BGM（地球を回る道）",
				`${film}, relief and wonder, warm strings rising over a gentle piano, a quiet triumphant ending`,
				90,
				84,
			),
		),
	},
	scenes: {
		"first-pad": { around: ["beach-1"], music: [] },
		"first-fall": { around: ["room-1"], music: ["music-climb-1"] },
		reef: { around: ["beach-1"], music: ["music-loss-1"] },
		nut: { around: ["hall-1"], music: ["music-why-1"] },
		second: { around: ["room-1"], music: ["music-climb-1"] },
		sway: { around: ["hall-1"], music: ["music-why-1"] },
		eleventh: { around: ["hall-1"], music: ["music-why-1"] },
		third: { around: ["hall-1"], music: ["music-climb-1"] },
		door: { around: ["hall-1"], music: ["music-stand-1"] },
		"eight-weeks": { around: ["room-1"], music: ["music-clock-1"] },
		"why-three": { around: ["hall-1"], music: ["music-why-1"] },
		aboard: { around: ["hold-1"], music: ["music-race-1"] },
		inside: { around: ["hold-1"], music: ["music-dark-1"] },
		legs: { around: ["hold-1"], music: ["music-dark-1"] },
		pops: { around: ["hold-1"], music: [] },
		"three-am": { around: ["night-1"], music: [] },
		strip: { around: ["beach-1"], music: ["music-work-1"] },
		"fourth-pad": { around: ["beach-1"], music: [] },
		five: { around: ["room-1"], music: [] },
		orbit: { around: ["hall-1"], music: ["music-orbit-1"] },
	},
	deeds: [
		["first-pad comeOpen", "rocket-1"],
		["「打ち上げから、三十四秒", "drone-1", 3],
		["「島のすぐそばの", "splash-1", 2.4],
		["「およそ三十分後", "chopper-1", 0.6],
		["nut pickUp", "nut-3"],
		["「宇宙だ！", "cheer-1", 0.8],
		["second comeOpen", "whirl-1"],
		["sway comeOpen", "slosh-1", 0.5],
		["third comeOpen", "static-1", 1.2],
		["why-three comeOpen", "clunk-1", 2],
		["why-three comeOpen", "clang-1", 14.7],
		["「若い技術者の", "guitar-1"],
		["aboard comeOpen", "dent-1", 0.1],
		["「ロケットが、空きかん", "dent-2", 3.4],
		["「でも、ロケットの中へ", "creak-1"],
		["「ダンは、ロケットの、つなぎ目", "creak-2", 5],
		["inside use", "wrench-1", 1],
		["「しゅう、と", "hiss-1", 0.4],
		["「約束どおり", "drag-1", 1.6],
		["pops comeOpen", "pop-1", 0.05],
		["pops comeOpen", "pop-2", 1.5],
		["pops comeOpen", "pop-3", 2.9],
		["「その夜、カリフォルニア", "ring-1"],
		["strip use", "wrench-3", 1],
		["fourth-pad comeOpen", "rocket-2"],
		["five comeOpen", "heart-1", 0.8],
		["「離れた！", "clunk-2"],
		["「上の段に、火", "ignite-1", 0.4],
		["「行け！", "cheer-2", 0.8],
	],
});
