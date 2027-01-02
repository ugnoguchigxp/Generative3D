/** 広場の話し声の後ろは静かにしておき、海の上の失敗だけを、綱と足音と笑い声でにぎやかにする。 */
import tale from "../play/tales/socrates.json" with { type: "json" };
import { courtyard } from "./common";
import { around, once } from "./kinds";
import { musicOf } from "./socrates-music";
import { taleScore } from "./tale";

const at = (where: string) => (piece?: string) => ({
	around: [where],
	music: piece ? [`music-${piece}-1`] : [],
});
const [square, sea, plain] = [at("square-1"), at("waves-1"), at("wind-1")];
/** The strokes that he shows: they have no words of their own to be named by. */
const shown: readonly {
	events: readonly { id: string; how?: string }[];
}[] = tale.scenes.find(({ id }) => id === "armour")!.beats;
const strokes = shown
	.flatMap(({ events }) => events)
	.filter(({ how }) => how === "slash");

export const socrates = taleScore("socrates", tale, {
	walks: ["earth", "sand-road", "plain-road"],
	sounds: {
		...musicOf,
		square: { ...courtyard, takes: 1 },
		waves: {
			...around(
				"船の上の波",
				"Small waves lapping against a wooden boat at sea",
				-34,
			),
			takes: 1,
		},
		wind: {
			...around(
				"広い野原の風",
				"Wind blowing over a wide open field with dry grass",
				-37,
			),
			takes: 1,
		},
		swing: once(
			"槍を振る",
			"A long wooden stick swung fast through the air",
			0.7,
			-27,
			{ above: 150, takes: 2 },
		),
		creak: once(
			"綱がきしむ",
			"A thick rope pulled tight and creaking",
			1.8,
			-25,
			{ takes: 3 },
		),
		deck: once(
			"甲板を走る",
			"Someone running quickly on a wooden floor",
			3.4,
			-26,
			{ takes: 1 },
		),
		slide: once(
			"槍が手の中をすべる",
			"A wooden pole sliding along slowly through a hand",
			2.2,
			-27,
			{ above: 120, takes: 1 },
		),
		crew: once(
			"荷船の人たちの笑い",
			"A small group of men laughing loudly and clapping",
			3.6,
			-24,
			{ takes: 1 },
		),
		stone: once(
			"石が甲板に当たる",
			"A small stone hitting a wooden floor once",
			0.7,
			-20,
			{ takes: 1 },
		),
		splash: once(
			"柄が水を引く",
			"One water splash as a wooden pole drops into the sea",
			1.8,
			-28,
			{ takes: 1 },
		),
		mate: once(
			"こらえた笑い",
			"One man giggling and trying not to laugh",
			2,
			-26,
			{
				above: 100,
				takes: 1,
			},
		),
		troops: once("兵が走る", "A group of people running on gravel", 3.6, -26, {
			takes: 3,
		}),
		shields: once(
			"盾を構える",
			"Several metal shields knocked together",
			1.1,
			-25,
			{ takes: 3 },
		),
	},
	scenes: {
		armour: square("march"),
		ashamed: square("ashamed"),
		"ask-him": square("asker"),
		rout: plain("retreat"),
		retreat: plain("retreat"),
		for: square(),
		"sea-hook": sea("sea"),
		"sea-run": sea("sea"),
		"sea-slip": sea("sea"),
		"sea-laugh": sea("sea"),
		"sea-gone": sea("sea"),
		"one-vote": square("vote"),
		warned: square("vote"),
		easy: square("march"),
		plataea: plain("chase"),
		chase: plain("chase"),
		turned: plain("chase"),
		"my-fault": square("search"),
		// (It is the road of that day once more, and what was heard there.)
		"that-day": plain("search"),
		"asked-badly": square("search"),
		others: square("search"),
		same: square("search"),
		"first-man": plain("scales"),
		"second-man": plain("scales"),
		reverse: square("scales"),
		// (What has slipped away leaves nothing behind it.)
		escaped: square(),
		"sea-again": sea("again"),
		hunt: square("again"),
		tracks: square("again"),
		"call-him": square("again"),
		knowing: square("knows"),
		beasts: square("knows"),
		reckless: square("knows"),
		healer: square("knows"),
		whole: square("knows"),
		both: square("march"),
		oldest: square("dawn"),
		home: square("dawn"),
	},
	deeds: [
		...strokes.map(({ id }, i) => [id, `swing-${1 + (i % 2)}`, 0.35] as const),
		["rout comeOpen", "troops-2"],
		["retreat comeOpen", "troops-3", 1.2],
		["that-day comeOpen", "troops-3", 0.3],
		["sea-hook comeOpen", "creak-1", 0.2],
		["sea-hook feel troubled", "creak-2", 0.4],
		["sea-run comeOpen", "deck-1", 0.3],
		["sea-run comeOpen", "creak-3", 0.1],
		["sea-slip comeOpen", "slide-1", 0.2],
		["sea-laugh clap", "crew-1", 0.2],
		// 石が甲板に当たり、男が手を離し、柄の端が水に入る。どちらの音も冒頭の10ミリ秒で鳴る。
		["sea-gone comeOpen", "stone-1", -0.41],
		["sea-gone comeOpen", "splash-1", 0.21],
		["sea-gone mate laugh", "mate-1", 0.3],
		["plataea spartan-a guard", "shields-1", 0.3],
		["plataea persian-a ready", "shields-2", 0.4],
		["chase comeOpen", "troops-1", 0.4],
		["chase spartan-c road-end run", "troops-3", 0.2],
		["turned comeOpen", "shields-3", 0.35],
		["turned comeOpen", "troops-2", 3.2],
		["first-man comeOpen", "shields-1", 0.3],
		["second-man comeOpen", "troops-1", 0.3],
	],
});
