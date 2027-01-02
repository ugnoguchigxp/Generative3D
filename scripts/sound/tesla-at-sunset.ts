/** How a magnet turns that nobody sees (../play/tales/tesla-at-sunset.json) is heard. */
import tale from "../play/tales/tesla-at-sunset.json" with { type: "json" };
import { evening, hall } from "./common";
import { around, music, once } from "./kinds";
import { taleScore } from "./tale";

const salon =
	"instrumental, 1880s Central European salon, piano, violin, clarinet and double bass, clear melody, acoustic, no vocals";
export const teslaAtSunset = taleScore("tesla-at-sunset", tale, {
	walks: ["oak-floor", "stone-bridge", "city-park", "gravel", "herring-floor"],
	sounds: {
		evening,
		hall,
		night: around(
			"夜の川の町",
			"A quiet old town at night with a small river flowing gently under a bridge",
			-37,
		),
		sparks: once("火花", "Electric sparks crackling and buzzing", 2, -23, {
			above: 200,
		}),
		drawing: once(
			"砂に図を描く",
			"A stick scratching lines in sand",
			2.6,
			-25,
			{ above: 150, takes: 3 },
		),
		motor: once(
			"モーターが回りだす",
			"An electric motor starting up and humming",
			3.6,
			-25,
			{ takes: 3 },
		),
		"music-class": music(
			"BGM（火花の出る機械）",
			`${salon}, light and curious, a clever idea, then held back and a little sad`,
			82,
			100,
		),
		"music-search": music(
			"BGM（考え続ける）",
			"instrumental, solo cello and sparse low piano, lonely walk at night, searching and tense, slow, acoustic, no vocals",
			78,
			66,
		),
		"music-park": music(
			"BGM（夕日の公園）",
			`${salon}, slow walk at sunset, poetic, warm and full of longing`,
			92,
			76,
		),
		"music-turning": music(
			"BGM（回る、回る）",
			`${salon}, bright waltz turning round and round with joy, growing and growing`,
			56,
			132,
		),
		"music-proof": music(
			"BGM（見たとおり）",
			`${salon}, brisk and hopeful, proud and warm`,
			64,
			116,
		),
	},
	scenes: {
		class: { around: ["hall-1"], music: ["music-class-1"] },
		bridge: { around: ["night-1"], music: ["music-search-1"] },
		walk: { around: ["evening-1"], music: ["music-park-1"] },
		drawing: { around: ["evening-1"], music: ["music-park-1"] },
		vision: { around: ["evening-1"], music: ["music-class-1"] },
		reversed: { around: ["evening-1"], music: ["music-turning-1"] },
		strasbourg: { around: ["hall-1"], music: ["music-proof-1"] },
		ditch: { around: ["evening-1"], music: ["music-search-1"] },
		lab: { around: ["hall-1"], music: ["music-proof-1"] },
		society: { around: ["hall-1"], music: ["music-park-1"] },
	},
	deeds: [
		["class comeOpen machine", "sparks-1"],
		["e8", "sparks-2"],
		["walk use tesla stick", "drawing-1"],
		["strasbourg comeOpen small", "motor-1"],
		["lab comeOpen trial", "motor-2"],
	],
});
