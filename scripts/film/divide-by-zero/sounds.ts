/** 効果音の台帳。どの秒も、絵が読む秒から決まる。 */
import { TURNS } from "../../../film/counting/reckoning";
import { readPart } from "../json/source";
import type {
	Clank,
	Cuts1,
	Cuts2,
	Cuts3,
	Cuts4,
	Cuts5,
	Cuts6,
	Cuts7,
	Cuts8,
	Cuts9,
	Timing,
} from "./parts";

const { clanks, EVERY } = await readPart<Clank>(
	"works/divide-by-zero/clank.json",
);
const { FIRST, PUSH } = await readPart<Cuts1>(
	"works/divide-by-zero/cuts-1.json",
);
const { BEFORE, ENTERS, PRESSES } = await readPart<Cuts2>(
	"works/divide-by-zero/cuts-2.json",
);
const { CALC, SIX, TURNS_LAMP } = await readPart<Cuts3>(
	"works/divide-by-zero/cuts-3.json",
);
const { EACH, GROWS, SETS } = await readPart<Cuts4>(
	"works/divide-by-zero/cuts-4.json",
);
const { AGAIN, CLEARS, DAWNS, OUT, SWELLS, TESTS } = await readPart<Cuts5>(
	"works/divide-by-zero/cuts-5.json",
);
const six = await readPart<Cuts6>("works/divide-by-zero/cuts-6.json");
const { BURSTS, CREAKS, FLIP, ODD, SAME, THREE, TURNED } =
	await readPart<Cuts7>("works/divide-by-zero/cuts-7.json");
const eight = await readPart<Cuts8>("works/divide-by-zero/cuts-8.json");
const { GIVES, PUTS, SHOWS } = await readPart<Cuts9>(
	"works/divide-by-zero/cuts-9.json",
);
const { off, on, opens } = await readPart<Timing>(
	"works/divide-by-zero/timing.json",
);

export type Sound = {
	/** `fx/` の名前か、ほかの作品の録音（作品/fx/名前）。 */
	name: string;
	at: number;
	/** 続く秒。無ければ、録音の終わりまで。 */
	long?: number;
	peak: number;
	fade?: number;
};
/** 録音の頭から、重い一撃までの秒。 */
const HIT = 0.56;
const clank = (peak: number) => (at: number) => ({
	name: "clank",
	at: at - HIT,
	peak,
});
/** 朝の機械が鳴る所と、その大きさ。 */
export const ringing: [from: number, to: number, peak: number][] = [
	[FIRST - 0.01, opens(2), 0.13],
	[opens(2), BEFORE[0], 0.3],
	[on("2-3") - 0.3, opens(3) - 0.6, 0.27],
	[on("3-3") - 1.45, CALC - 1.4, 0.3],
	[opens(4), GROWS, 0.09],
	[GROWS, on("4-7"), 0.05],
	[on("4-7"), opens(5) + 6, 0.03],
	[AGAIN, opens(6) - 0.5, 0.3],
	[on("8-3") - 1.75, eight.STOP, 0.3],
];
const many = <T>(times: readonly number[], one: (at: number, i: number) => T) =>
	times.map(one);

export const sounds: readonly Sound[] = [
	...ringing.flatMap(([from, to, peak]) => clanks(from, to).map(clank(peak))),
	// 三台が、別々の間で。
	...[0, 0.34, 0.61].flatMap((late) => {
		const own: Sound[] = [];
		for (let k = 0; ; k++) {
			const at = PRESSES + 0.25 + (late + k + TURNS[1]) * EVERY;
			if (at > on("2-3") - 0.9) return own;
			own.push(clank(0.2)(at));
		}
	}),
	// 6わる2は、三回で止まる。
	// 二回目からは、声の下で。
	...[0, 1, 2].map((k) => clank(k ? 0.17 : 0.3)(SIX + (k + TURNS[1]) * EVERY)),
	// 白い札。
	{ name: "current-of-light/fx/paper", at: PUSH[0], peak: 0.09 },
	{ name: "current-of-light/fx/paper", at: FLIP, peak: 0.1 },
	{ name: "current-of-light/fx/paper", at: six.CARD - 0.3, peak: 0.08 },
	{ name: "current-of-light/fx/paper", at: GIVES - 0.8, peak: 0.09 },
	{ name: "current-of-light/fx/paper", at: SHOWS - 0.75, peak: 0.09 },
	// 実験室。戸が開き、二歩で止まる。
	{ name: "lost-day/fx/latch", at: ENTERS - 0.05, peak: 0.22 },
	{ name: "paper-voice/fx/stepA", at: ENTERS + 0.85, peak: 0.14 },
	{ name: "paper-voice/fx/stepB", at: ENTERS + 1.45, peak: 0.14 },
	{ name: "key", at: PRESSES - 0.02, peak: 0.24 },
	...[0.1, 0.7, 1.3, 1.9].map((d, i) => ({
		name: `paper-voice/fx/step${i % 2 ? "B" : "A"}`,
		at: BEFORE[1] + d,
		peak: 0.1,
	})),
	{ name: "key", at: TURNS_LAMP[1] - 0.05, peak: 0.07 },
	{ name: "key", at: CALC, peak: 0.13 },
	{ name: "key", at: eight.AGAIN, peak: 0.13 },
	{ name: "stop", at: eight.STOP - 0.02, peak: 0.42 },
	{ name: "bird", at: eight.BIRD, peak: 0.15 },
	{ name: "bird", at: eight.BIRD + 2.8, peak: 0.09 },
	// 竹のかごを置く。
	...[0, 1, 2, 3, 4].map((k) => ({
		name: "set",
		at: SETS + (k + 0.62) * EACH,
		peak: 0.24,
	})),
	{ name: "set", at: six.SET, peak: 0.34 },
	...[0, 1, 2, 3, 4, 5, 6].map((k) => ({
		name: "set",
		at: six.SEVEN + (k + 0.62) * six.EACH,
		peak: 0.28,
	})),
	...many(PUTS, (at) => ({ name: "set", at, peak: 0.2 })),
	// 庭からあふれる間は、置く音がどんどん速くなる。
	...Array.from({ length: 34 }, (_, i) => ({
		name: "set",
		at: GROWS + 3.6 * (i / 34) ** 0.55,
		peak: 0.13 * (1 - i / 40),
	})),
	{
		name: "wind",
		at: GROWS + 2,
		long: on("4-7") - GROWS - 2,
		peak: 0.045,
		fade: 1.2,
	},
	{
		name: "crickets",
		at: opens(5),
		long: DAWNS - opens(5),
		peak: 0.02,
		fade: 1.5,
	},
	{ name: "dawn", at: DAWNS + 0.3, peak: 0.07 },
	// 数の星。
	...many(TESTS, (at, i) => ({
		name: i < 2 ? "gone" : "star",
		at,
		peak: 0.11,
	})),
	{ name: "gone", at: CLEARS, peak: 0.13 },
	{ name: "fits", at: SWELLS, peak: 0.1 },
	{ name: "star", at: six.ZERO, peak: 0.1 },
	{ name: "star", at: six.ONE, peak: 0.1 },
	{ name: "star", at: six.SKY7, peak: 0.12 },
	{ name: "star", at: six.SKY1000, peak: 0.12 },
	{ name: "full", at: six.FULL - 0.1, peak: 0.14 },
	// 砂に書く。何も無いむしろの風。
	...six.WRITES.map(([from, to]) => ({
		name: "sand",
		at: from,
		long: to - from,
		peak: 0.06,
		fade: 0.2,
	})),
	{
		name: "wind",
		at: off("6-3") + 0.7,
		long: six.SEVEN - off("6-3") - 0.4,
		peak: 0.05,
		fade: 1,
	},
	// 扉。
	{
		name: "paper-voice/fx/pen",
		at: THREE[0],
		long: THREE[1] - THREE[0],
		peak: 0.11,
		fade: 0.1,
	},
	...many(SAME, (at) => ({ name: "lost-day/fx/latch", at, peak: 0.2 })),
	...Array.from({ length: 7 }, (_, nth) => ({
		name: "current-of-light/fx/paper",
		at: TURNED + nth * 0.11,
		long: 0.5,
		peak: 0.05,
	})),
	...many(ODD, (at) => ({ name: "lost-day/fx/latch", at, peak: 0.22 })),
	...many(CREAKS, (at, i) => ({ name: "creak", at, peak: 0.2 + 0.09 * i })),
	{ name: "tumble", at: BURSTS + 0.12, peak: 0.5 },
];
/** 音を何も鳴らさない所。星が全部消えた暗やみと、機械が止まった後。 */
export const silent: [number, number][] = [
	[OUT, on("5-7") - 0.05],
	[eight.STOP + 0.6, eight.BIRD - 0.01],
];
