/** How the robot is heard that lays fluff on batteries, and he who made it better before he asked what for (../play/tales/the-fluff-robot.json). */
import { TIMES } from "../../src/props/modelled/fluffline";
import { SOUNDS } from "../../src/props/screens/plan";
import tale from "../play/tales/the-fluff-robot.json" with { type: "json" };
import { around, music, once } from "./kinds";
import type { Sound } from "./score";
import { taleScore } from "./tale";

/**
 * Made with Csound, and not by LARM: one take each, laid beside the script before ../sound.ts is run (it makes only what
 * is not there). What is asked for in words here tells ./like.ts what it should sound like, and LARM if it is missing.
 */
const csound = (sound: Sound): Sound => ({ ...sound, takes: 1 });
const film =
	"instrumental documentary score, marimba pulse, pizzicato, clarinet and strings, light and curious, no vocals";
const tune = (means: string, prompt: string, seconds: number, bpm: number) =>
	csound(music(`BGM（${means}）`, `${film}, ${prompt}`, seconds, bpm));
const { tries } = TIMES;
/** Four of the same, one after the other. */
const four = (
	sounds: readonly [string, string],
	event: string,
	first: number,
	every: number,
): [string, string, number][] =>
	[0, 1, 2, 3].map((i) => [event, sounds[i % 2]!, first + every * i]);

export const theFluffRobot = taleScore("the-fluff-robot", tale, {
	walks: ["room", "sand-road"],
	sounds: {
		plant: csound(
			around(
				"電池の工場",
				"A large factory hall with a steady low hum and distant clanks",
				-39,
			),
		),
		line: csound(
			around(
				"流れる列",
				"A conveyor belt with rollers running steadily in a factory",
				-34,
			),
		),
		rolls: csound(
			once(
				"列が流れだす",
				"A conveyor belt with rollers running steadily in a factory",
				16,
				-32,
			),
		),
		office: csound(
			around("事務所", "A quiet office with a soft air conditioner hum", -42),
		),
		desert: csound(around("砂地の風", "A steady soft wind over dry sand", -38)),
		arm: csound(
			once(
				"ロボットの腕が動く",
				"A robot arm moving with an electric servo whir",
				3,
				-27,
			),
		),
		quick: csound(
			once(
				"腕が、すばやく行き来する",
				"A fast robot arm moving to and fro with electric servo whirs",
				3,
				-27,
			),
		),
		off: csound(
			once(
				"スイッチが切れる",
				"A machine powering down with a falling electric whine",
				2.6,
				-23,
				{ above: 40, alone: true },
			),
		),
		"bolt-slow": csound(
			once(
				"ねじが、ゆっくり締まる",
				"An electric screwdriver turning slowly",
				TIMES.slow - 0.4,
				-28,
			),
		),
		"bolt-fast": csound(
			once(
				"ねじが、一気に締まる",
				"A power screwdriver driving a screw fast",
				1.5,
				-24,
			),
		),
		starts: csound(
			once("電池が、ことりと動く", "A heavy metal box bumping once", 0.8, -22, {
				alone: true,
			}),
		),
		// (Two, made apart from each other and as loud: nobody is to hear which of them has the mat.)
		car: {
			...csound(
				once(
					"車の中の音、一と二",
					"The steady road noise inside a moving car",
					4,
					-25,
					{ above: 25, alone: true },
				),
			),
			takes: 2,
		},
		spray: csound(
			once("スプレー", "A spray can spraying paint briefly", 0.55, -23, {
				above: 200,
			}),
		),
		lit: csound(
			once(
				"灯りが、ともっていく",
				"A quick rising run of bright chimes",
				3.4,
				-27,
			),
		),
		glue: once(
			"のりを、ちょん",
			"One small wet blob squirted from a tube",
			0.5,
			-24,
			{ above: 200 },
		),
		punch: once(
			"穴を開ける",
			"A metal punch press stamping a hole in sheet metal with one loud clank",
			1.2,
			-21,
		),
		lid: once(
			"ふたがかぶさる",
			"A small metal plate clanking onto a metal box",
			0.9,
			-24,
		),
		click: once(
			"キャップをかぶせる",
			"A small plastic cap clicking into place",
			0.5,
			-25,
			{ above: 200 },
		),
		caps: once(
			"キャップが箱に落ちる",
			"Many small plastic caps dropping into a plastic box",
			2.6,
			-26,
			{ above: 150 },
		),
		plugged: once(
			"棒が車に入る",
			"A big electric plug pushed into a socket with one clunk",
			0.8,
			-23,
		),
		crash: once(
			"壁が、外へ倒れる",
			"A big wooden wall falling flat on the ground with one heavy crash",
			2.6,
			-17,
			{ above: 30, takes: 3, alone: true },
		),
		"music-robot": tune(
			"貼れないロボット",
			"a tune that stops one step before its end each time",
			48,
			96,
		),
		"music-jam": tune("止まった列", "tense, a clock that ticks", 60, 104),
		"music-faster": tune("もっと速く", "faster and faster, eager", 60, 126),
		"music-dabs": tune("まだ直す", "faster and faster, eager", 40, 130),
		"music-why": tune("何のため", "looking for a reason, calm", 60, 96),
		"music-line": tune(
			"列が流れる",
			"the tune of the robot comes to its end and opens out",
			56,
			96,
		),
		"music-holes": tune("穴と、ふた", "on tiptoe, dry and funny", 40, 100),
		"music-caps": tune("キャップ", "the same pattern again and again", 20, 96),
		"music-asks": tune("だれが決めた", "the same pattern, thinking", 64, 96),
		"music-out": tune("どかす", "low strings and a drum, waiting", 60, 80),
		"music-lit": tune("五千台", "rising from one low string to horns", 20, 92),
		"music-texas": tune("三年後", "wide and quiet strings", 28, 72),
		"music-order": tune("五つの順番", "step by step, clear", 34, 92),
		"music-own": tune("逆から", "a slow piano and a cello", 26, 72),
		"music-back": tune(
			"うしろから",
			"the tune that stops one step before its end, low",
			24,
			96,
		),
		"music-rest": tune("何のため？", "calm and certain, at rest", 40, 84),
	},
	scenes: {
		asks: { around: ["plant-1"], music: ["music-robot-1"] },
		jam: { around: ["plant-1"], music: ["music-jam-1"] },
		faster: { around: ["plant-1"], music: ["music-faster-1"] },
		dabs: { around: ["plant-1"], music: ["music-dabs-1"] },
		// (Nothing is played from here until he asks: only the hall is heard.)
		"at-last": { around: ["plant-1"], music: [] },
		battery: { around: ["plant-1"], music: ["music-why-1"] },
		"sound-man": { around: ["office-1"], music: [] },
		listen: { around: ["office-1"], music: [] },
		flows: { around: ["plant-1"], music: ["music-line-1"] },
		holes: { around: ["plant-1"], music: ["music-holes-1"] },
		caps: { around: ["plant-1"], music: ["music-caps-1"] },
		"why-caps": { around: ["plant-1"], music: ["music-asks-1"] },
		out: { around: ["plant-1"], music: ["music-out-1"] },
		"all-lit": { around: ["plant-1"], music: ["music-lit-1"] },
		"three-years": { around: ["desert-1"], music: ["music-texas-1"] },
		order: { around: ["line-1"], music: ["music-order-1"] },
		confesses: { around: ["desert-1"], music: ["music-own-1"] },
		backwards: { around: ["plant-1"], music: ["music-back-1"] },
		question: { around: ["plant-1"], music: [] },
		"what-for": { around: ["line-1"], music: ["music-rest-1"] },
	},
	// (When things move: ../../src/props/modelled/fluffline.ts.)
	deeds: [
		["asks comeOpen", "arm-1", 0.6],
		["asks comeOpen", "arm-1", 4.1],
		["asks comeOpen", "arm-1", tries.slips - 2.8],
		["asks comeOpen", "arm-1", tries.astray - 4.5],
		["asks comeOpen", "arm-1", tries.astray - 0.8],
		["asks comeOpen", "arm-1", tries.near],
		["asks comeOpen", "arm-1", tries.again - 2.8],
		["faster comeOpen bot-way", "arm-1", 0.4],
		["faster comeOpen bot-way", "quick-1", TIMES.short + 0.3],
		["faster comeOpen bolt", "bolt-slow-1", 0.6],
		["faster comeOpen bolt", "bolt-fast-1", TIMES.straight],
		["dabs comeOpen glue", "arm-1", 0.4],
		["dabs comeOpen car-apart", "lid-1", 6.7],
		...four(["glue-1", "glue-2"], "dabs comeOpen glue", TIMES.dabs, 0.8),
		["at-last comeOpen", "quick-1", 0.1],
		["at-last comeOpen", "quick-1", TIMES.fast - 2.9],
		["at-last comeOpen", "arm-1", TIMES.fast + 0.2],
		["listen comeOpen", "car-1", SOUNDS.first],
		["listen comeOpen", "car-2", SOUNDS.second],
		["flows comeOpen bot-off", "off-1", TIMES.off - 0.2],
		["flows comeOpen line-flows", "starts-1", 0.48],
		["flows comeOpen line-flows", "rolls-1", 1.7],
		["holes comeOpen hole", "punch-1", TIMES.hole - 0.05],
		["holes comeOpen hole", "lid-1", TIMES.lid - 0.05],
		["holes comeOpen car-holes", "lid-2", TIMES.rear + 1.75],
		...four(["click-1", "click-2"], "caps comeOpen", TIMES.capsOn + 0.55, 0.75),
		...four(
			["click-2", "click-1"],
			"why-caps comeOpen plug-off",
			TIMES.capsOff + 0.3,
			0.7,
		),
		["why-caps comeOpen bin", "caps-1", 0.6],
		["why-caps comeOpen bin", "caps-2", 2.6],
		["why-caps comeOpen plug-off", "plugged-1", TIMES.plugs + 0.9],
		["why-caps comeOpen plug-off", "plugged-2", TIMES.plugs + 3.5],
		["out comeOpen robot-one", "arm-1", 0],
		["out comeOpen robot-one", "spray-1", TIMES.sprays],
		["out comeOpen robot-one", "spray-1", TIMES.sprays + 0.42],
		["out comeOpen wall", "crash-1", TIMES.hits - 0.08],
		["all-lit comeOpen", "lit-1", 0.8],
		...four(["glue-2", "glue-1"], "order comeOpen glue-quick", 0.4, 0.4),
		["order comeOpen bot-order", "quick-1", TIMES.order.fast],
		["backwards comeOpen", "quick-1", TIMES.backwards.fast],
		["question comeOpen", "arm-1", 0.2],
		["question comeOpen", "off-1", TIMES.stops - 0.3],
	],
});
