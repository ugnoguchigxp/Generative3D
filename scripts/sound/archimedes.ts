/** ふちを越す一滴、入水、つり合いが崩れるときの木の音。 */
import tale from "../play/tales/archimedes.json" with { type: "json" };
import { musicOf } from "./archimedes-music";
import { around, once } from "./kinds";
import { taleScore } from "./tale";

export const archimedes = taleScore("archimedes", tale, {
	walks: ["slab-floor"],
	sounds: {
		...musicOf,
		window: around(
			"風の通る部屋",
			"A quiet wooden room with a few birds outside the window",
			-42,
		),
		sea: around(
			"夜の波と虫の音",
			"Calm sea waves at night far away with a few crickets",
			-37,
		),
		drop: once(
			"一滴の水",
			"One single small water drop falling into a narrow bottle half full of water, a clear round plink",
			0.7,
			-29,
			{ above: 250, takes: 3 },
		),
		wash: once(
			"おけの水があふれる",
			"Hands washing and splashing in a wooden tub of water",
			2.45,
			-30,
			{ takes: 3 },
		),
		iron: once(
			"おもりが触れる",
			"A heavy iron weight set down on a metal plate with one dull clank",
			0.95,
			-30,
			{ takes: 3 },
		),
		beam: once(
			"さおのきしみ",
			"A big wooden beam creaking slowly as it tilts",
			2.4,
			-31,
			{ takes: 3, alone: true },
		),
		splash: once(
			"船首が海に落ちる",
			"A heavy object crashing into the sea with one huge splash",
			2.6,
			-26,
			{ takes: 3, alone: true },
		),
		letter: once("手紙を開く", "A sheet of paper being unfolded", 1.05, -30, {
			above: 200,
		}),
		page: once(
			"羊皮紙を返す",
			"One thick old paper page being turned slowly",
			1.48,
			-28,
			{ above: 150 },
		),
		pen: once("書き写す", "A quill pen scratching on rough paper", 2.55, -32, {
			takes: 3,
			above: 200,
		}),
		chalk: once(
			"横に線を引く",
			"Chalk writing a few words on a blackboard",
			1.45,
			-31,
			{ above: 110 },
		),
	},
	scenes: Object.fromEntries(
		tale.scenes.map(({ id }) => [
			id,
			{
				around: ["window-1"],
				music: [`music-${id}-1`],
			},
		]),
	),
	deeds: [
		["s1b3show", "iron-1", 0.12],
		["s2b2show", "wash-1"],
		["s2b5shot", "drop-2", 0.15],
		["s3b3show", "wash-2", 0.2],
		["s3b3show", "wash-3", 4.2],
		["s3b5show", "chalk-1", 0.12],
		["s3b6show", "wash-1", 0.35],
		["s3b6show", "wash-3", 4.2],
		["s4b2shot", "chalk-2", 0.32],
		["s4b5show", "wash-2", 0.22],
		["s4b5show", "wash-3", 4.2],
		["s4b6show", "drop-3", 1.24],
		["ticks-show", "chalk-1", 0.2],
		["fraction-shot", "drop-1"],
		["s9b3-act-0", "pen-3", 1.6],
		["buoyancy-start-shot", "page-1"],
		["one-wet-show", "wash-2", 0.58],
		["one-wet-show", "beam-2", 2],
		["plunge-show", "wash-1", 0.58],
		["plunge-show", "beam-1", 2],
		["change-places-shot", "iron-2"],
		["reverse-show", "wash-2", 0.58],
		["reverse-show", "beam-3", 2],
		["lift-show", "drop-2", 1.8],
		["lift-show", "iron-1", 3.55],
	],
});
