/** How the pilots are heard who do not keep the most important number in their heads (../play/tales/who-remembers-the-speed.json). */
import tale from "../play/tales/who-remembers-the-speed.json" with { type: "json" };
import { office } from "./common";
import { around, music, once, stings } from "./kinds";
import type { Sound } from "./score";
import { taleScore } from "./tale";

/**
 * Made with Csound, and not by LARM: one take each, laid beside the script before ../sound.ts is run (it makes only what
 * is not there). What is asked for in words here tells ./like.ts what it should sound like, and LARM if it is missing.
 */
const csound = (sound: Sound): Sound => ({ ...sound, takes: 1 });
const film =
	"instrumental film score, modern documentary drama, piano, strings and marimba, no vocals";
export const whoRemembersTheSpeed = taleScore("who-remembers-the-speed", tale, {
	walks: ["carpet-floor", "cockpit"],
	sounds: {
		office,
		cockpit: csound(
			around(
				"操縦室",
				"Inside an airliner cockpit in flight, steady air noise and distant engines",
				-35,
			),
		),
		flying: csound(
			around(
				"空を行く旅客機",
				"A jet airliner flying steadily high in the sky, a soft wide roar",
				-34,
			),
		),
		field: around(
			"滑走路のそば",
			"An open airfield with light wind over the grass",
			-37,
		),
		phone: csound(
			once(
				"会社の電話",
				"A modern office desk phone ringing twice with an electronic trill",
				2.2,
				-26,
				{ above: 200 },
			),
		),
		ticks: once("時計の針が早く回る", "A clock ticking very fast", 2.6, -24, {
			above: 200,
			alone: true,
		}),
		pages: once(
			"紙をめくる",
			"Pages of a paper booklet being flipped quickly",
			1.5,
			-25,
			{ above: 200 },
		),
		slide: once(
			"目印を滑らせる",
			"A small plastic slider clicking a few times",
			1.2,
			-20,
			{ above: 200 },
		),
		tape: once(
			"テープを貼る",
			"Adhesive tape being pulled off a roll and torn",
			1.4,
			-22,
			{ above: 200 },
		),
		gust: csound(
			once(
				"突風",
				"A strong gust of wind hitting an airplane with a thump and rattling",
				3,
				-22,
				{ above: 30, alone: true },
			),
		),
		throttle: csound(
			once(
				"エンジンの力が上がる",
				"Jet engines spooling up to higher power",
				4,
				-24,
				{ above: 40 },
			),
		),
		landing: once(
			"飛行機が降りる",
			"A jet airliner landing on a runway",
			4.6,
			-21,
			{ alone: true },
		),
		end: csound(
			stings("piano and soft strings, dry")(
				"おしまい",
				"Two soft final chords, warm and settled ending",
				2.4,
				-23,
			),
		),
		"music-ask": csound(
			music(
				"BGM（覚えました）",
				`${film}, an ordinary afternoon, light and a little curious`,
				40,
				92,
			),
		),
		"music-flood": csound(
			music(
				"BGM（数字の洪水）",
				`${film}, more and more to do, always a little behind, restless`,
				84,
				120,
			),
		),
		"music-after": csound(
			music(
				"BGM（終わった会議）",
				`${film}, thinking it over quietly, a little ashamed, then curious`,
				70,
				84,
			),
		),
		"music-evening": csound(
			music(
				"BGM（夕方の空）",
				`${film}, wide evening sky, calm, slow and open`,
				112,
				72,
			),
		),
		"music-marks": csound(
			music(
				"BGM（目印を合わせる）",
				`${film}, neat and orderly, one step after the other`,
				62,
				100,
			),
		),
		"music-approach": csound(
			music(
				"BGM（滑走路が近づく）",
				`${film}, a low pulse of strings that grows, tense and steady`,
				64,
				112,
			),
		),
		"music-try": csound(
			music(
				"BGM（自分の目印）",
				`${film}, light steps, trying something new, bright and sure`,
				76,
				104,
			),
		),
		"music-settled": csound(
			music(
				"BGM（間に合った）",
				`${film}, warm and settled, slowly coming to rest`,
				60,
				84,
			),
		),
	},
	scenes: {
		three: { around: ["office-1"], music: ["music-ask-1"] },
		flood: { around: ["office-1"], music: ["music-flood-1"] },
		late: { around: ["office-2"], music: ["music-after-1"] },
		sky: { around: ["flying-1"], music: ["music-evening-1"] },
		observer: { around: ["cockpit-1"], music: ["music-evening-1"] },
		why: { around: ["flying-1"], music: ["music-evening-1"] },
		prepare: { around: ["cockpit-1"], music: ["music-marks-1"] },
		lower: { around: ["flying-1"], music: ["music-flood-1"] },
		numbers: { around: ["cockpit-1"], music: ["music-flood-1"] },
		final: { around: ["cockpit-1"], music: ["music-approach-1"] },
		touch: { around: ["field-1"], music: [] },
		said: { around: ["cockpit-1"], music: ["music-evening-1"] },
		window: { around: ["office-2"], music: ["music-try-1"] },
		tape: { around: ["office-1"], music: ["music-try-1"] },
		again: { around: ["office-1"], music: ["music-try-1"] },
		meeting: { around: ["office-2"], music: ["music-settled-1"] },
		written: { around: ["office-2"], music: ["music-settled-1"] },
		last: { around: ["flying-1"], music: ["music-settled-1"] },
	},
	deeds: [
		["「四万八千円。二百十六個", "phone-1", 4.2],
		["flood comeOpen", "ticks-1", 0.1],
		["「まだ、いそがしくないうちに", "pages-1", 0.6],
		["prepare comeOpen left-set", "slide-1", 0.4],
		["prepare comeOpen right-set", "slide-2", 0.4],
		["「そこへ、風が", "gust-1"],
		["「機長は、エンジンの力を", "throttle-1", 0.8],
		["touch comeOpen", "landing-1"],
		["tape comeOpen", "tape-1"],
		["「はい。書いておきます", "phone-1", 1.6],
		["「それで、いいの", "end-1", 1.4],
	],
});
