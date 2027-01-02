/**
 * How the tale of the book from Holland that nobody could read (../play/tales/circle-and-cross.json) is heard. What is
 * found out has notes that go up, each at the second at which it is seen (../../src/props/modelled/kaitai.ts).
 */
import { kaitai } from "../../src/props/modelled/kaitai";
import type { Plays } from "../../src/props/modelled/playing";
import tale from "../play/tales/circle-and-cross.json" with { type: "json" };
import { garden } from "./common";
import { around, music, once } from "./kinds";
import type { Sound } from "./score";
import { taleScore } from "./tale";

/** Made with Csound, and not by LARM (as in ./fourth-launch.ts): laid beside the script before ../sound.ts is run. */
const csound = (sound: Sound): Sound => ({ ...sound, takes: 1 });
const tune = (means: string, prompt: string, seconds: number, bpm: number) =>
	csound(
		music(
			`BGM（${means}）`,
			`instrumental film score, quiet historical drama of old Japan, ${prompt}, no vocals`,
			seconds,
			bpm,
		),
	);
const tones = Object.fromEntries(
	Array.from({ length: 11 }, (_, i) => [
		`tone${i}`,
		csound(
			once(`${i + 1}つ目の音`, "One soft note of a marimba", 1.2, -32, {
				above: 60,
			}),
		),
	]),
);

type Deed = readonly [event: string, clip: string, after: number];
/** The seconds at which each of these parts comes to be seen, or goes. */
const turns = (plays: Plays, name: string, seen = true) =>
	Object.entries(plays)
		.filter(([part]) => part.startsWith(name))
		.flatMap(([, { keys }]) =>
			keys.filter((key) => key.at > 0 && key.seen === seen).map(({ at }) => at),
		)
		.toSorted((a, b) => a - b);
/** The seconds at which each of these lies where it fell. */
const lands = (plays: Plays, name: string) =>
	Object.entries(plays)
		.filter(([part, { keys }]) => part.startsWith(name) && keys.length > 1)
		.map(([, { keys }]) => keys.at(-1)!.at);
/** Notes that go up, one for each of these seconds: with more of them than notes, some come twice. */
const up = (event: string, at: readonly number[]) =>
	at.map((after, i): Deed => [
		event,
		`tone${at.length > 11 ? Math.floor((i * 11) / at.length) : i}-1`,
		after,
	]);
const all = (event: string, clip: string, at: readonly number[]) =>
	at.map((after): Deed => [event, clip, after]);

const { "first-mark": oneMark, "many-marks": manyMarks } =
	kaitai.marksheet.plays;
const { "fewer-marks": fewerMarks, "last-mark": lastMark } =
	kaitai.marksheet.plays;
const words = kaitai.wordstrips.plays["one-by-one"];
const charts = kaitai.twocharts.plays;
const { clues } = kaitai.heapclue.plays;
const { "": alphabet } = kaitai.abcsheet.plays;
const { "": uncovered } = kaitai.hiddenline.plays;
/** A ring, and then a cross in it. */
const drawn = (event: string, plays: Plays) => [
	...all(event, "brush-1", turns(plays, "first-ring")),
	...all(event, "brush-2", turns(plays, "first-cross")),
];

export const circleAndCross = taleScore("circle-and-cross", tale, {
	walks: [
		"tatami-floor",
		"room",
		"bamboo-path",
		"edo-canal",
		"earth",
		"farmland",
		"temple-veranda",
	],
	sounds: {
		day: around(
			"たたみの部屋（昼）",
			"A quiet old wooden house by day, small birds far away outside paper windows",
			-41,
		),
		night: around(
			"たたみの部屋（夜）",
			"A very quiet old wooden house late at night, soft wind outside",
			-43,
		),
		street: around(
			"朝の茶屋の前",
			"A quiet village square early in the morning, sparrows chirping, a few voices far away",
			-40,
		),
		field: around(
			"野原の風",
			"Wind over an open field on a grey day, one crow far away",
			-40,
		),
		grove: around(
			"夕方の竹やぶ",
			"Wind rustling softly through bamboo leaves",
			-39,
		),
		canal: around(
			"朝の水辺",
			"Calm water lapping at a wooden bridge in the morning, small birds",
			-39,
		),
		garden: { ...garden, loud: -40 },
		...tones,
		bell: once(
			"遠くの寺の鐘",
			"A large Japanese temple bell struck once, far away, long echo",
			5,
			-31,
			{ above: 40, takes: 3 },
		),
		brush: once(
			"筆で書く",
			"A wet brush drawing one quick stroke on paper",
			0.8,
			-27,
			{ above: 200, takes: 3 },
		),
		page: once(
			"紙をめくる",
			"One thick old paper page being turned",
			1.4,
			-30,
			{ above: 150 },
		),
		letter: once(
			"手紙を開く",
			"A folded sheet of soft paper being opened",
			1.2,
			-30,
			{ above: 150 },
		),
		cup: once(
			"茶わんを置く",
			"A small ceramic cup put down on a wooden table",
			0.6,
			-28,
			{ above: 120 },
		),
		sip: once("お茶をすする", "Someone sipping hot tea from a cup", 1.2, -30, {
			above: 150,
		}),
		hands: once("手を打つ", "One person clapping hands twice", 1, -24, {
			above: 150,
		}),
		gnaw: once(
			"ネズミがかじる",
			"A mouse gnawing on wood with its small teeth",
			2.6,
			-24,
			{ above: 200, takes: 4 },
		),
		paper: once(
			"紙のたばを置く",
			"A small bundle of paper dropped on a wooden table",
			0.5,
			-27,
			{ above: 100 },
		),
		book: once("本を置く", "A soft book put down on a wooden table", 0.5, -25, {
			above: 80,
		}),
		cut: once(
			"枝を切り落とす",
			"One small dry branch snapping off a tree and falling to the ground",
			1.4,
			-25,
			{ above: 120 },
		),
		sweep: once(
			"庭をはく",
			"A bamboo broom sweeping dry leaves on earth, five short strokes",
			3.4,
			-27,
			{ above: 150 },
		),
		drop: csound(
			once("しずくが落ちる", "One drop falling into still water", 2, -26, {
				above: 150,
			}),
		),
		fits: csound(
			once(
				"ぴったり合う",
				"Two high clear chimes, one after the other",
				2,
				-27,
				{ above: 200 },
			),
		),
		end: csound({
			means: "おしまい",
			task: "music",
			prompt:
				"two last warm chords, very short musical sting, soft piano and strings, no vocals",
			seconds: 5,
			takes: 1,
			loud: -24,
			goes: { once: 4 },
			above: 60,
			alone: true,
		}),
		"music-line": tune(
			"読めない一行",
			"koto and shamisen that begin the same tune and stop",
			30,
			72,
		),
		"music-dusk": tune(
			"日が暮れても",
			"koto and shamisen that begin the same tune and stop, lower",
			33,
			72,
		),
		"music-stop": tune(
			"おやめなさい",
			"a bassoon on tiptoe and plucked strings, puzzled",
			106,
			100,
		),
		"music-book": tune(
			"読めない本",
			"plucked strings and a light ticking pulse",
			62,
			96,
		),
		"music-use": tune(
			"役に立つ物か",
			"a low clarinet that asks and stops before the answer",
			45,
			76,
		),
		"music-letter": tune(
			"夜の手紙",
			"harp, celesta and distant strings at night",
			54,
			72,
		),
		"music-same": tune(
			"同じ本",
			"clarinet asks, oboe answers, guitar walks along",
			65,
			88,
		),
		"music-named": tune(
			"名前を知らない物",
			"a lonely cello, few notes of a piano",
			74,
			60,
		),
		"music-home": tune(
			"帰り道の約束",
			"walking koto and a bamboo flute, like voices that join",
			76,
			76,
		),
		"music-ship": tune(
			"かじの無い船",
			"slow piano and cello, lost, looking up at the end",
			45,
			66,
		),
		"music-known": tune(
			"知っている所から",
			"marimba and plucked strings, thoughts that add up",
			36,
			88,
		),
		"music-covered": tune(
			"あの一行",
			"koto and shamisen that begin the same tune and stop, a little higher",
			55,
			72,
		),
		"music-heap": tune(
			"フルヘッヘンド",
			"piano, marimba and guitar, a gentle question",
			97,
			92,
		),
		"music-marks": tune(
			"くつわ十文字",
			"shamisen pulse, one player after the other joins, more and more lively",
			68,
			112,
		),
		"music-ten": tune(
			"一日に十行",
			"walking plucked strings and marimba, five to a bar",
			49,
			116,
		),
		"music-feast": tune(
			"祭りの朝",
			"flute, drums and shamisen, hopping, faster and faster",
			24,
			126,
		),
		"music-grass": tune(
			"草葉のかげ",
			"koto and bamboo flute, quiet and gentle",
			39,
			70,
		),
		"music-words": tune(
			"三つの訳し方",
			"marimba and plucked strings, one thing after the other",
			64,
			100,
		),
		"music-eleven": tune(
			"十一回",
			"cello and piano, a patient warm evening",
			62,
			72,
		),
		"music-sign": tune(
			"残しておいた言葉",
			"harp and strings that open wide, then quiet",
			47,
			72,
		),
		"music-drop": tune(
			"一滴の油",
			"one koto note that spreads to strings and horn",
			52,
			72,
		),
	},
	scenes: {
		"one-line": { around: ["day-1"], music: ["music-line-1"] },
		"still-one-line": { around: ["night-1"], music: ["music-dusk-1"] },
		"better-not": { around: ["day-2"], music: ["music-stop-1"] },
		"cannot-read-it": { around: ["day-1"], music: ["music-book-1"] },
		"any-use": { around: ["day-2"], music: ["music-use-1"] },
		"night-letter": { around: ["night-1"], music: ["music-letter-1"] },
		"same-book": { around: ["street-1"], music: ["music-same-1"] },
		"ninety-years": { around: ["field-1"], music: ["music-named-1"] },
		"way-home": { around: ["grove-1"], music: ["music-home-1"] },
		"no-rudder": { around: ["day-1"], music: ["music-ship-1"] },
		"what-is-known": { around: ["day-2"], music: ["music-known-1"] },
		"that-line": { around: ["night-1"], music: ["music-covered-1"] },
		"heaped-up": { around: ["garden-1"], music: ["music-heap-1"] },
		"ring-and-cross": { around: ["night-1"], music: ["music-marks-1"] },
		"ten-lines": { around: ["day-2"], music: ["music-ten-1"] },
		"festival-morning": { around: ["canal-1"], music: ["music-feast-1"] },
		"under-the-grass": { around: ["garden-1"], music: ["music-grass-1"] },
		"the-mouse": { around: ["day-1"], music: ["music-words-1"] },
		"eleven-times": { around: ["night-2"], music: ["music-eleven-1"] },
		"the-last-mark": { around: ["day-2"], music: ["music-sign-1"] },
		"one-drop-of-oil": { around: ["garden-1"], music: ["music-drop-1"] },
	},
	deeds: [
		["「オランダ語の本が一冊", "page-1", 0],
		["「日が暮れました。", "bell-1", 0.2],
		["better-not use", "sip-1", 0.7],
		["better-not putDown", "cup-1", 0.7],
		...up(
			"cannot-read-it comeOpen",
			turns(kaitai.bookpage.plays.organs, "organ"),
		),
		["「その春の三月三日の夜", "letter-1", 0],
		["「玄白は、良沢にも手紙を", "brush-1", 0.1],
		["「ふたりは、手を打って", "hands-1", 0.1],
		...up("same-book comeOpen", [
			...turns(charts["which-one"], "leaf"),
			...turns(charts["which-one"], "lobe"),
		]),
		...all(
			"ninety-years comeOpen",
			"fits-1",
			turns(charts["right-one"], "frame"),
		),
		["「次の日。良沢の家で", "page-1", 0],
		...up(
			"what-is-known comeOpen page-match",
			turns(kaitai.bookpage.plays["letters-match"], "pair"),
		),
		...all("no-rudder comeOpen abc", "brush-3", turns(alphabet, "abc")),
		...up("that-line comeOpen", turns(uncovered, "hide", false)),
		["「良沢が、長崎で手に入れた", "page-2", 0.2],
		["heaped-up comeOpen heaps", "cut-1", clues.branch!.keys[1]!.at - 0.4],
		["heaped-up comeOpen heaps", "sweep-1", clues.broom!.keys[1]!.at],
		...up(
			"heaped-up comeOpen heaps-lit",
			turns(kaitai.heapclue.plays.tells, "lit"),
		),
		["「まったく、もっともだ。", "fits-1", 0],
		...drawn("ring-and-cross comeOpen", manyMarks),
		...up("ring-and-cross comeOpen", turns(manyMarks, "mark")),
		...up("ten-lines comeOpen", turns(fewerMarks, "mark", false)),
		...all("ten-lines comeOpen", "fits-1", turns(fewerMarks, "found")),
		...up("the-mouse comeOpen strips", turns(words, "word")),
		...all(
			"the-mouse comeOpen strips",
			"fits-1",
			turns(words, "became").slice(0, 3),
		),
		["the-mouse comeOpen mouse", "gnaw-1", 0.1],
		...all(
			"eleven-times comeOpen drafts",
			"paper-1",
			lands(kaitai.draftpile.plays[""], "sheaf"),
		),
		...all(
			"eleven-times comeOpen volumes",
			"book-1",
			lands(kaitai.kaitaibooks.plays[""], "book"),
		),
		...up(
			"the-last-mark comeOpen",
			["slip", "moon", "spring"].flatMap((it) => turns(lastMark, it)),
		),
		["「新しい漢字が", "fits-1", 0],
		["one-drop-of-oil comeOpen pond", "drop-1", 0.8],
		...drawn("one-drop-of-oil comeOpen sheet-end", oneMark),
		["「解くのは、しばらく後の", "end-1", 7],
	],
});
