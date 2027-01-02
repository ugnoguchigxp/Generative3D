/** What the parts of works/pascal give to its scripts and its tests, as far as those take it. */

export type View =
	| "title"
	| "stopped"
	| "mouth"
	| "pressure"
	| "balance"
	| "pascal"
	| "airLow"
	| "airHigh"
	| "letter"
	| "cloud"
	| "clear"
	| "arrival"
	| "firstTube"
	| "paired"
	| "mark"
	| "entrust"
	| "depart"
	| "watch"
	| "climb"
	| "summitAsk"
	| "summitResult"
	| "summitFaces"
	| "summitRepeat"
	| "rainWatch"
	| "slopeAsk"
	| "slopeTest"
	| "footsteps"
	| "return"
	| "rainAnswer"
	| "comparison"
	| "retest"
	| "retestVessel"
	| "ending"
	| "credit";
export type Beat = {
	id: string;
	scene: number;
	start: number;
	end: number;
	view: View;
	text: string;
	voice: string;
	speech?: { start: number; take: { url: URL; seconds: number } };
};
export type Script = {
	scenes: readonly [
		{
			lines: readonly [
				readonly [number, "title"],
				readonly [
					number,
					"stopped",
					"あれ。下が開いているのに、途中で止まった。",
				],
				readonly [number, "stopped", string],
				readonly [number, "mouth", string],
				readonly [number, "mouth", string],
				readonly [number, "pressure", string],
				readonly [number, "balance", string],
				readonly [number, "balance", string],
			];
		},
		{
			lines: readonly [
				readonly [number, "pascal", string],
				readonly [number, "airLow", string],
				readonly [number, "airHigh", string],
				readonly [number, "letter", string],
				readonly [number, "letter", string, "パスカルの手紙"],
				readonly [number, "cloud"],
			];
		},
		{
			lines: readonly [
				readonly [number, "clear", string],
				readonly [number, "arrival", string],
				readonly [number, "firstTube", string],
				readonly [number, "firstTube", string],
				readonly [number, "paired", string],
				readonly [number, "paired", string],
			];
		},
		{
			lines: readonly [
				readonly [number, "mark", string],
				readonly [number, "entrust", string],
				readonly [number, "depart", string],
				readonly [number, "watch"],
			];
		},
		{
			lines: readonly [
				readonly [number, "climb"],
				readonly [number, "summitAsk", string],
				readonly [
					number,
					"summitResult",
					"下だ。朝より、およそ八センチも低い。",
				],
				readonly [number, "summitFaces", string, "ペリエの報告"],
				readonly [number, "summitRepeat", string],
				readonly [number, "rainWatch", string],
			];
		},
		{
			lines: readonly [
				readonly [number, "slopeAsk", string],
				readonly [number, "slopeTest", string],
				readonly [number, "footsteps"],
			];
		},
		{
			lines: readonly [
				readonly [number, "return", string],
				readonly [number, "rainAnswer", string],
				readonly [number, "comparison", string],
				readonly [number, "retest", string],
				readonly [number, "retestVessel", string],
				readonly [number, "ending", string],
				readonly [number, "credit"],
			];
		},
	];
	credit: string;
};
export type Assets = {
	assets: Record<
		"party" | "tubes" | "puy" | "cloister" | "letter" | "storm" | "reeds",
		URL
	>;
};
export type Main = { default: { fps: number; duration: number } };
export type Timing = {
	at: (time: number) => Beat;
	beats: Beat[];
	chapters: { scene: number; start: number; end: number; parts: Beat[] }[];
	duration: number;
	fps: number;
};
export type Levels = {
	height: { garden: number; slope: number; summit: number };
	level: (value: number) => number;
};
export type Puy = { groundAt: (x: number, z: number) => number };
export type Track = {
	soundtrack: () => {
		voices: {
			url: URL;
			start: number;
			offset?: number;
			gain?: number;
			duration?: number;
			rate?: number;
			fades?: readonly [number, number];
		}[];
		bed: {
			url: URL;
			start: number;
			offset?: number;
			gain?: number;
			duration?: number;
			rate?: number;
			fades?: readonly [number, number];
		}[];
	};
};
