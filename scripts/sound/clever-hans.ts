/** How the horse is heard that could do sums (../play/tales/clever-hans.json): its hoof above all, which is what it says. */
import tale from "../play/tales/clever-hans.json" with { type: "json" };
import { applause, courtyard, dusk, home, office, oldtime } from "./common";
import { around, music, once } from "./kinds";
import { taleScore } from "./tale";

/**
 * What goes on under the scenes is made with Csound (`bun run sound work clever-hans --to …` in csound-studio), as long as
 * those are, and laid beside the script before ../sound.ts is run. One tune goes through all of it: the same note three
 * times, and up, as the hoof goes on until the head goes up. The words here are for LARM, if one is missing.
 */
const band =
	"small salon orchestra of the 1900s, clarinet, violin and upright bass, no drums, no vocals";

export const cleverHans = taleScore("clever-hans", tale, {
	walks: ["apartment-court", "canvas-tent", "herring-floor", "carpet-floor"],
	hoofs: {
		...once(
			"ひづめが石だたみを打つ",
			"A horse walks slowly on a cobblestone street, clip clop of hooves",
			0.4,
			-17,
			{ above: 90 },
		),
		// (Asked for one alone it makes a knock on wood. Of a walk the first is taken.)
		seconds: 5,
		takes: 4,
	},
	knocks: {
		...once(
			"こぶしで机をたたく",
			"One single knuckle knock on a wooden table",
			0.3,
			-18,
			{ above: 90 },
		),
		takes: 3,
	},
	sounds: {
		courtyard,
		dusk,
		home,
		office,
		tent: around(
			"テントの中",
			"Inside a large canvas tent, cloth moving softly in a light wind",
			-37,
		),
		snow: around(
			"雪の中庭",
			"Soft winter wind blows outdoors, very faint, a snowy courtyard",
			-39,
		),
		snort: once("馬が鼻を鳴らす", "A horse snorting once", 1.2, -21),
		neigh: once("馬がいななく", "A frightened horse neighing", 2.2, -20),
		crunch: once(
			"馬がにんじんを食べる",
			"Crunchy chewing of a raw carrot",
			2,
			-26,
		),
		flap: once(
			"布が風ではためく",
			"A big canvas tent flapping hard in a gust of wind",
			2,
			-22,
		),
		rope: once("綱を引っぱる", "A leather saddle creaks", 2, -25),
		applause,
		gasp: oldtime.gasp,
		lose: oldtime.lose,
		glad: oldtime.glad,
		end: oldtime.end,
		"music-court": music(
			"BGM（中庭の見物）",
			`${band}, light curious waltz on a sunny square, playful pizzicato`,
			92,
			132,
		),
		"music-lesson": music(
			"BGM（四年間の授業）",
			"warm gentle duet of cello and piano, evening light, patient and tender, no vocals",
			37,
			70,
		),
		"music-trick": music(
			"BGM（仕掛けをさがす）",
			`${band}, tiptoeing detective, comic, bassoon and pizzicato`,
			45,
			108,
		),
		"music-stranger": music(
			"BGM（飼い主が、いない日）",
			`${band}, light curious waltz on a sunny square, playful pizzicato`,
			53,
			132,
		),
		"music-thirteen": music(
			"BGM（十三人と、テント）",
			`${band}, tiptoeing detective, comic, bassoon and pizzicato`,
			100,
			108,
		),
		"music-test": music(
			"BGM（実験）",
			"quiet investigation, vibraphone, low clarinet and harp, curious, no drums, no vocals",
			99,
			80,
		),
		"music-teacher": music(
			"BGM（怒った先生）",
			"slow lonely solo cello with sparse piano, sad but dignified, no vocals",
			38,
			60,
		),
		"music-note": music(
			"BGM（手帳）",
			"quiet investigation, vibraphone, low clarinet and harp, curious, no drums, no vocals",
			44,
			80,
		),
		"music-play": music(
			"BGM（馬の役）",
			`${band}, tiptoeing detective, comic, bassoon and pizzicato`,
			68,
			108,
		),
		"music-report": music(
			"BGM（教授の報告）",
			"slow lonely solo cello with sparse piano, sad but dignified, no vocals",
			58,
			60,
		),
		"music-now": music(
			"BGM（いまの研究所）",
			"soft marimba in a repeating pattern with electric piano, thoughtful, no vocals",
			59,
			96,
		),
		"music-close": music(
			"BGM（帽子は、惜しかった）",
			`${band}, light curious waltz on a sunny square, playful pizzicato`,
			61,
			112,
		),
	},
	scenes: {
		noon: { around: ["courtyard-1"], music: ["music-court-1"] },
		"straw-hats": { around: ["courtyard-1"], music: ["music-court-1"] },
		school: { around: ["dusk-1"], music: ["music-lesson-1"] },
		"where-is-the-trick": { around: ["courtyard-2"], music: ["music-trick-1"] },
		"a-stranger": { around: ["courtyard-2"], music: ["music-stranger-1"] },
		thirteen: { around: ["courtyard-1"], music: ["music-thirteen-1"] },
		"the-tent": { around: ["tent-1"], music: ["music-thirteen-1"] },
		"the-eight": { around: ["tent-1"], music: ["music-test-1"] },
		blinders: { around: ["tent-2"], music: ["music-test-1"] },
		"the-angry-teacher": { around: ["dusk-1"], music: ["music-teacher-1"] },
		// (Nothing but the hoof from here on, until it is known what stops it.)
		"what-he-sees": { around: ["tent-2"], music: [] },
		"noon-again": { around: ["courtyard-1"], music: [] },
		"a-note": { around: ["tent-1"], music: ["music-note-1"] },
		"the-man-who-was-a-horse": { around: ["home-1"], music: ["music-play-1"] },
		"the-report": { around: ["snow-1"], music: ["music-report-1"] },
		"the-machine": { around: ["office-1"], music: ["music-now-1"] },
		"the-car": { around: ["office-1"], music: ["music-now-1"] },
		"the-hat-was-close": { around: ["dusk-1"], music: ["music-close-1"] },
	},
	deeds: [
		["「……十二。合ってるわ", "applause-1", 0.2],
		["noon act eat", "crunch-1", 0.9],
		["school act eat", "crunch-2", 0.9],
		["straw-hats feel surprised", "gasp-1"],
		["「あの黒い帽子が", "snort-1", 2],
		["a-stranger feel surprised", "gasp-1"],
		["the-tent act shy", "flap-1"],
		["the-tent act shy", "neigh-1", 0.4],
		["the-tent act nip", "snort-2", 0.2],
		["the-eight feel surprised", "lose-1", 0.2],
		["「八。当たりです", "glad-1", 1.6],
		["blinders light gloom", "rope-1"],
		["blinders startle back", "neigh-2", 0.5],
	],
});
