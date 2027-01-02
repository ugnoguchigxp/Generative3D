import type { ShipKind } from "../../src/algorithms/boat/ship";

export const shipTitles: Record<ShipKind, string> = {
	steamer: "蒸気船",
	"ocean-steamer": "外洋蒸気船（貨客船）",
	"cable-steamer": "外洋蒸気船（ケーブル敷設船）",
	liner: "豪華客船",
	tanker: "タンカー",
	cruiser: "巡洋艦",
	"iwo-jima": "イオー・ジマ級ヘリコプター揚陸艦",
	trawler: "漁船",
	barque: "バーク",
	carrack: "キャラック",
	"ship-of-the-line": "戦列艦",
};
