/** How the ship is heard on which two men find out how to share the sums (../play/tales/five-feeble-blasts.json). */
import {
	DEALT,
	HANDED,
	LET_GO,
	TIMES,
	WAYS,
} from "../../src/props/modelled/blasts";
import tale from "../play/tales/five-feeble-blasts.json" with { type: "json" };
import { modern } from "./common";
import { around, music, once } from "./kinds";
import type { Sound } from "./score";
import { taleScore } from "./tale";

/**
 * Made with Csound (`bun run sound work five-feeble-blasts --to …` in csound-studio), as long as each scene is, and laid
 * beside the script before ../sound.ts is run. What is asked for in words here tells ./like.ts what it should sound like,
 * and LARM if it is missing.
 */
const csound = (sound: Sound): Sound => ({ ...sound, takes: 1 });
const band =
	"instrumental documentary score, marimba, plucked strings, horn and soft strings, clear melody, no vocals";
const tune = (means: string, prompt: string, seconds: number, bpm: number) =>
	csound(music(`BGM（${means}）`, `${band}, ${prompt}`, seconds, bpm));

/** Lines that are drawn one after the other, each with a stroke of the pencil. */
const strokes = (event: string, at: readonly number[]) =>
	at.map((it, i): [string, string, number] => [
		event,
		`line-${(i % 2) + 1}`,
		it,
	]);

export const fiveFeebleBlasts = taleScore("five-feeble-blasts", tale, {
	walks: ["ship-bridge", "ship-deck"],
	sounds: {
		bridge: around(
			"船を動かす部屋",
			"Inside a large ship at sea with a low engine rumble and a soft fan",
			-37,
		),
		dead: around(
			"止まった船と、水の音",
			"Quiet water lapping along the steel hull of a drifting ship",
			-37,
		),
		steam: once(
			"蒸気が抜ける",
			"Steam escaping from an old boiler with a long falling hiss",
			3.4,
			-22,
		),
		down: once(
			"電気が落ちる",
			"A large electric machine powering down until it is silent",
			2.8,
			-22,
		),
		keys: once(
			"電卓を打つ",
			"Small plastic calculator keys being pressed quickly",
			1.4,
			-22,
			{ above: 200 },
		),
		line: once(
			"線を引く",
			"A pencil drawing one long line along a ruler on paper",
			1,
			-25,
			{ above: 200 },
		),
		numbers: once(
			"鉛筆で数を書く",
			"A pencil writing numbers quickly on paper",
			2.6,
			-26,
			{ above: 200 },
		),
		horn: once(
			"手で押す警笛",
			"A small hand-pumped boat horn giving one weak short honk",
			0.8,
			-20,
			{ above: 150, takes: 3 },
		),
		chain: once(
			"いかりを下ろす",
			"Heavy metal chain links rattling and clanking very fast",
			3.6,
			-23,
			{ takes: 3 },
		),
		moored: once(
			"船が桟橋に着く",
			"A big steel ship touching the rubber fenders of a pier with one soft low bump, rope creaking",
			2.6,
			-23,
			{ takes: 1 },
		),
		card: once(
			"札を置く",
			"One stiff paper card being laid down on a wooden table",
			0.6,
			-24,
			{ above: 200 },
		),
		spot: csound(
			once("同じ所が光る", "One soft high marimba note", 1.4, -26, {
				above: 60,
			}),
		),
		fits: csound(
			once(
				"ぴたりと合う",
				"Two clear high bell notes that meet in one chord",
				2.4,
				-22,
				{ above: 60, alone: true },
			),
		),
		glad: modern.glad,
		"music-dark": tune(
			"止まれない船",
			"low uneasy strings and a drum like a heartbeat, dark",
			24,
			66,
		),
		"music-sums": tune(
			"間に合わない",
			"ticking pulse and a second line that falls behind, urgent",
			53,
			112,
		),
		"music-home": tune(
			"帰り道",
			"horn, strings and harp, wide, calm, coming home",
			37,
			84,
		),
		"music-lines": tune(
			"図で考える",
			"marimba and pizzicato, one step after the other",
			37,
			100,
		),
		"music-search": tune(
			"わけをさがす",
			"plucked strings and a pulse like a clock, investigation",
			63,
			96,
		),
		"music-yacht": tune(
			"近づくヨット",
			"low strings with a pulse that becomes denser, tense",
			30,
			104,
		),
		"music-robot": tune(
			"まだ、うまくいかない",
			"a mechanical pulse and a tune that never gets to its last note, a little funny",
			26,
			104,
		),
		"music-think": tune(
			"気づく",
			"one more voice in every bar until it is understood",
			76,
			100,
		),
		"music-same": tune(
			"同じ所をさがす",
			"a marimba pattern that repeats and an electric piano, thinking",
			51,
			100,
		),
		"music-shared": tune(
			"かみ合う",
			"two pulses that come together and brighten",
			22,
			104,
		),
		"music-lesson": tune(
			"言いたいこと",
			"calm, warm and certain, a question that is answered",
			35,
			88,
		),
	},
	scenes: {
		coming: { around: ["dead-1"], music: ["music-dark-1"] },
		sums: { around: ["dead-1"], music: ["music-sums-1"] },
		home: { around: ["bridge-1"], music: ["music-home-1"] },
		lines: { around: ["bridge-1"], music: ["music-lines-1"] },
		steam: { around: ["bridge-1"], music: [] },
		dark: { around: ["dead-1"], music: [] },
		"no-brake": { around: ["dead-1"], music: ["music-dark-1"] },
		north: { around: ["dead-1"], music: ["music-search-1"] },
		angles: { around: ["dead-1"], music: ["music-lines-1"] },
		magnet: { around: ["dead-1"], music: ["music-sums-1"] },
		count: { around: ["dead-1"], music: ["music-sums-1"] },
		yacht: { around: ["dead-1"], music: ["music-yacht-1"] },
		"small-horn": { around: ["dead-1"], music: ["music-yacht-1"] },
		deck: { around: ["dead-1"], music: ["music-yacht-1"] },
		blasts: { around: ["dead-1"], music: [] },
		"not-seen": { around: ["dead-1"], music: [] },
		"comes-out": { around: ["dead-1"], music: [] },
		harder: { around: ["dead-1"], music: ["music-sums-1"] },
		anchors: { around: ["dead-1"], music: [] },
		tool: { around: ["dead-1"], music: ["music-search-1"] },
		beaten: { around: ["dead-1"], music: ["music-robot-1"] },
		triangle: { around: ["dead-1"], music: ["music-search-1"] },
		note: { around: ["dead-1"], music: ["music-search-1"] },
		"whole-thing": { around: ["dead-1"], music: ["music-think-1"] },
		pinpoint: { around: ["dead-1"], music: [] },
		same: { around: [], music: ["music-same-1"] },
		total: { around: ["dead-1"], music: ["music-same-1"] },
		split: { around: [], music: ["music-shared-1"] },
		"on-the-way": { around: ["dead-1"], music: ["music-shared-1"] },
		arrive: { around: ["dead-1"], music: ["music-shared-1"] },
		found: { around: ["dead-1"], music: ["music-home-1"] },
		yours: { around: [], music: ["music-lesson-1"] },
		lesson: { around: [], music: ["music-lesson-1"] },
	},
	deeds: [
		["sums use write", "numbers-1", 0.6],
		...strokes("lines comeOpen", TIMES.teaches),
		["「機関室です", "steam-1", 4.6],
		["dark light", "down-1", 0.1],
		["north comeOpen", "down-2", 3.2],
		...TIMES.horns.map((at, i): [string, string, number] => [
			"deck wait long",
			`horn-${(i % 3) + 1}`,
			at,
		]),
		...TIMES.counted.map((at, i): [string, string, number] => [
			"count comeOpen",
			`card-${(i % 2) + 1}`,
			at,
		]),
		...strokes("harder comeOpen", TIMES.short),
		["anchors comeOpen", "chain-1", LET_GO.at],
		["「でも、磁石を見る", "keys-1", 3],
		...strokes("triangle comeOpen", TIMES.wide),
		["note use write", "numbers-1", 0.6],
		["same comeOpen", "spot-1", TIMES.answered],
		["same comeOpen", "spot-1", TIMES.fewer],
		["whole-thing comeOpen", "spot-1", TIMES.summed],
		...HANDED.map(({ goes }): [string, string, number] => [
			"whole-thing comeOpen",
			"card-1",
			goes + 0.7,
		]),
		["「百に、二十を", "keys-1", 0.2],
		["「百に、二百二十四", "keys-2", 0.2],
		...strokes("pinpoint comeOpen", TIMES.meets),
		["pinpoint comeOpen", "fits-1", TIMES.met],
		["「よし！", "glad-1", 0],
		...(["three", "two"] as const).flatMap((row) =>
			DEALT[row].map((_, i): [string, string, number] => [
				"split comeOpen",
				`card-${(i % 2) + 1}`,
				WAYS[row] + 0.2 * i,
			]),
		),
		["「桟橋に着くまで", "moored-1", 0.2],
	],
});
