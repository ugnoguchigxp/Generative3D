import {
	createOutdoorStage,
	type OutdoorSite,
} from "../../src/stages/india/outdoors";
import { viewer } from "./viewer";

const labels: Record<OutdoorSite, [string, string, string]> = {
	calcutta: [
		"CALCUTTA   ·   1920s",
		"旧館と市街",
		"軌道沿いの通りから横丁を抜けて、一周する道。旧館正面は記録写真を参考にし、周囲の街区は撮影用に構成しました。",
	],
	gwalior: [
		"GWALIOR   ·   876",
		"石に刻まれた数",
		"左壁にある石刻の4行目に270、20行目に50が残っています。石刻写真　Ms Sarah Welch（CC0）",
	],
	kerala: [
		"KERALA   ·   TODAY",
		"雨を受ける中庭",
		"直径1 mの輪。十項までの計算で決めたひもは、一周するのに約10 cm足りません。",
	],
};

const start = location.hash.slice(1);
if (start === "laboratory") location.replace("laboratory.html");
else
	await viewer(
		Object.hasOwn(labels, start) ? (start as OutdoorSite) : "calcutta",
		labels,
		createOutdoorStage,
	);
