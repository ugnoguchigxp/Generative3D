/** 机の上のカードと紙、天びん、石と火花。数えることと、空いたマスは、七つで一まわりする音で鳴らす（./mendeleev-music.ts）。 */
import tale from "../play/tales/mendeleev.json" with { type: "json" };
import { around, once } from "./kinds";
import { cuesOf, musicOf } from "./mendeleev-music";
import {
	CUBES,
	LAID,
	LAYS,
	MARKS,
	RODS,
	SHIFTS,
	SWEEP,
	TURNED,
} from "../../src/props/modelled/at-hand";
import { taleScore } from "./tale";

/** Which music goes on under which scenes. */
const parts: Readonly<
	Record<keyof typeof musicOf & string, readonly string[]>
> = {
	"music-grain": ["grain", "far-away", "which-one"],
	"music-desk": ["sixty", "elements", "letter", "cards"],
	"music-seven": ["seven", "folds"],
	"music-wrong": ["wrong-seat"],
	"music-open": ["two-open", "question"],
	"music-society": ["society", "cheese"],
	"music-around": ["torn-day", "neighbours", "how-much", "six-waters"],
	"music-wanted": ["wanted", "years"],
	"music-search": ["searcher", "violet", "line"],
	"music-news": ["news", "melting"],
	"music-doubt": ["again"],
	"music-pores": ["pores", "scattered", "six-into-one"],
	"music-answer": ["the-number", "worth", "seated", "seated-too"],
	"music-photos": ["photographs", "friend"],
	"music-blank": ["left-open", "periodic-table"],
};
const musicAt = new Map(
	Object.entries(parts).flatMap(([music, scenes]) =>
		scenes.map((id) => [id, `${music}-1`] as const),
	),
);
/** What is heard where a scene is, but for a quiet room. */
const places: Readonly<Record<string, string>> = {
	society: "talking-1",
	village: "wind-1",
};

export const mendeleev = taleScore("mendeleev", tale, {
	walks: ["oak-floor", "log-yard"],
	sounds: {
		...musicOf,
		...cuesOf,
		room: around("静かな板の間", "A quiet empty wooden room, soft air", -46),
		talking: around(
			"会員が小声で話す部屋",
			"A few men murmuring quietly in a wooden room",
			-42,
		),
		wind: around("冬の村の風", "Light cold wind over snowy open fields", -39),
		scales: once(
			"天びんがゆれる",
			"Small brass pans on thin chains clinking softly",
			2.2,
			-31,
			{ takes: 3, above: 200 },
		),
		pen: once("羽ペン", "A quill pen scratching on rough paper", 2.55, -32, {
			takes: 3,
			above: 200,
		}),
		letter: once("手紙を開く", "A sheet of paper being unfolded", 1.05, -30, {
			takes: 3,
			above: 200,
		}),
		deal: once(
			"机にカードをならべる",
			"Playing cards being dealt quickly onto a wooden table",
			1.6,
			-30,
			{ takes: 3, above: 200 },
		),
		page: once(
			"紙をめくる",
			"One thick old paper page being turned slowly",
			1.48,
			-28,
			{ above: 150 },
		),
		drop: once(
			"水を足す",
			"One drop of water falling into a small bowl",
			0.6,
			-30,
			{ takes: 3, above: 200 },
		),
		fizz: once(
			"しゅわしゅわと泡が出る",
			"A tablet fizzing softly in a bowl of water",
			3,
			-31,
			{ takes: 3, above: 300 },
		),
		stones: once(
			"石を箱にあける",
			"A pile of rocks being poured into a wooden crate",
			2.2,
			-30,
			{ takes: 3 },
		),
		sparks: once("火花", "Electric sparks crackling and buzzing", 0.7, -29, {
			takes: 3,
			above: 200,
		}),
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
		["grain-2-show", "scales-1", LAID.down],
		["which-one-1-show", "lands-1", 1.6],
		["which-one-1-show", "lands-1", 4.6],
		["sixty-3-use", "pen-1", 0.8],
		["letter-3-show", "letter-1", TURNED.from],
		["letter-3-show", "pen-2", 4.6],
		["cards-2-show", "deal-1", 1.4],
		["seven-1-show", "deals-1", 0.7],
		["seven-2-show", "fizz-1", 5.2],
		["seven-4-show", "fizz-2", 3.4],
		["seven-5-show", "fizz-3", 3.1],
		["folds-1-show", "folds-1", 1.6],
		["wrong-seat-2-show", "clashes-1", LAYS + 1.9],
		["two-open-2-show", "fits-mid-1", SHIFTS.arsenic + 1.2],
		["two-open-2-show", "fits-high-1", SHIFTS.selenium + 0.5],
		["question-2-show", "asks-1", 1.7],
		["society-3-use", "letter-3", 0.3],
		["torn-day-5-show", "answers-1", 1.2],
		...Object.values(MARKS).map(
			(at) => ["neighbours-2-show", "lands-1", at] as const,
		),
		["how-much-1-show", "lands-1", RODS.weight],
		...RODS.waters.map((at) => ["how-much-1-show", "lands-1", at] as const),
		...Array.from(
			{ length: 6 },
			(_, i) =>
				[
					"six-waters-2-show",
					`drop-${(i % 3) + 1}`,
					CUBES.first + CUBES.every * i + CUBES.goes,
				] as const,
		),
		["wanted-2-show", "page-1", 0.2],
		["searcher-4-shot", "stones-1", 0.2],
		["searcher-5-show", "drop-1", 1.4],
		["searcher-5-show", "drop-2", 2.4],
		["searcher-5-show", "drop-3", 3.9],
		["violet-2-show", "sparks-1", 0.5],
		["violet-2-show", "sparks-2", 1.7],
		["violet-2-show", "sparks-3", 2.9],
		["violet-4-show", "glows-1", 2.4],
		["news-1-shot", "page-1", 0.3],
		["pores-2-show", "lands-1", 0.6],
		["scattered-2-show", "pen-3", 1.8],
		["six-into-one-2-show", "lands-1", SWEEP.from + SWEEP.long],
		["weigh-again-2-show", "scales-2", LAID.down],
		["five-nine-2-show", "pen-1", 1.8],
		["five-nine-2-show", "pen-2", 7.3],
		["five-nine-5-shot", "answers-1", 0.4],
		["seated-2-show", "seats-1", 2.1],
		["seated-too-2-show", "seats-1", 2],
		["photographs-1-sit", "page-1", 0.6],
		["friend-2-use", "pen-2", 0.6],
	],
});
