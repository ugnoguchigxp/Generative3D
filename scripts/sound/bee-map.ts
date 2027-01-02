/** The Bees' Map. Leave the counting and the two guesses free of a musical pulse. */
import tale from "../play/tales/bee-map.json" with { type: "json" };
import { beeMusic } from "./bee-map-music";
import { around, once } from "./kinds";
import { taleScore } from "./tale";

const outside = (piece?: string) => ({
	around: ["air-1"],
	music: piece ? ["music-" + piece + "-1"] : [],
});
const inside = (piece?: string) => ({
	around: ["window-1"],
	music: piece ? ["music-" + piece + "-1"] : [],
});
const edges = (scene: string, seconds: number) =>
	[
		[scene + " comeOpen", "tap-1", 0],
		[scene + " comeOpen", "tap-2", seconds],
	] as const;

export const beeMap = taleScore("bee-map", tale, {
	walks: ["farmland", "herring-floor"],
	sounds: {
		...beeMusic,
		air: {
			...around("畑を渡る風", "A soft breeze blowing through a field", -38),
			takes: 1,
		},
		window: {
			...around("自然館の窓の外", "Soft low wind outside a closed window", -45),
			takes: 1,
		},
		dusk: {
			...around("夕暮れの虫", "Crickets chirping outside in the evening", -41),
			takes: 1,
		},
		wings: once(
			"皿を離れる羽音",
			"A honeybee buzzing in flight and flying away",
			2,
			-28,
		),
		tap: once("直線の始めと終わり", "A soft single marimba note", 0.18, -28),
		match: once("二本の矢印", "A bright two-note chime", 1.8, -30),
	},
	scenes: {
		saucer: outside("dawn"),
		dots: inside("trail"),
		circles: inside("trail"),
		mint: outside(),
		exchange: inside("garden"),
		switch: inside("loops"),
		half: inside(),
		four: inside(),
		clock: inside(),
		morning: inside(),
		noon: inside(),
		sky: inside("sun"),
		key: inside("up"),
		flat: inside("field"),
		upright: inside(),
		tracks: { around: ["air-1", "dusk-1"], music: ["music-east-1"] },
		paper: inside("promise"),
		riddle: inside(),
		choice: inside(),
		arrival: inside("home"),
	},
	deeds: [
		["saucer comeOpen", "wings-1", 0.13],
		["saucer comeOpen", "wings-2", 6.05],
		...edges("half", 0.5),
		...edges("four", 4),
		["sky comeOpen", "match-1", 3.1],
		["flat comeOpen", "tap-1", 0.3],
		["upright comeOpen", "tap-2", 1.2],
		...edges("riddle", 4),
		["choice comeOpen", "match-2", 10.74],
		["arrival comeOpen", "wings-1", 0.1],
	],
});
