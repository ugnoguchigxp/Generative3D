import type { Capital } from "../../algorithms/grounds/capitals";
export type Setting = readonly [x: number, z: number, side?: 1 | -1];
/** A side of +1 puts the camera to the east, looking west down the cross street. */
export function settingsFor({
	values: { city },
	h,
}: Capital): Record<string, Setting> {
	const gate: Setting = [0, 109];
	switch (city) {
		case "changan":
			return {
				坊門前: [h + 6, 12, -1],
				東市の店先: [39, 12, -1],
				寺の灯籠: [-46, 8],
				大殿前: [0, -39],
				南門前: gate,
			};
		case "kaifeng":
			return {
				橋の上: [0, 0],
				船着き場: [19, 14, 1],
				河岸の市: [43, -14, -1],
				酒楼前: [0, -22],
				南門前: gate,
			};
		case "shangdu":
			return {
				幕舎の前: [0, 15, 1],
				交易の広場: [-32, 23.5, 1],
				皇城前: [0, 1],
				宮殿前: [0, -50],
				南門前: gate,
			};
		case "dadu":
			return {
				荷揚げ場前: [-52, 32, -1],
				胡同の辻: [27, -41, -1],
				石橋の上: [0, 0],
				水門の岸: [50, 14, -1],
				南門前: gate,
			};
		case "nanjing":
			return {
				牌楼の辻: [0, 1],
				商家の前: [0, 19],
				横丁の奥: [-25, -12, 1],
				甕城の中: [0, 58],
				南門前: gate,
			};
	}
}
