/** How the tower that runs away, the two ships and the pendulums (../play/tales/show-me-it-moves.json) are heard. */
import tale from "../play/tales/show-me-it-moves.json" with { type: "json" };
import { around, music, once } from "./kinds";
import type { Sound } from "./score";
import { taleScore } from "./tale";

/** Made with Csound, and not by LARM (as in ./fourth-launch.ts): laid beside the script before ../sound.ts is run. */
const csound = (sound: Sound, takes = 1): Sound => ({ ...sound, takes });
/** What it is played with: a question that is asked for three hundred years. */
const film =
	"instrumental film score, quiet historical drama about a question, piano, strings, clarinet and harp, curious and warm, no vocals";
const tune = (means: string, prompt: string, seconds: number, bpm: number) =>
	csound(music(`BGM（${means}）`, `${film}, ${prompt}`, seconds, bpm));

export const showMeItMoves = taleScore("show-me-it-moves", tale, {
	walks: [
		"grass",
		"dark-floor",
		"checked-floor",
		"clay-pavers",
		"slab-floor",
		"herring-floor",
	],
	sounds: {
		meadow: around(
			"野原",
			"A wide green meadow by day with a light breeze and a few small birds far away",
			-36,
		),
		wind: csound(
			around("窓の外の風", "A low soft wind outside a closed window", -42),
		),
		ship: around(
			"船の部屋",
			"Inside a small wooden cabin of an old sailing ship, soft creaking of timber, water lapping outside the hull",
			-35,
		),
		crowd: around(
			"大広間の人たち",
			"Quiet murmur of a few visitors in a very large old stone hall, long echo",
			-41,
		),
		platform: around(
			"今の駅のホーム",
			"A small railway platform outdoors in the morning, birds, a distant announcement chime, nobody speaking",
			-39,
		),
		rush: csound(
			once("塔が走り去る", "One huge rush of air going by", 1.6, -20, {
				above: 30,
			}),
		),
		boulder: csound(
			once("石が落ちる", "A heavy stone hitting the ground", 1.8, -22, {
				above: 30,
			}),
		),
		page: once("本", "One thick old paper page being turned slowly", 1.6, -30, {
			above: 150,
			takes: 2,
		}),
		pen: once(
			"羽根ペンで書く",
			"A quill pen scratching on rough paper",
			3,
			-32,
			{ above: 200, takes: 3 },
		),
		drip: once(
			"しずくが落ちる",
			"One single small water drop falling into a narrow bottle half full of water, a clear round plink",
			0.7,
			-25,
			{ above: 250, takes: 3 },
		),
		shutters: once(
			"窓の戸が開く",
			"Two small wooden window shutters creaking open quickly on old hinges",
			1.6,
			-24,
			{ above: 120, alone: true },
		),
		sea: csound(
			once("流れる海", "Waves of the sea going by a sailing ship", 12, -31, {
				above: 60,
			}),
		),
		bell: csound(
			once("遠い教会の鐘", "A church bell ringing far away", 8, -33, {
				above: 60,
			}),
		),
		boom: csound(
			once(
				"静まり返る",
				"A deep dark cinematic low boom fading slowly into silence",
				5,
				-27,
				{ above: 25, alone: true },
			),
		),
		kneel: once(
			"ひざをつく",
			"An old man in heavy cloth kneeling down on a stone floor, rustling cloth and one soft knock",
			1.6,
			-29,
			{ above: 80, takes: 2 },
		),
		flame: once(
			"糸の下で火がともる",
			"A single small candle flame catching with a tiny soft flutter",
			1.4,
			-30,
			{ above: 150, takes: 2 },
		),
		snap: once(
			"糸が切れる",
			"One thin thread snapping softly under tension",
			0.5,
			-25,
			{ above: 150, takes: 3 },
		),
		swing: once(
			"振り子が通る",
			"One slow heavy metal ball swinging past on a long wire, a soft low swoosh of air",
			1.6,
			-31,
			{ above: 50, takes: 3 },
		),
		table: once(
			"台が回る",
			"An old wooden wheel creaking softly as it is turned slowly by hand, close and quiet",
			6,
			-33,
			{ above: 60, takes: 2 },
		),
		sand: once(
			"砂の山がくずれる",
			"A small heap of wet sand crumbling softly onto wood",
			1.2,
			-24,
			{ above: 150, takes: 3 },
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
		"music-tower": tune("塔の石", "a simple curious question", 60, 84),
		"music-shore": tune("船から見る岸", "wide and calm strings", 66, 60),
		"music-letter": tune(
			"見せてもらうまでは",
			"a low clarinet that asks and stops before the answer",
			84,
			76,
		),
		"music-book": tune("一冊の本", "a warm patient evening mood", 54, 72),
		"music-ship": tune("二つの船", "a light curious waltz", 174, 120),
		"music-stone": tune("塔の石は", "thoughts that add up", 62, 88),
		"music-knees": tune("ひざをつく", "a lonely cello", 62, 60),
		"music-weight": tune("揺れる重り", "a slow piano and a cello", 52, 66),
		"music-cellar": tune(
			"地下室",
			"plucked strings and a light ticking pulse",
			68,
			96,
		),
		"music-half": tune("三十分", "very quiet suspense, low strings", 51, 60),
		"music-table": tune("机の上の地球", "a small pattern that repeats", 74, 92),
		"music-paper": tune("二枚の紙", "wide, calm and a little sad", 62, 66),
		"music-hall": tune("パンテオン", "a pulse that climbs", 40, 100),
		"music-sand": tune(
			"砂の山",
			"a low pulse that grows under three notes that stay",
			34,
			96,
		),
		"music-turns": tune(
			"回っているのは",
			"harp and strings that open wide, then quiet",
			75,
			72,
		),
		"music-rome": tune("ローマの床", "coming home, warm and wide", 47, 80),
		"music-today": tune("立っているだけで", "calm and sure", 46, 84),
		"music-last": tune("動く塔と、落ちる石", "a warm wide ending", 52, 80),
	},
	scenes: {
		"tower-rushes-off": { around: ["meadow-1"], music: ["music-tower-1"] },
		"shore-from-ship": { around: ["wind-1"], music: ["music-shore-1"] },
		"nobody-showed-me": { around: [], music: ["music-letter-1"] },
		"one-book": { around: ["wind-1"], music: ["music-book-1"] },
		"the-red-ship": { around: ["ship-1"], music: ["music-ship-1"] },
		"the-blue-ship": { around: ["ship-1"], music: ["music-ship-1"] },
		"the-stone-again": { around: ["meadow-2"], music: ["music-stone-1"] },
		"on-his-knees": { around: [], music: ["music-knees-1"] },
		"the-weight": { around: ["wind-1"], music: ["music-weight-1"] },
		"the-cellar": { around: [], music: ["music-cellar-1"] },
		"burning-the-thread": { around: [], music: [] },
		"half-an-hour": { around: [], music: ["music-half-1"] },
		"earth-on-a-table": { around: [], music: ["music-table-1"] },
		"the-invitation": { around: [], music: ["music-paper-1"] },
		"the-pantheon": { around: ["crowd-1"], music: ["music-hall-1"] },
		"the-sand": { around: ["crowd-1"], music: ["music-sand-1"] },
		"what-turns": { around: [], music: ["music-turns-1"] },
		"a-floor-in-rome": { around: ["crowd-2"], music: ["music-rome-1"] },
		"only-standing": { around: ["platform-1"], music: ["music-today-1"] },
		"all-together": { around: ["meadow-1"], music: ["music-last-1"] },
	},
	deeds: [
		["tower-rushes-off comeOpen", "rush-1"],
		["tower-rushes-off comeOpen", "boulder-1", 1.9],
		["shore-from-ship comeOpen", "page-1"],
		["nobody-showed-me light gloom", "page-2", 0.2],
		["「七十年あまり、", "bell-1", 0.4],
		["「それから、十六年。", "pen-1", 0.6],
		["「できたのは、三人の人が", "pen-2", 0.6],
		// (One falls into the bottle every 1.6 seconds from the moment that the scene begins, the first after 1.17.)
		["「船を、二つ、", "drip-1", 29.97],
		["「船を、二つ、", "drip-2", 31.57],
		["「船を、二つ、", "drip-3", 65.17],
		["「二人は、目かくし", "drip-1", 7.57],
		["「二人は、目かくし", "drip-2", 9.17],
		["「二人は、目かくし", "drip-3", 25.17],
		["「二人は、目かくし", "drip-1", 26.77],
		["「二人は、目かくし", "drip-2", 71.57],
		["「二人は、目かくし", "drip-3", 73.17],
		["the-blue-ship open", "shutters-1"],
		["the-blue-ship open", "sea-1", 0.9],
		["the-stone-again comeOpen", "boulder-1", 1.9],
		["on-his-knees gesture", "kneel-1", 0.5],
		// (He moves the candle under it, and it takes that so long to burn the thread through: `starts` in src/props/modelled/earth.ts.)
		["burning-the-thread open", "flame-1", 0.4],
		["burning-the-thread open", "snap-1", 2.6],
		["burning-the-thread open", "swing-1", 2.9],
		["burning-the-thread open", "swing-2", 4.3],
		["earth-on-a-table open", "table-1"],
		["earth-on-a-table open", "table-2", 5.6],
		["「パリの天文台への", "pen-3", 0.6],
		["the-pantheon comeOpen", "snap-2"],
		["the-pantheon comeOpen", "swing-3", 0.8],
		["the-sand comeOpen", "sand-1", 2.5],
		["what-turns comeOpen", "swing-1", 0.4],
		["what-turns comeOpen", "sand-2", 3.2],
		["what-turns comeOpen", "sand-3", 5.2],
		["what-turns comeOpen", "sand-1", 6.8],
		["「回っているのは、私たちの", "boom-1", 0.1],
		["「同じ年。ガリレオが", "bell-1", 0.2],
		["all-together comeOpen", "boulder-1", 3.4],
		["e638", "end-1", 0.2],
	],
});
