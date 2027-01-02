/** From where the town is looked at, first of all: each place stands on its floor, or hangs in the air. */
import { floorAt, groundAt } from "./plan";
import { EYES } from "./walk";
import type { V } from "../vector";

export type Seen = { eye: V; to: V; fov: number };
/** `air`: one floats there; else one stands on the ground, and walks from there. */
type View = { name: string; about: string; air?: true; seen: Seen };
const stands = (x: number, z: number, to: V, fov = 58, up = EYES): Seen => ({
	eye: [x, groundAt(x, z) + up, z],
	to,
	fov,
});

export const views = {
	over: {
		name: "全景",
		about: "岩の天井の下に、街と三つの川",
		air: true,
		seen: { eye: [96, 78, 262], to: [-22, 14, 60], fov: 58 },
	},
	ferry: {
		name: "川の上",
		about: "アケロンの舟から見る街",
		air: true,
		seen: { eye: [30, -0.35, 214], to: [2, 34, 10], fov: 54 },
	},
	pier: {
		name: "渡し場",
		about: "門と、三つ首の犬の像",
		seen: stands(80.6, 178, [81, 2.6, 165], 60),
	},
	market: {
		name: "岸の市",
		about: "店の並ぶ通りと、暗い川",
		seen: stands(68, 158.6, [20, 2.6, 158.4], 62),
	},
	stairs: {
		name: "大階段",
		about: "川から神殿まで312段",
		seen: stands(1.4, 155, [0, 46, 0], 54),
	},
	street: {
		name: "通り",
		about: "灯りのともる家並み",
		seen: stands(9, 80.9, [70, 23, 80.2], 62),
	},
	terrace: {
		name: "テラス",
		about: "左に火の川とタルタロス、正面にアスポデロスの野",
		seen: stands(0, 3.9, [-4, 6, 200], 62, 1.75),
	},
	front: {
		name: "神殿の前",
		about: "天井の穴から落ちる淡い光",
		seen: stands(-9, -1.2, [3, 56, -26], 64),
	},
	thrones: {
		name: "玉座の間",
		about: "銀の柱と、二つの玉座",
		seen: stands(0, -46, [0, 48.6, -66], 56),
	},
	styx: {
		name: "ステュクスの滝",
		about: "高い岩から落ちる冷たい水",
		air: true,
		seen: { eye: [-106, 30, 122], to: [-124, 44, 30], fov: 62 },
	},
	meadow: {
		name: "アスポデロスの野",
		about: "ポプラと柳の森の向こうに街",
		seen: stands(-32, 262, [-20, 24, 120], 60),
	},
	fire: {
		name: "火の川",
		about: "プレゲトンと、タルタロスの三重の壁",
		seen: stands(70.2, 254.7, [114, 8, 296], 66, 1.9),
	},
} as const satisfies Record<string, View>;
export type ViewName = keyof typeof views;
export const viewNames = Object.keys(views) as ViewName[];
/** What a place is called where somebody walks. */
export function placeAt(x: number, z: number): ViewName {
	if (floorAt(x, z) === undefined)
		return z < 168 ? "styx" : x > 40 ? "fire" : "meadow";
	if (z > 163 && x > 70) return "pier";
	if (z > 150) return "market";
	if (Math.abs(x) < 5 && z > 15) return "stairs";
	if (z > 15) return "street";
	return z < -25 && Math.abs(x) < 11 ? "thrones" : z < -5 ? "front" : "terrace";
}
