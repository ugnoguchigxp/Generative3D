/** From where the city is looked at, first of all: each place stands on its floor, or hangs in the air. */
import type { Olympus } from ".";
import { hallFrame } from "./houses";
import { gateAt, type HouseName, onLower } from "./plan";
import { EYES } from "./walk";
import { point } from "../house/pieces";
import type { V } from "../vector";

export type Seen = {
	eye: V;
	to: V;
	/** One goes round it, so far off it. */ round?: true;
};
type View = {
	name: string;
	short: string;
	about: string;
	seen: (city: Olympus) => Seen;
};
/** (Its eye: metres aside and before the hall. What it looks at: the same, and how high.) */
const court =
	(house: HouseName, [x, z]: readonly [number, number], to: V) =>
	(city: Olympus): Seen => {
		const f = hallFrame(city.plan, house);
		const at = point(f, [x, 0, z]);
		return {
			eye: [at[0], (city.floorAt(at[0], at[2]) ?? at[1]) + EYES, at[2]],
			to: point(f, to),
		};
	};
const place =
	([x, z]: readonly [number, number], to: V) =>
	(city: Olympus): Seen => ({
		eye: [x, (city.floorAt(x, z) ?? 0) + EYES, z],
		to,
	});

export const views = {
	whole: {
		name: "全景",
		short: "全景",
		about: "雲海に浮かぶ都",
		seen: () => ({ eye: [118, 44, 176], to: [2, -8, 4], round: true }),
	},
	above: {
		name: "鳥瞰",
		short: "鳥瞰",
		about: "都の並び",
		seen: () => ({ eye: [10, 215, 118], to: [0, -14, 4], round: true }),
	},
	gate: {
		name: "雲の門",
		short: "雲の門",
		about: "人の来る道の終わり",
		seen: (city) => {
			const [x, z] = onLower(gateAt + 14.5, 1.2);
			const [u, v] = onLower(gateAt, -1);
			return {
				eye: [x, city.floorAt(x, z)! + EYES, z],
				to: [u, city.plan.gate.y + 4.2, v],
			};
		},
	},
	terrace: {
		name: "テラス",
		short: "テラス",
		about: "大階段の下",
		seen: place([7.5, 87.5], [-3, -8, 58]),
	},
	square: {
		name: "広場",
		short: "広場",
		about: "神々の集まる炉",
		seen: place([9, 21], [-6, 4.4, -30]),
	},
	porch: {
		name: "柱廊",
		short: "柱廊",
		about: "広場の東側",
		seen: place([30, -14], [31.5, 2.2, 6]),
	},
	front: {
		name: "宮殿の前",
		short: "宮殿の前",
		about: "ゼウスとニケの像",
		seen: place([4.7, -49.6], [-2.6, 13, -72]),
	},
	zeus: {
		name: "ゼウスの宮殿",
		short: "ゼウス",
		about: "空の玉座と、空を映す水",
		seen: court("zeus", [0, 13], [0, 4.6, -14]),
	},
	hera: {
		name: "ヘラの館",
		short: "ヘラ",
		about: "孔雀の庭",
		seen: court("hera", [7.5, 22.6], [-1, 4, 5]),
	},
	poseidon: {
		name: "ポセイドンの館",
		short: "ポセイドン",
		about: "雲へ落ちる水",
		seen: court("poseidon", [8.6, 21], [-1.4, 4, 8]),
	},
	athena: {
		name: "アテナの館",
		short: "アテナ",
		about: "オリーブと織り場",
		seen: court("athena", [-2.2, 12.4], [2.6, 3.7, 2]),
	},
	apollo: {
		name: "アポロンの館",
		short: "アポロン",
		about: "竪琴と月桂樹",
		seen: court("apollo", [-1.5, 18.2], [4.8, 4.4, 6]),
	},
	artemis: {
		name: "アルテミスの館",
		short: "アルテミス",
		about: "鹿のいる糸杉の林",
		seen: court("artemis", [-0.4, 16.2], [-4.4, 2.4, 6]),
	},
	ares: {
		name: "アレスの館",
		short: "アレス",
		about: "盾の壁と闘技の砂",
		seen: court("ares", [-6.6, 10], [1.8, 3, 14]),
	},
	aphrodite: {
		name: "アフロディテの館",
		short: "アフロディテ",
		about: "貝の泉と花の庭",
		seen: court("aphrodite", [5, 16.7], [-1, 2.6, 6]),
	},
	hephaestus: {
		name: "ヘパイストスの館",
		short: "ヘパイストス",
		about: "昼も燃える鍛冶場",
		seen: court("hephaestus", [2.4, 4], [-1, 1.7, -4]),
	},
	hermes: {
		name: "ヘルメスの館",
		short: "ヘルメス",
		about: "旅人の休む所",
		seen: court("hermes", [-1.9, 9], [1.4, 2.4, 0]),
	},
	demeter: {
		name: "デメテルの館",
		short: "デメテル",
		about: "麦の段畑",
		seen: court("demeter", [3, 14.3], [-3.6, 2.4, 2]),
	},
	dionysus: {
		name: "ディオニュソスの館",
		short: "ディオニュソス",
		about: "葡萄棚と小さな舞台",
		seen: court("dionysus", [1.5, 14.6], [-3, 2.6, 2]),
	},
} as const satisfies Record<string, View>;
export type ViewName = keyof typeof views;
export const viewNames = Object.keys(views) as ViewName[];
