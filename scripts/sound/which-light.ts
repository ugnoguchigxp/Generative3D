/** 夜の中庭のランプと、壁の三つの光。光が消える、ならぶ、反対になる所は、三つの音で鳴らす（./which-light-music.ts）。 */
import tale from "../play/tales/which-light.json" with { type: "json" };
import {
	COPIED,
	COPIED_AT,
	HIDDEN,
} from "../../src/props/modelled/which-light-acted";
import { around, once } from "./kinds";
import { taleScore } from "./tale";
import { cuesOf, musicOf } from "./which-light-music";

/** Which music goes on under which scenes. */
const parts: Readonly<
	Record<keyof typeof musicOf & string, readonly string[]>
> = {
	"music-dark": ["vanished", "plan", "which-lamp"],
	"music-copies": ["scribe", "rays", "rays-in", "either"],
	"music-enemy": ["enemy"],
	"music-window": ["window", "trace", "acts-on-eye", "mixing"],
	"music-lamps": ["lighting", "bands", "dots"],
	"music-again": ["again"],
	"music-covers": ["cover", "cover-right", "own-idea"],
	"music-crosses": ["tube-night", "rods", "glasses", "no-need"],
	"music-own": ["own-book", "discard"],
	"music-student": ["student", "arrives", "reads-on"],
	"music-sky": ["sky-hole", "upside-down"],
	"music-eye": ["in-the-eye", "kepler-desk", "eye-kepler", "eye-from-behind"],
	"music-too": ["wrong-too"],
	"music-yours": ["your-box"],
	"music-last": ["last-wall", "last-walk"],
};
const musicAt = new Map(
	Object.entries(parts).flatMap(([music, scenes]) =>
		scenes.map((id) => [id, `${music}-1`] as const),
	),
);
/** What is heard where a scene is, but for a quiet room. */
const places: Readonly<Record<string, string>> = { court: "night-1" };

export const whichLight = taleScore("which-light", tale, {
	walks: ["stone-town", "clay-pavers", "earth", "oak-floor"],
	sounds: {
		...musicOf,
		...cuesOf,
		room: around("静かな部屋", "A quiet empty wooden room, soft air", -46),
		night: around("夜の虫", "A few crickets on a quiet night", -42),
		pen: once("葦のペン", "A quill pen scratching on rough paper", 2.55, -32, {
			takes: 3,
			above: 200,
		}),
		flame: once(
			"火がともる",
			"A small flame being lit with a soft puff",
			1,
			-31,
			{ takes: 3 },
		),
		door: once(
			"二枚のとびらが閉まる",
			"A heavy old wooden door creaking slowly shut",
			2.4,
			-29,
			{ takes: 3 },
		),
		board: once(
			"板を地面に置く",
			"A wooden board set down on a wooden table",
			0.8,
			-28,
			{ takes: 2 },
		),
		basket: once(
			"本がかごに落ちる",
			"A soft book dropped into a wicker basket",
			0.9,
			-27,
			{ takes: 3 },
		),
		cloth: once(
			"包みの布が落ちる",
			"A heavy cloth falling softly onto a table",
			1.2,
			-30,
			{ takes: 3 },
		),
	},
	scenes: Object.fromEntries(
		tale.scenes.slice(1).map(({ id, stage }) => {
			const music = musicAt.get(id);
			return [
				id,
				{ around: [places[stage] ?? "room-1"], music: music ? [music] : [] },
			];
		}),
	),
	deeds: [
		["vanished-2-comeopen", "out-1", HIDDEN],
		["scribe-2-comeopen", "pen-1", COPIED.from],
		["scribe-2-comeopen", "pen-2", COPIED.from + COPIED.each],
		["scribe-2-comeopen", "pen-3", COPIED_AT - 2.4],
		["lighting-2-open", "flame-1", 0.2],
		["lighting-4-open", "flame-2", 0.2],
		["lighting-6-open", "flame-3", 0.2],
		["bands-1-comeopen", "door-1", 0.1],
		["dots-1-comeopen", "three-1", 1.3],
		["again-1-comeopen", "out-1", HIDDEN],
		["answer-1-shot", "turned-1", 0.3],
		["own-idea-2-putdown", "board-1", 0.6],
		["rods-1-comeopen", "meets-1", 2.6],
		["glasses-1-comeopen", "three-1", 0.8],
		["discard-1-comeopen", "basket-1", 1.45],
		["arrives-1-comeopen", "cloth-1", 0.9],
		["reads-on-2-comeopen", "pen-1", COPIED.from],
		["reads-on-2-comeopen", "pen-3", COPIED.from + COPIED.each],
	],
});
