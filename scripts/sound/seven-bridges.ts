/** Footsteps along the river, then a small sound for each light on the model. */
import { bridgePlays } from "../../src/props/modelled/bridges";
import tale from "../play/tales/seven-bridges.json" with { type: "json" };
import { pen } from "./common";
import { around, music, once } from "./kinds";
import { taleScore } from "./tale";

/** The pieces and the little chimes are made with Csound. */
const tune = (name: string, mood: string, seconds: number, bpm: number) =>
	music(
		`BGM（${name}）`,
		`Quiet instrumental chamber score, ${mood}, no vocals`,
		seconds,
		bpm,
	);
const crossing = (scene: string, does: string) =>
	Object.entries(bridgePlays[does]!)
		.filter(([name]) => name.startsWith("lit"))
		.flatMap(([, part]) =>
			part.keys.filter((key) => key.seen).map((key) => key.at),
		)
		.sort((a, b) => a - b)
		.map(
			(time, i) => [`${scene} comeOpen`, `mark-${1 + (i % 2)}`, time] as const,
		);
const appears = (does: string, name: string) =>
	bridgePlays[does]![name]!.keys.find((key) => key.seen)!.at;
export const sevenBridges = taleScore("seven-bridges", tale, {
	walks: ["stone-bridge", "herring-floor"],
	sounds: {
		pen,
		lapping: {
			...around("橋の下の川", "Quiet water lapping against a stone quay"),
			takes: 1,
		},
		wind: {
			...around("窓の外の風", "A low soft wind outside a closed window", -42),
			takes: 1,
		},
		mark: once(
			"橋の明かり",
			"A soft tap on wood with a glassy chime",
			1.4,
			-28,
		),
		"music-walk": tune(
			"二人の足音",
			"two rhythms that meet and walk together",
			70,
			100,
		),
		"music-ask": tune("あと一つ", "a short question left open", 86, 88),
		"music-think": tune("別の道", "a quiet reflective pulse", 92, 84),
		"music-letter": tune("古い手紙", "a gentle inquiry", 88, 82),
		"music-pair": tune(
			"入る線と出る線",
			"a little pattern that returns in pairs",
			100,
			84,
		),
		"music-answer": tune("行き止まりの理由", "a quiet resolution", 74, 72),
		"music-box": tune("八つのマス", "curious and light on its feet", 62, 88),
		"music-today": tune("川の今", "a calm evening lesson", 94, 78),
		"music-home": tune("渡れる", "warm and bright homecoming", 98, 90),
	},
	scenes: {
		six: { around: ["lapping-1"], music: ["music-walk-1"] },
		rules: { around: ["wind-1"], music: ["music-ask-1"] },
		trail: { around: [], music: [] },
		retry: { around: [], music: ["music-think-1"] },
		reverse: { around: [], music: [] },
		list: { around: ["lapping-1"], music: ["music-ask-1"] },
		letterbox: { around: ["wind-1"], music: ["music-letter-1"] },
		fade: { around: ["wind-1"], music: [] },
		double: { around: [], music: ["music-think-1"] },
		watch: { around: [], music: [] },
		ends: { around: [], music: ["music-pair-1"] },
		count: { around: [], music: [] },
		proof: { around: ["lapping-1"], music: ["music-answer-1"] },
		short: { around: ["wind-1"], music: ["music-letter-1"] },
		eight: { around: [], music: ["music-box-1"] },
		"one-bridge": { around: ["wind-1"], music: [] },
		pencil: { around: [], music: ["music-pair-1"] },
		"lesson-board": { around: [], music: ["music-answer-1"] },
		today: { around: ["wind-1"], music: ["music-today-1"] },
		finish: { around: [], music: ["music-home-1"] },
	},
	deeds: [
		...crossing("trail", "from-island"),
		...crossing("retry", "from-east"),
		...crossing("reverse", "in-reverse"),
		["letterbox use", "pen-1", 0.7],
		["fade comeOpen", "mark-1", appears("to-lines", "dots")],
		["fade comeOpen", "mark-2", appears("to-lines", "lines")],
		...crossing("watch", "in-pairs"),
		...crossing("ends", "back-home"),
		...["five", "north", "south", "east"].map(
			(name, i) =>
				[
					"count comeOpen",
					`mark-${1 + (i % 2)}`,
					appears("count-ends", name),
				] as const,
		),
		["「二人の散歩の、最初", "pen-2", 1],
		...crossing("pencil", "six-lines"),
		...crossing("today", "five-ways"),
		...crossing("finish", "all-five"),
	],
});
