/** How the boy who liked games and the homework of a thousand million years (../play/tales/game-boy-and-proteins.json) are heard. */
import tale from "../play/tales/game-boy-and-proteins.json" with { type: "json" };
import { applause, hall, office } from "./common";
import { around, music, once } from "./kinds";
import type { Sound } from "./score";
import { taleScore } from "./tale";

/**
 * Made with Csound, and not by LARM: one take each, laid beside the script before ../sound.ts is run (it makes only what
 * is not there). What is asked for in words here tells ./like.ts what it should sound like, and LARM if it is missing.
 */
const csound = (sound: Sound): Sound => ({ ...sound, takes: 1 });
const score = (
	means: string,
	prompt: string,
	seconds: number,
	bpm: number,
): Sound =>
	csound(
		music(
			`BGM（${means}）`,
			`instrumental film score, documentary, ${prompt}, no vocals`,
			seconds,
			bpm,
		),
	);

export const gameBoyAndProteins = taleScore("game-boy-and-proteins", tale, {
	walks: ["dark-floor", "carpet-floor", "oak-floor", "herring-floor"],
	sounds: {
		pub: around(
			"酒場",
			"A cosy small pub with glasses clinking softly and a fire crackling",
			-37,
		),
		hall,
		office,
		crowd: around(
			"大会の広間",
			"Many people sitting quietly in a big stone hall with a few coughs and chairs creaking",
			-36,
		),
		hum: csound(
			around(
				"夜の事務所",
				"A low quiet electrical hum in a dark room at night",
				-42,
			),
		),
		billiards: once(
			"玉突き",
			"Billiard balls breaking on a pool table",
			2,
			-22,
			{ above: 150 },
		),
		stone: once(
			"碁石を打つ",
			"A small stone placed on a wooden board with one sharp click",
			0.8,
			-18,
			{ above: 200, takes: 3 },
		),
		piece: once(
			"チェスの駒を置く",
			"A wooden chess piece set down on a wooden board with one knock",
			0.8,
			-20,
			{ above: 100, takes: 3 },
		),
		paper: once(
			"紙をめくる",
			"Someone turning over one large sheet of paper",
			1.4,
			-25,
			{ above: 200 },
		),
		click: once("電話を切る", "A computer mouse clicking once", 0.5, -22, {
			above: 200,
			takes: 3,
		}),
		tick: once("時計", "A wall clock ticking slowly in a silent room", 5, -28, {
			above: 200,
			alone: true,
		}),
		clap: applause,
		call: csound(
			once("電話が鳴る", "A modern office telephone ringing", 2.2, -24, {
				above: 150,
			}),
		),
		blip: csound(
			once("ゲームの音", "An old video game bleeping", 2.2, -27, {
				above: 200,
			}),
		),
		point: csound(
			once("初めの一点", "One soft bright marimba note", 1.4, -20, {
				above: 150,
				alone: true,
			}),
		),
		miss: csound(
			once("点を取られる", "A quiz show wrong answer buzzer", 1.4, -27),
		),
		fits: csound(
			once(
				"ぴたりと合う",
				"Two high clear bell notes chiming together",
				2.4,
				-23,
			),
		),
		fold: csound(
			once("ひもが丸まる", "Something light spinning up quickly", 2.6, -27),
		),
		fills: csound(
			once(
				"かべ全部が光る",
				"Bright bells running up a scale faster and faster",
				3.4,
				-20,
			),
		),
		low: csound(
			once(
				"音楽が消えた後の、低い音",
				"A deep dark cinematic low boom fading slowly into silence",
				5,
				-25,
				{ above: 25, alone: true },
			),
		),
		"music-strings": score(
			"二億本のひも",
			"wide quiet strings and slow piano, wonder",
			41,
			60,
		),
		"music-hall": score(
			"十時間目",
			"plucked strings and a clock like pulse, thinking",
			92,
			96,
		),
		"music-boy": score(
			"夢中な物",
			"piano, marimba and guitar, curious and gentle",
			67,
			100,
		),
		"music-pub": score(
			"酒場",
			"relaxed small jazz trio, electric piano and brushes",
			36,
			108,
		),
		"music-riddle": score(
			"ゼロが、三百個",
			"low clarinet and vibraphone, a quiet question",
			63,
			80,
		),
		"music-learns": score(
			"おぼえる機械",
			"marimba and electric piano repeating one pattern",
			79,
			104,
		),
		"music-guess": score(
			"見当",
			"one layer after the other, then it all makes sense",
			55,
			96,
		),
		"music-seoul": score(
			"囲碁の勝負",
			"low strings pulse that grows denser, tense and precise",
			87,
			100,
		),
		"music-lee": score(
			"人の一手",
			"one low string, then horns and drums, not giving up",
			33,
			72,
		),
		"music-climb": score(
			"今が、その時だ",
			"a pulse that slowly climbs, hopeful",
			75,
			104,
		),
		"music-worse": score(
			"前より、悪い",
			"a lonely cello over sparse piano",
			22,
			60,
		),
		"music-one": score(
			"十年と、三十分",
			"plucked strings and marimba walking step by step",
			70,
			92,
		),
		"music-all": score(
			"十億年の宿題",
			"harp and strings open wide, relief and wonder",
			72,
			84,
		),
		"music-prize": score("三人の化学賞", "calm warm piano and strings", 14, 80),
		"music-atlas": score(
			"九十億の地図",
			"harp and celesta over distant strings, night, wonder",
			51,
			66,
		),
		"music-home": score(
			"残っていた手",
			"horn, strings and harp, wide and calm, a warm ending",
			47,
			72,
		),
	},
	scenes: {
		strings: { around: [], music: ["music-strings-1"] },
		"a-lost-game": { around: [], music: [] },
		"full-hall": { around: ["crowd-1"], music: ["music-hall-1"] },
		"empty-hall": { around: ["hall-1"], music: ["music-hall-1"] },
		"tenth-hour": { around: ["hall-1"], music: ["music-hall-1"] },
		draw: { around: ["hall-1"], music: ["music-hall-1"] },
		"three-hundred": { around: ["crowd-1"], music: ["music-boy-1"] },
		brother: { around: ["hum-1"], music: ["music-boy-1"] },
		"one-subject": { around: ["pub-1"], music: ["music-pub-1"] },
		"three-hundred-noughts": { around: [], music: ["music-riddle-1"] },
		"nought-to-21": { around: ["office-1"], music: ["music-learns-1"] },
		"first-point": { around: ["office-1"], music: ["music-learns-1"] },
		"wins-on": { around: [], music: ["music-learns-1"] },
		"too-many": { around: [], music: ["music-guess-1"] },
		"it-felt-right": { around: ["office-1"], music: ["music-guess-1"] },
		seoul: { around: ["hall-1"], music: ["music-seoul-1"] },
		strange: { around: ["office-1"], music: ["music-seoul-1"] },
		"fifteen-minutes": { around: ["hall-1"], music: ["music-seoul-1"] },
		"i-lost": { around: ["office-1"], music: ["music-lee-1"] },
		"move-78": { around: ["hall-1"], music: ["music-lee-1"] },
		applause: { around: ["office-1"], music: [] },
		now: { around: ["hall-1"], music: ["music-climb-1"] },
		"the-same-talk": { around: ["pub-1"], music: ["music-climb-1"] },
		"first-try": { around: ["office-1"], music: ["music-climb-1"] },
		worse: { around: ["hum-1"], music: ["music-worse-1"] },
		"closing-in": { around: [], music: ["music-one-1"] },
		"ten-years": { around: ["office-1"], music: ["music-one-1"] },
		"still-dark": { around: [], music: ["music-one-1"] },
		"why-not": { around: ["office-1"], music: [] },
		"all-fold": { around: [], music: ["music-all-1"] },
		"open-map": { around: [], music: ["music-all-1"] },
		"whole-mechanism": { around: ["office-1"], music: ["music-all-1"] },
		"hung-up": { around: ["hum-1"], music: [] },
		prize: { around: ["hall-1"], music: ["music-prize-1"] },
		letters: { around: [], music: ["music-atlas-1"] },
		atlas: { around: [], music: ["music-atlas-1"] },
		"three-million": { around: ["hall-1"], music: ["music-home-1"] },
		"ten-thousand-times": { around: ["crowd-1"], music: ["music-home-1"] },
		"a-move-left": { around: ["hall-1"], music: ["music-home-1"] },
	},
	deeds: [
		["strings comeOpen string", "fold-1", 1],
		["a-lost-game comeOpen", "piece-1", 0.3],
		["tenth-hour comeOpen", "piece-2", 0.9],
		["draw comeOpen game-gives", "piece-3", 2],
		["draw comeOpen game-takes", "piece-1", 1],
		["one-subject comeOpen", "billiards-1", 0.2],
		["three-hundred-noughts comeOpen string-docks", "fits-1", 3],
		["three-hundred-noughts comeOpen string-snaps", "fold-1"],
		["nought-to-21 comeOpen", "miss-1", 2],
		["first-point comeOpen", "blip-1"],
		["first-point comeOpen", "point-1", 3],
		["it-felt-right comeOpen go-feels", "fits-1", 0.8],
		["it-felt-right comeOpen go-learns", "stone-3", 0.6],
		["seoul comeOpen", "stone-2", 0.45],
		["seoul comeOpen", "low-1", 0.5],
		["「席にもどった", "tick-1"],
		["move-78 comeOpen", "stone-3", 0.45],
		["applause feel lee glad", "clap-1"],
		["worse comeOpen pong-first", "point-1", 3],
		["ten-years comeOpen papers", "paper-1", 0.2],
		["ten-years comeOpen fits", "fits-1", 1.6],
		["all-fold comeOpen", "fills-1", 3.2],
		["「二〇二四年の十月", "call-1", -2.2],
		["「切りました", "click-1", -0.5],
		["「また、切りました", "call-1", -2.4],
		["「また、切りました", "click-2", -0.2],
		["「それでも向こうは", "call-1", -2.2],
		["a-move-left comeOpen", "piece-3", 2],
	],
});
